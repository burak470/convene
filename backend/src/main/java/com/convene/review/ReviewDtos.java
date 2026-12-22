package com.convene.review;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class ReviewDtos {

    private ReviewDtos() {
    }

    public record ConferenceCriterionResponse(
            int criterionId,
            String name,
            int minScore,
            int maxScore
    ) {
    }

    public record CriterionScoreInput(
            @NotNull Integer criterionId,
            @NotNull Integer score
    ) {
    }

    public record CriterionScoreResponse(
            int criterionId,
            String name,
            int minScore,
            int maxScore,
            int score
    ) {
    }

    public record ReviewUpsertRequest(
            Integer reviewerId,
            @Min(1) @Max(5) Integer originalityScore,
            @Min(1) @Max(5) Integer technicalQualityScore,
            @Min(1) @Max(5) Integer evaluationScore,
            @Min(1) @Max(5) Integer clarityScore,
            List<@Valid CriterionScoreInput> criterionScores,
            BigDecimal score,
            String confidence,
            String recommendation,
            String comments,
            String confidentialComments,
            String attachmentBase64,
            Boolean clearAttachment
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
            LocalDateTime reviewDeadline,
            List<ConferenceCriterionResponse> criteria,
            List<CriterionScoreResponse> criterionScores,
            // the manuscript is opened by reviewers only after the submission deadline, and only its latest version
            int latestVersion,
            LocalDateTime submissionDeadline,
            boolean manuscriptAvailable
    ) {
        public AssignedPaperReviewResponse withCriteria(
                List<ConferenceCriterionResponse> conferenceCriteria,
                List<CriterionScoreResponse> scores
        ) {
            return new AssignedPaperReviewResponse(
                    paperId, title, abstractText, trackName, paperStatus, authors, institutions,
                    reviewStatus, reviewId, score, originalityScore, technicalQualityScore,
                    evaluationScore, clarityScore, confidence, recommendation, comments,
                    confidentialComments, hasAttachment, submissionDate, draftSavedAt, reviewDeadline,
                    conferenceCriteria, scores, latestVersion, submissionDeadline, manuscriptAvailable
            );
        }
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
            LocalDateTime submissionDate,
            List<CriterionScoreResponse> criterionScores
    ) {
        public ReviewDetailResponse withCriterionScores(List<CriterionScoreResponse> scores) {
            return new ReviewDetailResponse(
                    reviewId, paperId, reviewerId, reviewerName, reviewerAffiliation, score,
                    originalityScore, technicalQualityScore, evaluationScore, clarityScore,
                    confidence, recommendation, comments, confidentialComments, hasAttachment,
                    submissionDate, scores
            );
        }
    }
}
