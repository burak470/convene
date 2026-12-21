package com.convene.assignment.dto;

/**
 * Header statistics of the Paper Assignment page (design report 4.1.9, statement 1).
 * Papers the chair wrote are left out of the other counts; adminHandled counts them, since an
 * administrator assigns their reviewers instead (14_chair_coi_admin.sql).
 */
public record AssignmentStatsDto(
        int totalSubmissions,
        int fullyAssigned,
        int pendingReviewers,
        int requiredReviewers,
        int adminHandled
) {}
