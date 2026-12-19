package com.convene.assignment.dto;

import jakarta.validation.constraints.Size;

public record ConflictRequest(
        @Size(max = 2000, message = "reason must be at most 2000 characters")
        String reason
) {}
