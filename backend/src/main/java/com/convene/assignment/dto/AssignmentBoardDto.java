package com.convene.assignment.dto;

import java.util.List;

public record AssignmentBoardDto(
        int conferenceId,
        String conferenceName,
        AssignmentStatsDto stats,
        List<TrackDto> tracks,
        List<AssignmentPaperDto> papers
) {}
