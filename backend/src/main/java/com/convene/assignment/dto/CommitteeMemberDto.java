package com.convene.assignment.dto;

/** A Serves_On row joined with the member's profile and ReviewerWorkload. */
public record CommitteeMemberDto(
        int reviewerId,
        String title,
        String firstName,
        String lastName,
        String email,
        String affiliation,
        String expertise,
        int assignedCount,
        int completedCount,
        int pendingCount,
        int workloadCap,
        int bidCount
) {}
