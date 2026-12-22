package com.convene.sponsorship.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record CreatePackageRequest(
    @NotNull(message = "conferenceId is required")
    Integer conferenceId,

    @NotBlank(message = "packageType is required")
    @Size(max = 50, message = "packageType must be at most 50 characters")
    String packageType,

    @NotNull(message = "packageCost is required")
    @DecimalMin(value = "0.00", message = "packageCost must be non-negative")
    @Digits(integer = 10, fraction = 2, message = "packageCost must be at most 9999999999.99")
    BigDecimal packageCost,

    String description,
    boolean hasNamingRights,
    List<Integer> benefitIds

){}