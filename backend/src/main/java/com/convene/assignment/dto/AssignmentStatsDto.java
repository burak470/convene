package com.convene.assignment.dto;

/** Header statistics of the Paper Assignment page (design report 4.1.9, statement 1). */
public record AssignmentStatsDto(
        int totalSubmissions,
        int fullyAssigned,
        int pendingReviewers,
        int requiredReviewers
) {}
