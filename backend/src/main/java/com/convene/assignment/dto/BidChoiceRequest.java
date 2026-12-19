package com.convene.assignment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record BidChoiceRequest(
        @NotNull(message = "paperId is required")
        Integer paperId,

        @NotBlank(message = "choice is required")
        @Pattern(regexp = "EAGER|WILLING|NOT_WILLING|CONFLICT|NONE",
                message = "choice must be EAGER, WILLING, NOT_WILLING, CONFLICT or NONE")
        String choice,

        String reason
) {}
