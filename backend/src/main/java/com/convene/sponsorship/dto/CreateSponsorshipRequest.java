package com.convene.sponsorship.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

public record CreateSponsorshipRequest(
    @NotNull(message = "packageId is required")
    Integer packageId,

    @NotNull(message = "offeredAmount is required")
    @DecimalMin(value = "0.00", message = "offeredAmount must be non-negative")
    BigDecimal offeredAmount,

    String contactName,

    @Email(message = "contactEmail must be a valid email")
    String contactEmail,

    String notes,

    @NotEmpty(message = "At least one preferred track must be selected")
    List<Integer> preferredTrackIds

){}