package com.convene.sponsorship.dto;

public record TrackOptionDto(
    int trackId,
    String name,
    boolean namingTaken
) {}