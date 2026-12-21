package com.convene.sponsorship.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record SponsorLoginRequest(
    @NotBlank @Email
    String email,

    @NotBlank
    String password

) {}