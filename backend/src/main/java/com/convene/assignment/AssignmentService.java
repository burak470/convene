package com.convene.assignment;

import com.convene.assignment.dto.AssignmentBoardDto;
import com.convene.assignment.dto.AssignmentStatsDto;
import com.convene.assignment.dto.BidChoiceRequest;
import com.convene.assignment.dto.BiddingOverviewDto;
import com.convene.assignment.dto.BiddingSummaryDto;
import com.convene.assignment.dto.CommitteeInvitationDto;
import com.convene.assignment.dto.CommitteeMemberDto;
import com.convene.assignment.dto.ConferenceRefDto;
import com.convene.assignment.dto.ReviewerCandidateDto;
import com.convene.assignment.dto.ReviewerSuggestionDto;
import com.convene.assignment.dto.ReviewerWorkloadDto;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.function.IntSupplier;

@Service
public class AssignmentService {

    private static final String DEFAULT_COI_REASON = "Conflict of interest declared by reviewer";

    private final AssignmentRepository repo;

    public AssignmentService(AssignmentRepository repo) {
        this.repo = repo;
    }

    // ---------------------------------------------------------------------
    // Conference lists (used by the UI to resolve the selected conference)
    // ---------------------------------------------------------------------

    public List<ConferenceRefDto> listCommitteeConferences(int reviewerId) {
        return repo.findCommitteeConferences(reviewerId);
    }

    public List<ConferenceRefDto> listChairConferences(int chairId) {
        return repo.findChairConferences(chairId);
    }

    // ---------------------------------------------------------------------
    // Reviewer profile: expertise and workload
    // ---------------------------------------------------------------------

    public List<String> listExpertise(int reviewerId) {
        requireReviewer(reviewerId);
        return repo.findExpertise(reviewerId);
    }

    @Transactional
    public List<String> addExpertise(int reviewerId, String expertise) {
        requireReviewer(reviewerId);
        repo.insertExpertise(reviewerId, expertise.trim());
        return repo.findExpertise(reviewerId);
    }

    @Transactional
    public List<String> removeExpertise(int reviewerId, String expertise) {
        requireReviewer(reviewerId);
        repo.deleteExpertise(reviewerId, expertise.trim());
        return repo.findExpertise(reviewerId);
    }

    public ReviewerWorkloadDto getWorkload(int reviewerId) {
        return repo.findWorkload(reviewerId)
                .orElseThrow(() -> new AssignmentException(HttpStatus.NOT_FOUND,
                        "User " + reviewerId + " is not a reviewer."));
    }

    // ---------------------------------------------------------------------
    // Bidding & conflict of interest
    // ---------------------------------------------------------------------

    public BiddingOverviewDto getBidding(int reviewerId, int conferenceId) {
        BiddingSummaryDto summary = repo.findBiddingSummary(reviewerId, conferenceId)
                .orElseThrow(() -> new AssignmentException(HttpStatus.FORBIDDEN,
                        "You do not serve on the program committee of conference " + conferenceId + "."));
        return new BiddingOverviewDto(
                summary,
                repo.findExpertise(reviewerId),
                repo.findBiddingQueue(reviewerId, conferenceId)
        );
    }

    /** Save Bids & COI: every choice on the page is stored in one transaction (design report 4.1.8, statements 3-8). */
    @Transactional
    public BiddingOverviewDto saveBidding(int reviewerId, int conferenceId, List<BidChoiceRequest> choices) {
        if (!repo.servesOn(reviewerId, conferenceId)) {
            throw new AssignmentException(HttpStatus.FORBIDDEN,
                    "You do not serve on the program committee of conference " + conferenceId + ".");
        }

        for (BidChoiceRequest choice : choices) {
            int paperId = choice.paperId();
            Integer paperConference = repo.findConferenceOfPaper(paperId)
                    .orElseThrow(() -> new AssignmentException(HttpStatus.NOT_FOUND, "Paper not found: " + paperId));
            if (paperConference != conferenceId) {
                throw new AssignmentException(HttpStatus.BAD_REQUEST,
                        "Paper #" + paperId + " does not belong to conference " + conferenceId + ".");
            }

            switch (choice.choice()) {
                case "EAGER" -> placeBid(reviewerId, paperId, 2);
                case "WILLING" -> placeBid(reviewerId, paperId, 1);
                case "NOT_WILLING" -> placeBid(reviewerId, paperId, 0);
                case "CONFLICT" -> declareConflict(reviewerId, paperId, choice.reason());
                case "NONE" -> {
                    repo.deleteBid(reviewerId, paperId);
                    repo.deleteConflict(reviewerId, paperId);
                }
                default -> throw new AssignmentException(HttpStatus.BAD_REQUEST, "Unknown choice: " + choice.choice());
            }
        }

        return getBidding(reviewerId, conferenceId);
    }

