package com.convene.assignment.dto;

/** One row of the ReviewerWorkload view (design report 3.1.3) plus the cap enforced by check_assignment. */
public record ReviewerWorkloadDto(
        int reviewerId,
        String firstName,
        String lastName,
        int assignedCount,
        int completedCount,
        int pendingCount,
        int workloadCap
) {}
