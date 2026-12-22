package com.convene.assignment;

import com.convene.assignment.dto.ChairPaperDto;
import com.convene.assignment.dto.ReviewerCandidateDto;
import com.convene.paper.PaperRepository;
import com.convene.review.ReviewDtos.ReviewDetailResponse;
import com.convene.review.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

/**
 * Conflict of interest of the conference chair (requirement 2c). A conference has a single chair,
 * so for a paper the chair wrote an administrator assigns the reviewers and makes the decision.
 * Triggers check_assignment and check_paper_decision (14_chair_coi_admin.sql) enforce the same rules.
 */
@Service
public class ChairPaperAdminService {

    private static final Set<String> DECISIONS = Set.of("Accepted", "Rejected", "Under Review");

    private final AssignmentRepository repo;
    private final AssignmentService assignments;
    private final ReviewService reviews;
    private final PaperRepository papers;

    public ChairPaperAdminService(
            AssignmentRepository repo,
            AssignmentService assignments,
            ReviewService reviews,
            PaperRepository papers
    ) {
        this.repo = repo;
        this.assignments = assignments;
        this.reviews = reviews;
        this.papers = papers;
    }

    public List<ChairPaperDto> listPapers() {
        papers.removeMissedCameraReadyPapers();
        return repo.findChairAuthoredPapers();
    }

    public List<ReviewerCandidateDto> listCandidates(int adminId, int paperId) {
        int chairId = requireChairAuthored(adminId, paperId);
        return repo.findCandidates(chairId, paperId);
    }

    @Transactional
    public List<ReviewerCandidateDto> assignReviewer(int adminId, int paperId, int reviewerId) {
        papers.removeMissedCameraReadyPapers();
        int chairId = requireChairAuthored(adminId, paperId);
        assignments.insertChecked(paperId, reviewerId, () -> repo.insertAdminAssignment(adminId, paperId, reviewerId));
        return repo.findCandidates(chairId, paperId);
    }

    @Transactional
    public List<ReviewerCandidateDto> unassignReviewer(int adminId, int paperId, int reviewerId) {
        papers.removeMissedCameraReadyPapers();
        int chairId = requireChairAuthored(adminId, paperId);
        assignments.deleteChecked(paperId, reviewerId, () -> repo.deleteAssignment(chairId, paperId, reviewerId));
        return repo.findCandidates(chairId, paperId);
    }

    public List<ReviewDetailResponse> listReviews(int adminId, int paperId) {
        requireChairAuthored(adminId, paperId);
        return reviews.listReviewsForPaper(paperId);
    }

    @Transactional
    public List<ChairPaperDto> decide(int adminId, int paperId, String status) {
        if (!DECISIONS.contains(status)) {
            throw new AssignmentException(HttpStatus.BAD_REQUEST,
                    "Invalid decision '" + status + "'. Allowed values: Accepted, Rejected, Under Review.");
        }
        requireChairAuthored(adminId, paperId);
        papers.removeMissedCameraReadyPapers();
        if ("Removed".equalsIgnoreCase(repo.findPaperStatus(paperId).orElse(""))) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "This paper missed the camera-ready deadline and has been removed from the program.");
        }
        LocalDate decisionDate = "Under Review".equals(status) ? null : LocalDate.now();
        // check_paper_decision rejects the update unless every assigned review is in
        repo.updateAdminDecision(adminId, paperId, status, decisionDate);
        return repo.findChairAuthoredPapers();
    }

    /** Returns the chair of the paper's conference after checking the paper is handled here. */
    private int requireChairAuthored(int adminId, int paperId) {
        int chairId = repo.findChairOfPaper(paperId)
                .orElseThrow(() -> new AssignmentException(HttpStatus.NOT_FOUND, "Paper not found: " + paperId));
        if (!repo.isChairAuthored(paperId)) {
            throw new AssignmentException(HttpStatus.CONFLICT,
                    "Paper #" + paperId + " is not written by its conference chair; the chair handles it.");
        }
        if (repo.isAuthorOf(adminId, paperId)) {
            throw new AssignmentException(HttpStatus.FORBIDDEN,
                    "You are an author of paper #" + paperId + "; another administrator must handle it.");
        }
        return chairId;
    }
}
