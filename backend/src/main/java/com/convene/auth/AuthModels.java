package com.convene.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

public final class AuthModels {
    private AuthModels() {}

    public enum AccountType { academic, admin, sponsor }
    public enum Role { Author, Reviewer, Chair, Admin }

    public record Name(@NotBlank @Size(max=80) String first_name,
                       @NotBlank @Size(max=80) String last_name) {}
    public record Address(@NotBlank @Size(max=100) String country,
                          @NotBlank @Size(max=100) String city,
                          @Size(max=20) String zip_code) {}
    public record Registration(@NotNull @Valid Name name,
                               @NotBlank @Email @Size(max=254) String email,
                               @NotBlank @Size(min=8, max=128) String password,
                               @NotEmpty @Size(max=10) List<@NotBlank @Size(max=30) String> phone_numbers,
                               @NotBlank @Size(max=200) String affiliation,
                               @Size(max=100) String title,
                               @NotNull @Valid Address address) {}
    public record SponsorRegistration(
        @NotBlank @Size(max=200) String name,
        @NotBlank @Size(max=100) String organization_type,
        @NotEmpty @Size(max=10) List<@NotBlank @Email @Size(max=254) String> email,
        @NotEmpty @Size(max=10) List<@NotBlank @Size(max=30) String> phone_number,
        @NotBlank @Size(min=6, max=128) String password) {}

    public record Login(@NotBlank @Email @Size(max=254) String email,
                        @NotBlank @Size(max=128) String password,
                        @NotNull AccountType accountType) {}
    public record User(int user_id, Name name, String email, boolean is_admin,
                       List<String> phone_numbers, String affiliation, String title,
                       LocalDateTime created_at, Address address, Set<Role> roles) {}
    public record Sponsor(int sponsor_id, String name) {}
    public record Session(AccountType accountType, User user, Sponsor sponsor) {}
    record Credentials(int id, String hash) {}
    record Identity(AccountType type, Credentials credentials) {}
}
