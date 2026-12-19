package com.convene.assignment;

import com.convene.assignment.dto.AddCommitteeMemberRequest;
import com.convene.assignment.dto.AssignReviewerRequest;
import com.convene.assignment.dto.AssignmentBoardDto;
import com.convene.assignment.dto.CommitteeMemberDto;
import com.convene.assignment.dto.ConferenceRefDto;
import com.convene.assignment.dto.ReviewerCandidateDto;
import com.convene.assignment.dto.ReviewerSuggestionDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Chair side of the module: program committee (Serves_On) and paper-to-reviewer assignment
 * (design report 4.1.9). The logged-in chair is passed in the X-User-Id header.
 */
@RestController
@RequestMapping("/api")
public class ChairAssignmentController {

    private final AssignmentService service;

    public ChairAssignmentController(AssignmentService service) {
        this.service = service;
    }

    @GetMapping("/assignment/conferences")
    public List<ConferenceRefDto> listChairConferences(
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.listChairConferences(chairId);
    }

    @GetMapping("/conferences/{conferenceId}/assignment")
    public AssignmentBoardDto getAssignmentBoard(
            @PathVariable int conferenceId,
            @RequestParam(required = false) Integer trackId,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.getAssignmentBoard(chairId, conferenceId, trackId);
    }

    @GetMapping("/conferences/{conferenceId}/reviewer-suggestions")
    public List<ReviewerSuggestionDto> listSuggestions(
            @PathVariable int conferenceId,
            @RequestParam(required = false) Integer paperId,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.listSuggestions(chairId, conferenceId, paperId);
    }

    @GetMapping("/papers/{paperId}/assignment-candidates")
    public List<ReviewerCandidateDto> listCandidates(
            @PathVariable int paperId,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.listCandidates(chairId, paperId);
    }

    @PostMapping("/papers/{paperId}/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ReviewerCandidateDto> assignReviewer(
            @PathVariable int paperId,
            @Valid @RequestBody AssignReviewerRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.assignReviewer(chairId, paperId, request.reviewerId());
    }

    @DeleteMapping("/papers/{paperId}/assignments/{reviewerId}")
    public List<ReviewerCandidateDto> unassignReviewer(
            @PathVariable int paperId,
            @PathVariable int reviewerId,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.unassignReviewer(chairId, paperId, reviewerId);
    }

    @GetMapping("/conferences/{conferenceId}/committee")
    public List<CommitteeMemberDto> listCommittee(
            @PathVariable int conferenceId,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.listCommittee(chairId, conferenceId);
    }

    @PostMapping("/conferences/{conferenceId}/committee")
    @ResponseStatus(HttpStatus.CREATED)
    public List<CommitteeMemberDto> addCommitteeMember(
            @PathVariable int conferenceId,
            @Valid @RequestBody AddCommitteeMemberRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.addCommitteeMember(chairId, conferenceId, request.email());
    }

    @DeleteMapping("/conferences/{conferenceId}/committee/{reviewerId}")
    public List<CommitteeMemberDto> removeCommitteeMember(
            @PathVariable int conferenceId,
            @PathVariable int reviewerId,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.removeCommitteeMember(chairId, conferenceId, reviewerId);
    }

}
