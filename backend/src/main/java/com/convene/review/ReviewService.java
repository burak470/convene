package com.convene.review;

import com.convene.core.ResourceNotFoundException;
import com.convene.review.ReviewDtos.AssignedPaperReviewResponse;
import com.convene.review.ReviewDtos.ReviewDetailResponse;
import com.convene.review.ReviewDtos.ReviewUpsertRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;

    public ReviewService(ReviewRepository reviewRepository) {
        this.reviewRepository = reviewRepository;
    }

    public List<AssignedPaperReviewResponse> listAssignedPapers(int conferenceId, int reviewerId) {
        return reviewRepository.findAssignedPapersWithReviewState(conferenceId, reviewerId);
    }

    @Transactional
    public void saveDraft(int paperId, int reviewerId, ReviewUpsertRequest req) {
        if (!reviewRepository.isAssigned(paperId, reviewerId)) {
            throw new IllegalArgumentException("Reviewer is not assigned to paper #" + paperId + ".");
        }
        if (reviewRepository.hasSubmittedReview(paperId, reviewerId)) {
            throw new IllegalStateException("Final review has already been submitted for paper #" + paperId + ".");
        }

        byte[] attachment = decodeAttachment(req.attachmentBase64());
        reviewRepository.upsertDraft(
                paperId,
                reviewerId,
                req.originalityScore(),
                req.technicalQualityScore(),
                req.evaluationScore(),
                req.clarityScore(),
                trimToLength(req.confidence(), 30),
                trimToLength(req.recommendation(), 40),
                req.comments(),
                req.confidentialComments(),
                attachment
        );
    }

    @Transactional
    public ReviewDetailResponse submitFinalReview(int paperId, int reviewerId, ReviewUpsertRequest req) {
        if (!reviewRepository.isAssigned(paperId, reviewerId)) {
            throw new IllegalArgumentException("Reviewer is not assigned to paper #" + paperId + ".");
        }
        if (reviewRepository.hasSubmittedReview(paperId, reviewerId)) {
            throw new IllegalStateException("Final review has already been submitted for paper #" + paperId + ".");
        }
        if (req.originalityScore() == null || req.technicalQualityScore() == null
                || req.evaluationScore() == null || req.clarityScore() == null) {
            throw new IllegalArgumentException("All four criteria scores (1..5) are required.");
        }
        if (req.comments() == null || req.comments().isBlank()) {
            throw new IllegalArgumentException("Review comments for authors cannot be blank.");
        }

        BigDecimal overallScore = req.score() != null
                ? req.score().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.valueOf(
                        req.originalityScore()
                                + req.technicalQualityScore()
                                + req.evaluationScore()
                                + req.clarityScore()
                ).divide(BigDecimal.valueOf(4), 2, RoundingMode.HALF_UP);

        byte[] attachment = decodeAttachment(req.attachmentBase64());
        if (attachment == null) {
            attachment = reviewRepository.findDraftAttachment(paperId, reviewerId).orElse(null);
        }

        // MySQL trigger check_review_deadline validates submission_date <= Conference.review_deadline
        int reviewId = reviewRepository.insertFinalReview(
                paperId,
                reviewerId,
                overallScore,
                req.originalityScore(),
                req.technicalQualityScore(),
                req.evaluationScore(),
                req.clarityScore(),
                trimToLength(req.confidence(), 30),
                trimToLength(req.recommendation(), 40),
                req.comments().trim(),
                req.confidentialComments(),
                attachment,
                LocalDateTime.now()
        );

        reviewRepository.deleteDraft(paperId, reviewerId);

        return reviewRepository.findReviewById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review #" + reviewId + " not found after insert."));
    }

    public List<ReviewDetailResponse> listReviewsForPaper(int paperId) {
        return reviewRepository.findReviewsByPaperId(paperId);
    }

    public byte[] getReviewAttachment(int reviewId) {
        return reviewRepository.findReviewAttachment(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("No attachment found for review #" + reviewId + "."));
    }

    private byte[] decodeAttachment(String base64) {
        if (base64 == null || base64.isBlank()) {
            return null;
        }
        String payload = base64.contains(",") ? base64.substring(base64.indexOf(',') + 1) : base64;
        try {
            return Base64.getDecoder().decode(payload.trim());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid base64 attachment payload.");
        }
    }

    private String trimToLength(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength);
    }
}
