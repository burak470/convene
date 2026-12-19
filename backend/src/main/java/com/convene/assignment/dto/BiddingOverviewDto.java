package com.convene.assignment.dto;

import java.util.List;

public record BiddingOverviewDto(
        BiddingSummaryDto summary,
        List<String> expertise,
        List<BiddingPaperDto> papers
) {}
