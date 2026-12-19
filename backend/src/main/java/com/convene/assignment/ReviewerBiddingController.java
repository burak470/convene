package com.convene.assignment;

import com.convene.assignment.dto.BidRequest;
import com.convene.assignment.dto.BiddingOverviewDto;
import com.convene.assignment.dto.ConferenceRefDto;
import com.convene.assignment.dto.ConflictRequest;
import com.convene.assignment.dto.ExpertiseRequest;
import com.convene.assignment.dto.ReviewerWorkloadDto;
import com.convene.assignment.dto.SaveBiddingRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Reviewer side of the module: program committee memberships, expertise, workload,
 * paper bidding and conflict-of-interest declarations (design report 4.1.8).
 * The logged-in user is passed in the X-User-Id header, like the other modules.
 */
@RestController
@RequestMapping("/api")
public class ReviewerBiddingController {

    private final AssignmentService service;

    public ReviewerBiddingController(AssignmentService service) {
        this.service = service;
    }

    @GetMapping("/committee/conferences")
    public List<ConferenceRefDto> listMyCommitteeConferences(
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        return service.listCommitteeConferences(reviewerId);
    }

    @GetMapping("/committee/expertise")
    public List<String> listExpertise(
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        return service.listExpertise(reviewerId);
    }

    @PostMapping("/committee/expertise")
    @ResponseStatus(HttpStatus.CREATED)
    public List<String> addExpertise(
            @Valid @RequestBody ExpertiseRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        return service.addExpertise(reviewerId, request.expertise());
    }

    @DeleteMapping("/committee/expertise")
    public List<String> removeExpertise(
            @RequestParam String expertise,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        return service.removeExpertise(reviewerId, expertise);
    }

    @GetMapping("/committee/workload")
    public ReviewerWorkloadDto getWorkload(
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        return service.getWorkload(reviewerId);
    }

    @GetMapping("/conferences/{conferenceId}/bidding")
    public BiddingOverviewDto getBidding(
            @PathVariable int conferenceId,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        return service.getBidding(reviewerId, conferenceId);
    }

    @PutMapping("/conferences/{conferenceId}/bidding")
    public BiddingOverviewDto saveBidding(
            @PathVariable int conferenceId,
            @Valid @RequestBody SaveBiddingRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        return service.saveBidding(reviewerId, conferenceId, request.choices());
    }

    @PutMapping("/papers/{paperId}/bids")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void placeBid(
            @PathVariable int paperId,
            @Valid @RequestBody BidRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        service.placeBid(reviewerId, paperId, request.preference());
    }

    @DeleteMapping("/papers/{paperId}/bids")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeBid(
            @PathVariable int paperId,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        service.removeBid(reviewerId, paperId);
    }

    @PostMapping("/papers/{paperId}/conflicts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void declareConflict(
            @PathVariable int paperId,
            @Valid @RequestBody ConflictRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        service.declareConflict(reviewerId, paperId, request.reason());
    }

    @DeleteMapping("/papers/{paperId}/conflicts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeConflict(
            @PathVariable int paperId,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int reviewerId
    ) {
        service.removeConflict(reviewerId, paperId);
    }

}
