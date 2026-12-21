package com.convene.award;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class AwardDtos {

    private AwardDtos() {
    }

    public record FundingAllocationRequest(
            @NotNull Integer sponsorshipId,
            @NotNull @DecimalMin("0.01") BigDecimal fundedAmount
    ) {
    }

    public record CreateAwardRequest(
            @NotNull Integer conferenceId,
            @NotNull Integer paperId,
            @NotBlank String name,
            LocalDate awardDate,
            String description,
            @NotNull @DecimalMin("0.00") BigDecimal prizeAmount,
            @Valid List<FundingAllocationRequest> funding
    ) {
    }

    public record AwardFundingResponse(
            int sponsorshipId,
            String sponsorName,
            String packageType,
            BigDecimal fundedAmount
    ) {
    }

    public record AwardResponse(
            int awardId,
            String name,
            LocalDate awardDate,
            String description,
            BigDecimal prizeAmount,
            int conferenceId,
            int paperId,
            String paperTitle,
            int trackId,
            String trackName,
            String authors,
            List<AwardFundingResponse> fundings
    ) {
    }

    public record ApprovedSponsorshipOptionResponse(
            int sponsorshipId,
            int sponsorId,
            String sponsorName,
            String packageType,
            BigDecimal offeredAmount,
            BigDecimal alreadyFundedAmount,
            BigDecimal remainingAmount,
            Integer assignedTrackId,
            boolean hasNamingRights
    ) {
    }
}
