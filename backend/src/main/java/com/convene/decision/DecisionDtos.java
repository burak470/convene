package com.convene.decision;

import com.convene.review.ReviewDtos.ConferenceCriterionResponse;
import com.convene.review.ReviewDtos.ReviewDetailResponse;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class DecisionDtos {

    private DecisionDtos() {
    }

    public record DecisionUpdateRequest(
            @NotBlank String status,
            Integer chairId
    ) {
    }

    public record PaperDecisionSummaryResponse(
            int paperId,
            String title,
            String status,
            int trackId,
            String trackName,
            int conferenceId,
            Integer sessionId,
            String authors,
            boolean isChairAuthor,
            int completedReviewCount,
            int assignedReviewerCount,
            BigDecimal avgScore,
            BigDecimal scoreDisagreement,
            int decisionChairId,
            LocalDate decisionDate,
            List<ConferenceCriterionResponse> criteria,
            List<ReviewDetailResponse> reviews,
            List<PendingReviewerResponse> pendingReviewers
    ) {
    }

    /** An assigned reviewer who has not submitted their review yet. */
    public record PendingReviewerResponse(
            int reviewerId,
            String name,
            String affiliation,
            String email
    ) {
    }
}