    /** A bid replaces an earlier conflict declaration of the same paper. */
    @Transactional
    public void placeBid(int reviewerId, int paperId, int preference) {
        String status = repo.findPaperStatus(paperId).orElse("");
        if (!"Submitted".equalsIgnoreCase(status) && !"Under Review".equalsIgnoreCase(status)) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "Paper #" + paperId + " is no longer open for bidding (status: " + status + ").");
        }
        repo.findAutoConflictReason(reviewerId, paperId).ifPresent(reason -> {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "Cannot bid on paper #" + paperId + " because you have an automatic conflict of interest (" + reason + ").");
        });
        repo.deleteConflict(reviewerId, paperId);
        try {
            repo.upsertBid(reviewerId, paperId, preference);
        } catch (DataIntegrityViolationException ex) {
            // check_bid_eligibility nulls paper_id for own papers and for papers of other conferences
            String why = repo.isAuthorOf(reviewerId, paperId)
                    ? "you are an author of this paper"
                    : "you do not serve on the program committee of its conference";
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "Bid on paper #" + paperId + " rejected by trigger check_bid_eligibility: " + why + ".");
        }
    }

    @Transactional
    public void removeBid(int reviewerId, int paperId) {
        repo.deleteBid(reviewerId, paperId);
    }

    /** A conflict declaration replaces the bid of the same paper. */
    @Transactional
    public void declareConflict(int reviewerId, int paperId, String reason) {
        String status = repo.findPaperStatus(paperId).orElse("");
        if (!"Submitted".equalsIgnoreCase(status) && !"Under Review".equalsIgnoreCase(status)) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "Paper #" + paperId + " is no longer open for conflict declarations (status: " + status + ").");
        }
        if (repo.isAssigned(paperId, reviewerId)) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "You are already assigned to review paper #" + paperId + "; ask the chair to remove the assignment first.");
        }
        String cleanReason = (reason == null || reason.isBlank()) ? DEFAULT_COI_REASON : reason.trim();
        repo.deleteBid(reviewerId, paperId);
        int inserted = repo.upsertConflict(reviewerId, paperId, cleanReason);
        if (inserted == 0) {
            throw new AssignmentException(HttpStatus.FORBIDDEN,
                    "Paper #" + paperId + " does not exist or you do not serve on the program committee of its conference.");
        }
    }

    @Transactional
    public void removeConflict(int reviewerId, int paperId) {
        repo.deleteConflict(reviewerId, paperId);
    }

    // ---------------------------------------------------------------------
    // Reviewer assignment by the chair
    // ---------------------------------------------------------------------

    public AssignmentBoardDto getAssignmentBoard(int chairId, int conferenceId, Integer trackId) {
        String name = requireChairOfConference(chairId, conferenceId);
        AssignmentStatsDto stats = repo.findAssignmentStats(chairId, conferenceId);
        return new AssignmentBoardDto(
                conferenceId,
                name,
                stats,
                repo.findTracks(conferenceId),
                repo.findAssignmentPapers(chairId, conferenceId, trackId)
        );
    }

    public List<ReviewerCandidateDto> listCandidates(int chairId, int paperId) {
        requireChairOfPaper(chairId, paperId);
        return repo.findCandidates(chairId, paperId);
    }

    public List<ReviewerSuggestionDto> listSuggestions(int chairId, int conferenceId, Integer paperId) {
        requireChairOfConference(chairId, conferenceId);
        return repo.findSuggestions(chairId, conferenceId, paperId);
    }

    @Transactional
    public List<ReviewerCandidateDto> assignReviewer(int chairId, int paperId, int reviewerId) {
        requireChairOfPaper(chairId, paperId);
        insertChecked(paperId, reviewerId, () -> repo.insertAssignment(chairId, paperId, reviewerId));
        return repo.findCandidates(chairId, paperId);
    }

    @Transactional
    public List<ReviewerCandidateDto> unassignReviewer(int chairId, int paperId, int reviewerId) {
        requireChairOfPaper(chairId, paperId);
        deleteChecked(paperId, reviewerId, () -> repo.deleteAssignment(chairId, paperId, reviewerId));
        return repo.findCandidates(chairId, paperId);
    }

    /**
     * Runs an insert into Assigned and turns a rejection by trigger check_assignment into a readable
     * message. Shared by the chair and by the administrator who acts for a chair-authored paper.
     */
    void insertChecked(int paperId, int reviewerId, IntSupplier insert) {
        String status = repo.findPaperStatus(paperId).orElse("");
        if ("Accepted".equalsIgnoreCase(status) || "Rejected".equalsIgnoreCase(status) || "Removed".equalsIgnoreCase(status)) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "Cannot assign reviewers to paper #" + paperId + " after a final decision (" + status + ").");
        }
        if (repo.isAssigned(paperId, reviewerId)) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "Reviewer " + reviewerId + " is already assigned to paper #" + paperId + ".");
        }

        int inserted;
        try {
            inserted = insert.getAsInt();
        } catch (DataIntegrityViolationException ex) {
            // check_assignment nulls reviewer_id on a conflict of interest or a full workload
            String why = repo.findConflictReason(reviewerId, paperId)
                    .map(reason -> "conflict of interest (" + reason + ")")
                    .orElseGet(() -> {
                        int[] load = repo.findConferenceLoadForPaper(reviewerId, paperId);
                        return load[0] >= load[1]
                                ? "the reviewer already has " + load[0] + " assigned papers in this conference (limit "
                                        + load[1] + ")"
                                : "database constraint violation";
                    });
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "Assignment rejected by trigger check_assignment: " + why + ".");
        }

        if (inserted == 0) {
            throw new AssignmentException(HttpStatus.BAD_REQUEST,
                    "Reviewer " + reviewerId + " does not serve on the program committee of this paper's conference.");
        }
    }

    /** Removes an assignment unless the reviewer has already submitted a review. */
    void deleteChecked(int paperId, int reviewerId, Runnable delete) {
        String status = repo.findPaperStatus(paperId).orElse("");
        if ("Accepted".equalsIgnoreCase(status) || "Rejected".equalsIgnoreCase(status) || "Removed".equalsIgnoreCase(status)) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "Cannot change reviewer assignments on paper #" + paperId + " after a final decision (" + status + ").");
        }
        if (!repo.isAssigned(paperId, reviewerId)) {
            throw new AssignmentException(HttpStatus.NOT_FOUND,
                    "Reviewer " + reviewerId + " is not assigned to paper #" + paperId + ".");
        }
        if (repo.hasReview(paperId, reviewerId)) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "The reviewer has already submitted a review for paper #" + paperId + "; the assignment cannot be removed.");
        }
        delete.run();
    }

    // ---------------------------------------------------------------------
    // Program committee (Serves_On)
    // ---------------------------------------------------------------------

    public List<CommitteeMemberDto> listCommittee(int chairId, int conferenceId) {
        requireChairOfConference(chairId, conferenceId);
        return repo.findCommittee(chairId, conferenceId);
    }

    /**
     * Invites a registered user to the program committee. They do not join it yet: they accept or decline
     * the invitation on their Invitations page, and only an accepted invitation adds them to Serves_On.
     */
    @Transactional
    public List<CommitteeInvitationDto> inviteCommitteeMember(int chairId, int conferenceId, String email) {
        requireChairOfConference(chairId, conferenceId);
        repo.checkConferencePcInviteEligibility(conferenceId)
                .filter(msg -> !msg.isEmpty())
                .ifPresent(msg -> {
                    throw new AssignmentException(HttpStatus.CONFLICT, msg);
                });

        String cleanEmail = email.trim().toLowerCase();
        int userId = repo.findUserIdByEmail(cleanEmail)
                .orElseThrow(() -> new AssignmentException(HttpStatus.NOT_FOUND,
                        "No registered Convene user with e-mail " + cleanEmail + "."));

        if (repo.servesOn(userId, conferenceId)) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    cleanEmail + " already serves on this program committee.");
        }
        if (repo.findInvitationStatus(conferenceId, userId).filter("Pending"::equals).isPresent()) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    cleanEmail + " already has a pending invitation to this program committee.");
        }

        repo.ensureReviewer(userId);
        repo.upsertInvitation(chairId, conferenceId, userId);
        return repo.findCommitteeInvitations(chairId, conferenceId);
    }

    public List<CommitteeInvitationDto> listCommitteeInvitations(int chairId, int conferenceId) {
        requireChairOfConference(chairId, conferenceId);
        return repo.findCommitteeInvitations(chairId, conferenceId);
    }

    @Transactional
    public List<CommitteeInvitationDto> withdrawCommitteeInvitation(int chairId, int conferenceId, int reviewerId) {
        requireChairOfConference(chairId, conferenceId);
        if (repo.deletePendingInvitation(chairId, conferenceId, reviewerId) == 0) {
            throw new AssignmentException(HttpStatus.NOT_FOUND,
                    "There is no pending invitation for reviewer " + reviewerId + " in this conference.");
        }
        return repo.findCommitteeInvitations(chairId, conferenceId);
    }

    @Transactional
    public List<CommitteeMemberDto> removeCommitteeMember(int chairId, int conferenceId, int reviewerId) {
        requireChairOfConference(chairId, conferenceId);

        int assignments = repo.countAssignmentsInConference(reviewerId, conferenceId);
        if (assignments > 0) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "The reviewer still has " + assignments + " assigned paper(s) in this conference; remove the assignments first.");
        }
        if (repo.deleteServesOn(chairId, conferenceId, reviewerId) == 0) {
            throw new AssignmentException(HttpStatus.NOT_FOUND,
                    "Reviewer " + reviewerId + " does not serve on this program committee.");
        }
        return repo.findCommittee(chairId, conferenceId);
    }

    // ---------------------------------------------------------------------
    // Guards
    // ---------------------------------------------------------------------

    private void requireReviewer(int userId) {
        if (!repo.isReviewer(userId)) {
            throw new AssignmentException(HttpStatus.NOT_FOUND, "User " + userId + " is not a reviewer.");
        }
    }

    private String requireChairOfConference(int chairId, int conferenceId) {
        String name = repo.findConferenceName(conferenceId)
                .orElseThrow(() -> new AssignmentException(HttpStatus.NOT_FOUND, "Conference not found: " + conferenceId));
        if (!repo.isChairOfConference(chairId, conferenceId)) {
            throw new AssignmentException(HttpStatus.FORBIDDEN, "You are not the chair of " + name + ".");
        }
        return name;
    }

    private void requireChairOfPaper(int chairId, int paperId) {
        if (repo.findConferenceOfPaper(paperId).isEmpty()) {
            throw new AssignmentException(HttpStatus.NOT_FOUND, "Paper not found: " + paperId);
        }
        if (!repo.isChairOfPaper(chairId, paperId)) {
            throw new AssignmentException(HttpStatus.FORBIDDEN,
                    "You are not the chair of the conference that paper #" + paperId + " belongs to.");
        }
        if (repo.isAuthorOf(chairId, paperId)) {
            throw new AssignmentException(HttpStatus.FORBIDDEN,
                    "You are an author of paper #" + paperId
                            + ", so an administrator assigns its reviewers and makes its decision.");
        }
    }

}
