package com.convene.assignment.dto;

/**
 * A program committee member shown in the Assign Reviewers workbench for one paper.
 * bidLevel: EAGER, WILLING, NOT_WILLING or null (no bid).
 * conflictType / conflictReason come from the ReviewerConflicts view.
 * suggested / suggestionPriority come from the ReviewerSuggestions view.
 */
public record ReviewerCandidateDto(
        int reviewerId,
        String title,
        String firstName,
        String lastName,
        String affiliation,
        String expertise,
        String bidLevel,
        int assignedCount,
        int workloadCap,
        boolean assigned,
        boolean reviewSubmitted,
        String conflictType,
        String conflictReason,
        boolean suggested,
        Integer suggestionPriority
) {}
