package com.convene.assignment.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** preference: 2 = Eager, 1 = Willing, 0 = Not Willing. */
public record BidRequest(
        @NotNull(message = "preference is required")
        @Min(value = 0, message = "preference must be 0, 1 or 2")
        @Max(value = 2, message = "preference must be 0, 1 or 2")
        Integer preference
) {}
