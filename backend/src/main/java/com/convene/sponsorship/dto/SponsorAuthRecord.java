package com.convene.sponsorship.dto;

public record SponsorAuthRecord(
        int sponsorId,
        String name,
        String status,
        String passwordHash

) {}