package com.convene.assignment.dto;

import java.util.List;

/** One paper card of the Paper Assignment page (design report 4.1.9, statement 3). */
public record AssignmentPaperDto(
        int paperId,
        String title,
        int trackId,
        String trackName,
        String authors,
        int assignedReviewers,
        int requiredReviewers,
        List<String> assignedReviewerNames
) {}
