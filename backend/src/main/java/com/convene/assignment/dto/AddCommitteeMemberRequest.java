package com.convene.assignment.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record AddCommitteeMemberRequest(
        @NotBlank(message = "email is required")
        @Email(message = "email must be a valid e-mail address")
        String email
) {}
