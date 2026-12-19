package com.convene.assignment.dto;

public record ConferenceRefDto(
        int conferenceId,
        String name,
        String locationCity,
        String locationCountry,
        String startDate,
        String endDate,
        String submissionDeadline,
        String reviewDeadline
) {}
