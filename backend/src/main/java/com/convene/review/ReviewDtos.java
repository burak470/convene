package com.convene.review;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class ReviewDtos {

    private ReviewDtos() {
    }

    public record ReviewUpsertRequest(
            Integer reviewerId,
            @Min(1) @Max(5) Integer originalityScore,
            @Min(1) @Max(5) Integer technicalQualityScore,
            @Min(1) @Max(5) Integer evaluationScore,
            @Min(1) @Max(5) Integer clarityScore,
            BigDecimal score,
            String confidence,
            String recommendation,
            String comments,
            String confidentialComments,
            String attachmentBase64
    ) {
    }

    public record AssignedPaperReviewResponse(
            int paperId,
            String title,
            String abstractText,
            String trackName,
            String paperStatus,
            String authors,
            String institutions,
            String reviewStatus,
            Integer reviewId,
            BigDecimal score,
            Integer originalityScore,
            Integer technicalQualityScore,
            Integer evaluationScore,
            Integer clarityScore,
            String confidence,
            String recommendation,
            String comments,
            String confidentialComments,
            boolean hasAttachment,
            LocalDateTime submissionDate,
            LocalDateTime draftSavedAt,
            LocalDateTime reviewDeadline
    ) {
    }

    public record ReviewDetailResponse(
            int reviewId,
            int paperId,
            int reviewerId,
            String reviewerName,
            String reviewerAffiliation,
            BigDecimal score,
            Integer originalityScore,
            Integer technicalQualityScore,
            Integer evaluationScore,
            Integer clarityScore,
            String confidence,
            String recommendation,
            String comments,
            String confidentialComments,
            boolean hasAttachment,
            LocalDateTime submissionDate
    ) {
    }
}
