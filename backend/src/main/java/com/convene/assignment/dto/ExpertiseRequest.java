package com.convene.assignment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ExpertiseRequest(
        @NotBlank(message = "expertise is required")
        @Size(max = 120, message = "expertise must be at most 120 characters")
        String expertise
) {}
