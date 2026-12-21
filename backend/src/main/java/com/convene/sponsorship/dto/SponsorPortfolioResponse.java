package com.convene.sponsorship.dto;

import java.util.List;

public record SponsorPortfolioResponse(
        SponsorPortfolioSummaryDto summary,
        List<SponsorshipOverviewDto> applications

) {}