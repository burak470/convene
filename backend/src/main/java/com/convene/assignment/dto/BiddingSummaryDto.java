package com.convene.assignment.dto;

/** Header of the Paper Bidding & COI page (design report 4.1.8, statement 1). */
public record BiddingSummaryDto(
        int conferenceId,
        String conferenceName,
        int assignedCount,
        int workloadCap,
        int eagerCount,
        int willingCount,
        int notWillingCount,
        int conflictCount
) {}
