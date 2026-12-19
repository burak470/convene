package com.convene.assignment.dto;

import jakarta.validation.constraints.NotNull;

public record AssignReviewerRequest(
        @NotNull(message = "reviewerId is required")
        Integer reviewerId
) {}
