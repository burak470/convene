package com.convene.review;

import com.convene.core.RequestUserResolver;
import com.convene.review.ReviewDtos.AssignedPaperReviewResponse;
import com.convene.review.ReviewDtos.ReviewDetailResponse;
import com.convene.review.ReviewDtos.ReviewUpsertRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ReviewController {

    private final ReviewService reviewService;
    private final RequestUserResolver userResolver;

    public ReviewController(ReviewService reviewService, RequestUserResolver userResolver) {
        this.reviewService = reviewService;
        this.userResolver = userResolver;
    }

    @GetMapping("/conferences/{conferenceId}/reviewer/assignments")
    public List<AssignedPaperReviewResponse> listAssignedPapers(
            @PathVariable int conferenceId,
            @RequestParam(required = false) Integer reviewerId,
            @RequestHeader(value = "X-User-Id", required = false) Integer headerUserId
    ) {
        int resolvedReviewerId = userResolver.resolveUserId(reviewerId, headerUserId, "Reviewer");
        return reviewService.listAssignedPapers(conferenceId, resolvedReviewerId);
    }

    @PutMapping("/papers/{paperId}/reviews/draft")
    public ResponseEntity<Map<String, Object>> saveDraft(
            @PathVariable int paperId,
            @RequestHeader(value = "X-User-Id", required = false) Integer headerUserId,
            @Valid @RequestBody ReviewUpsertRequest request
    ) {
        int resolvedReviewerId = userResolver.resolveUserId(request.reviewerId(), headerUserId, "Reviewer");
        reviewService.saveDraft(paperId, resolvedReviewerId, request);
        return ResponseEntity.ok(Map.of(
                "paperId", paperId,
                "reviewerId", resolvedReviewerId,
                "status", "Draft Saved"
        ));
    }

    @PostMapping("/papers/{paperId}/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewDetailResponse submitFinalReview(
            @PathVariable int paperId,
            @RequestHeader(value = "X-User-Id", required = false) Integer headerUserId,
            @Valid @RequestBody ReviewUpsertRequest request
    ) {
        int resolvedReviewerId = userResolver.resolveUserId(request.reviewerId(), headerUserId, "Reviewer");
        return reviewService.submitFinalReview(paperId, resolvedReviewerId, request);
    }

    /** Reviewer names and confidential comments: never shown to an author of the paper, the chair included. */
    @GetMapping("/papers/{paperId}/reviews/details")
    public List<ReviewDetailResponse> listPaperReviews(
            @PathVariable int paperId,
            @RequestHeader(value = "X-User-Id", required = false) Integer headerUserId
    ) {
        int userId = userResolver.resolveUserId(null, headerUserId, "User");
        if (reviewService.isAuthorOfPaper(userId, paperId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Authors cannot open the review details of their own paper.");
        }
        return reviewService.listReviewsForPaper(paperId);
    }

    @GetMapping("/reviews/{reviewId}/attachment")
    public ResponseEntity<byte[]> downloadAttachment(@PathVariable int reviewId) {
        byte[] bytes = reviewService.getReviewAttachment(reviewId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"review-" + reviewId + ".pdf\"")
                .body(bytes);
    }
}
