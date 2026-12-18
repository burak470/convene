package com.convene.sponsorship.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record RegisterSponsorRequest(
    @NotBlank(message = "name is required")
    @Size(max = 200)
    String name,

    @Size(max = 100)
    String organizationType,

    @Size(max = 1024)
    String logo,

    @NotEmpty(message = "At least one corporate email is required")
    List<@Email(message = "Invalid email format") String> emails,

    @NotEmpty(message = "At least one phone number is required")
    List<@NotBlank String> phoneNumbers,

    @NotBlank(message = "password is required")
    @Size(min = 6, message = "Password must be at least 6 characters")
    String password

) {}