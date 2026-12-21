package com.convene.assignment;

import com.convene.assignment.dto.BidRequest;
import com.convene.assignment.dto.BiddingOverviewDto;
import com.convene.assignment.dto.ConferenceRefDto;
import com.convene.assignment.dto.ConflictRequest;
import com.convene.assignment.dto.ExpertiseRequest;
import com.convene.assignment.dto.ReviewerWorkloadDto;
import com.convene.assignment.dto.SaveBiddingRequest;
import com.convene.auth.AccessControl;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Reviewer side of the module: program committee memberships, expertise, workload,
 * paper bidding and conflict-of-interest declarations (design report 4.1.8).
 * The reviewer is the user of the signed-in session.
 */
@RestController
@RequestMapping("/api")
public class ReviewerBiddingController {

    private final AssignmentService service;
    private final AccessControl access;

    public ReviewerBiddingController(AssignmentService service, AccessControl access) {
        this.service = service;
        this.access = access;
    }

    @GetMapping("/committee/conferences")
    public List<ConferenceRefDto> listMyCommitteeConferences() {
        return service.listCommitteeConferences(currentUserId());
    }

    @GetMapping("/committee/expertise")
    public List<String> listExpertise() {
        return service.listExpertise(currentUserId());
    }

    @PostMapping("/committee/expertise")
    @ResponseStatus(HttpStatus.CREATED)
    public List<String> addExpertise(
            @Valid @RequestBody ExpertiseRequest request
    ) {
        return service.addExpertise(currentUserId(), request.expertise());
    }

    @DeleteMapping("/committee/expertise")
    public List<String> removeExpertise(
            @RequestParam String expertise
    ) {
        return service.removeExpertise(currentUserId(), expertise);
    }

    @GetMapping("/committee/workload")
    public ReviewerWorkloadDto getWorkload() {
        return service.getWorkload(currentUserId());
    }

    @GetMapping("/conferences/{conferenceId}/bidding")
    public BiddingOverviewDto getBidding(
            @PathVariable int conferenceId
    ) {
        return service.getBidding(currentUserId(), conferenceId);
    }

    @PutMapping("/conferences/{conferenceId}/bidding")
    public BiddingOverviewDto saveBidding(
            @PathVariable int conferenceId,
            @Valid @RequestBody SaveBiddingRequest request
    ) {
        return service.saveBidding(currentUserId(), conferenceId, request.choices());
    }

    @PutMapping("/papers/{paperId}/bids")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void placeBid(
            @PathVariable int paperId,
            @Valid @RequestBody BidRequest request
    ) {
        service.placeBid(currentUserId(), paperId, request.preference());
    }

    @DeleteMapping("/papers/{paperId}/bids")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeBid(
            @PathVariable int paperId
    ) {
        service.removeBid(currentUserId(), paperId);
    }

    @PostMapping("/papers/{paperId}/conflicts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void declareConflict(
            @PathVariable int paperId,
            @Valid @RequestBody ConflictRequest request
    ) {
        service.declareConflict(currentUserId(), paperId, request.reason());
    }

    @DeleteMapping("/papers/{paperId}/conflicts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeConflict(
            @PathVariable int paperId
    ) {
        service.removeConflict(currentUserId(), paperId);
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
