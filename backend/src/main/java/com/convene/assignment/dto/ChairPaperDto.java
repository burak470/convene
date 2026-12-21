package com.convene.assignment.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * A paper written by the chair of its own conference (view ChairAuthoredPapers). An administrator
 * assigns its reviewers and makes its decision instead of the chair.
 */
public record ChairPaperDto(
        int paperId,
        String title,
        String status,
        int conferenceId,
        String conferenceName,
        String trackName,
        String authors,
        String chairName,
        int assignedReviewers,
        int completedReviews,
        int requiredReviewers,
        BigDecimal avgScore,
        BigDecimal scoreDisagreement,
        LocalDate decisionDate,
        boolean decidedByAdmin
) {}
