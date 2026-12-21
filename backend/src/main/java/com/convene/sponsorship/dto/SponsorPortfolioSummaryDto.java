package com.convene.sponsorship.dto;

import java.math.BigDecimal;

public record SponsorPortfolioSummaryDto(
    BigDecimal totalPledged,
    int approvedPackages,
    int pendingDecisions,
    int confirmedBooths

) {}
