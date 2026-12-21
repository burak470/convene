package com.convene.sponsorship.dto;

import java.util.List;

public record SponsorProfileDto(
    int sponsorId,
    String status,
    String name,
    String organizationType,
    String logo,
    List<String> emails,
    List<String> phoneNumbers

) {}