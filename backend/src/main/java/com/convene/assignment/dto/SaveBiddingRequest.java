package com.convene.assignment.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record SaveBiddingRequest(
        @NotNull(message = "choices is required")
        List<@Valid BidChoiceRequest> choices
) {}
