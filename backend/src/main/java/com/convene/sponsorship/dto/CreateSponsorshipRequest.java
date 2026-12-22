package com.convene.sponsorship.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record CreateSponsorshipRequest(
    @NotNull(message = "packageId is required")
    Integer packageId,

    @NotNull(message = "offeredAmount is required")
    @DecimalMin(value = "0.00", message = "offeredAmount must be non-negative")
    @Digits(integer = 10, fraction = 2, message = "offeredAmount must be at most 9999999999.99")
    BigDecimal offeredAmount,

    @Size(max = 160, message = "contactName must be at most 160 characters")
    String contactName,

    @Email(message = "contactEmail must be a valid email")
    @Size(max = 254, message = "contactEmail must be at most 254 characters")
    String contactEmail,

    String notes,

    @NotEmpty(message = "At least one preferred track must be selected")
    List<Integer> preferredTrackIds

){}