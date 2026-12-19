package com.convene.assignment.dto;

/** One row of the ReviewerSuggestions view (design report 3.1.4). */
public record ReviewerSuggestionDto(
        int paperId,
        String paperTitle,
        int conferenceId,
        int reviewerId,
        String firstName,
        String lastName,
        String affiliation,
        int preference,
        String bidLevel,
        int priority,
        int currentLoad,
        int workloadCap
) {}
