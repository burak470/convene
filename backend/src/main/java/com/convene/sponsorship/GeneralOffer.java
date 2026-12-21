package com.convene.sponsorship;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record GeneralOffer(
    @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal offeredAmount,
    @NotBlank @Size(max = 160) String contactName,
    @NotBlank @Email @Size(max = 254) String contactEmail,
    @Size(max = 10000) String notes,
    @NotEmpty List<@NotNull @Positive Integer> preferredTrackIds
) {}
