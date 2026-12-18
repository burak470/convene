package com.convene.sponsorship.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record SponsorshipOverviewDto(
        int sponsorshipId,
        int sponsorId,
        String sponsorName,
        String status,
        LocalDate contractDate,
        BigDecimal offeredAmount,
        String contactName,
        String contactEmail,
        String notes,
        int packageId,
        String packageType,
        BigDecimal packageCost,
        boolean hasNamingRights,
        int conferenceId,
        String conferenceName,
        Integer assignedTrackId,
        String assignedTrackName,
        String awardTitle,
        List<String> preferredTracks

) {}