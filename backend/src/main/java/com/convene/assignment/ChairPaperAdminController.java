package com.convene.assignment;

import com.convene.assignment.dto.AssignReviewerRequest;
import com.convene.assignment.dto.ChairPaperDto;
import com.convene.assignment.dto.ReviewerCandidateDto;
import com.convene.auth.AccessControl;
import com.convene.auth.AuthModels.Role;
import com.convene.review.ReviewDtos.ReviewDetailResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Administrator side of the chair's conflict of interest: papers written by the chair of their own
 * conference. Everything under /api/admin already requires the Admin role (AuthConfiguration).
 */
@RestController
@RequestMapping("/api/admin/chair-papers")
public class ChairPaperAdminController {

    public record DecisionRequest(@NotBlank(message = "status is required") String status) {}

    private final ChairPaperAdminService service;
    private final AccessControl access;

    public ChairPaperAdminController(ChairPaperAdminService service, AccessControl access) {
        this.service = service;
        this.access = access;
    }

    @GetMapping
    public List<ChairPaperDto> listPapers() {
        admin();
        return service.listPapers();
    }

    @GetMapping("/{paperId}/candidates")
    public List<ReviewerCandidateDto> listCandidates(@PathVariable int paperId) {
        return service.listCandidates(admin(), paperId);
    }

    @PostMapping("/{paperId}/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ReviewerCandidateDto> assignReviewer(
            @PathVariable int paperId,
            @Valid @RequestBody AssignReviewerRequest request
    ) {
        return service.assignReviewer(admin(), paperId, request.reviewerId());
    }

    @DeleteMapping("/{paperId}/assignments/{reviewerId}")
    public List<ReviewerCandidateDto> unassignReviewer(@PathVariable int paperId, @PathVariable int reviewerId) {
        return service.unassignReviewer(admin(), paperId, reviewerId);
    }

    @GetMapping("/{paperId}/reviews")
    public List<ReviewDetailResponse> listReviews(@PathVariable int paperId) {
        return service.listReviews(admin(), paperId);
    }

    @PatchMapping("/{paperId}/decision")
    public List<ChairPaperDto> decide(@PathVariable int paperId, @Valid @RequestBody DecisionRequest request) {
        return service.decide(admin(), paperId, request.status());
    }

    private int admin() {
        return access.requireRole(Role.Admin);
    }
}
