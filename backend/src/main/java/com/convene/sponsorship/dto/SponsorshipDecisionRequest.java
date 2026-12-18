package com.convene.sponsorship.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record SponsorshipDecisionRequest(
    @NotBlank(message = "status is required")
    @Pattern(regexp = "Approved|Rejected", message = "status must be 'Approved' or 'Rejected'")
    String status,

    Integer assignedTrackId

){}