package com.convene.assignment;

import com.convene.assignment.dto.AddCommitteeMemberRequest;
import com.convene.assignment.dto.AssignReviewerRequest;
import com.convene.assignment.dto.AssignmentBoardDto;
import com.convene.assignment.dto.CommitteeInvitationDto;
import com.convene.assignment.dto.CommitteeMemberDto;
import com.convene.assignment.dto.ConferenceRefDto;
import com.convene.assignment.dto.ReviewerCandidateDto;
import com.convene.assignment.dto.ReviewerSuggestionDto;
import com.convene.auth.AccessControl;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Chair side of the module: program committee (Serves_On) and paper-to-reviewer assignment
 * (design report 4.1.9). The chair is the user of the signed-in session.
 */
@RestController
@RequestMapping("/api")
public class ChairAssignmentController {

    private final AssignmentService service;
    private final AccessControl access;

    public ChairAssignmentController(AssignmentService service, AccessControl access) {
        this.service = service;
        this.access = access;
    }

    @GetMapping("/assignment/conferences")
    public List<ConferenceRefDto> listChairConferences() {
        return service.listChairConferences(currentUserId());
    }

    @GetMapping("/conferences/{conferenceId}/assignment")
    public AssignmentBoardDto getAssignmentBoard(
            @PathVariable int conferenceId,
            @RequestParam(required = false) Integer trackId
    ) {
        return service.getAssignmentBoard(currentUserId(), conferenceId, trackId);
    }

    @GetMapping("/conferences/{conferenceId}/reviewer-suggestions")
    public List<ReviewerSuggestionDto> listSuggestions(
            @PathVariable int conferenceId,
            @RequestParam(required = false) Integer paperId
    ) {
        return service.listSuggestions(currentUserId(), conferenceId, paperId);
    }

    @GetMapping("/papers/{paperId}/assignment-candidates")
    public List<ReviewerCandidateDto> listCandidates(
            @PathVariable int paperId
    ) {
        return service.listCandidates(currentUserId(), paperId);
    }

    @PostMapping("/papers/{paperId}/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ReviewerCandidateDto> assignReviewer(
            @PathVariable int paperId,
            @Valid @RequestBody AssignReviewerRequest request
    ) {
        return service.assignReviewer(currentUserId(), paperId, request.reviewerId());
    }

    @DeleteMapping("/papers/{paperId}/assignments/{reviewerId}")
    public List<ReviewerCandidateDto> unassignReviewer(
            @PathVariable int paperId,
            @PathVariable int reviewerId
    ) {
        return service.unassignReviewer(currentUserId(), paperId, reviewerId);
    }

    @GetMapping("/conferences/{conferenceId}/committee")
    public List<CommitteeMemberDto> listCommittee(
            @PathVariable int conferenceId
    ) {
        return service.listCommittee(currentUserId(), conferenceId);
    }

    /** Sends a PC invitation; the user joins the committee only after accepting it. */
    @PostMapping("/conferences/{conferenceId}/committee/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public List<CommitteeInvitationDto> inviteCommitteeMember(
            @PathVariable int conferenceId,
            @Valid @RequestBody AddCommitteeMemberRequest request
    ) {
        return service.inviteCommitteeMember(currentUserId(), conferenceId, request.email());
    }

    @GetMapping("/conferences/{conferenceId}/committee/invitations")
    public List<CommitteeInvitationDto> listCommitteeInvitations(@PathVariable int conferenceId) {
        return service.listCommitteeInvitations(currentUserId(), conferenceId);
    }

    @DeleteMapping("/conferences/{conferenceId}/committee/invitations/{reviewerId}")
    public List<CommitteeInvitationDto> withdrawCommitteeInvitation(
            @PathVariable int conferenceId,
            @PathVariable int reviewerId
    ) {
        return service.withdrawCommitteeInvitation(currentUserId(), conferenceId, reviewerId);
    }

    @DeleteMapping("/conferences/{conferenceId}/committee/{reviewerId}")
    public List<CommitteeMemberDto> removeCommitteeMember(
            @PathVariable int conferenceId,
            @PathVariable int reviewerId
    ) {
        return service.removeCommitteeMember(currentUserId(), conferenceId, reviewerId);
    }


    /** The acting user always comes from the signed-in session, never from a request header. */
    private int currentUserId() {
        var user = access.requireSession().user();
        if (user == null) {
            throw new AssignmentException(HttpStatus.FORBIDDEN, "Sign in with a user account to use this page.");
        }
        return user.user_id();
    }
}
