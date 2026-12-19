package com.convene.assignment.dto;

/**
 * One row of the bidding queue (design report 4.1.8, statement 2).
 * currentChoice is EAGER, WILLING, NOT_WILLING, CONFLICT or null when the reviewer has not chosen yet.
 * autoConflictType / autoConflictReason come from the ReviewerConflicts view (COAUTHOR rows).
 */
public record BiddingPaperDto(
        int paperId,
        String title,
        int trackId,
        String trackName,
        String abstractText,
        String authors,
        String affiliations,
        String currentChoice,
        String conflictReason,
        String autoConflictType,
        String autoConflictReason,
        boolean matchesExpertise
) {}
