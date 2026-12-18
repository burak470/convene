package com.convene.sponsorship.dto;

public record SponsorAuthResponse(
        String accountType,
        SponsorProfileDto sponsor

) {}