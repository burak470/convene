package com.convene.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import static com.convene.auth.AuthModels.*;

@RestController
@RequestMapping("/api/auth")
class AuthController {
    private final AuthService auth;
    private final PasswordResetService resets;

    AuthController(AuthService auth, PasswordResetService resets) {
        this.auth = auth;
        this.resets = resets;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    User register(@Valid @RequestBody Registration input) {
        return auth.register(input);
    }

    @PostMapping("/register/sponsor")
    @ResponseStatus(HttpStatus.CREATED)
    Sponsor registerSponsor(@Valid @RequestBody SponsorRegistration input) {
        return auth.registerSponsor(input);
    }

    @PostMapping("/login")
    Session login(@Valid @RequestBody Login input, HttpServletRequest request) {
        return auth.login(input, request);
    }

    @GetMapping("/me")
    Session me(HttpServletRequest request) {
        return auth.current(request);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(HttpServletRequest request) {
        auth.logout(request);
    }

    record Forgot(@NotBlank @Email @Size(max=254) String email) {}
    record Reset(@NotBlank @Pattern(regexp="[a-f0-9]{64}") String token,
                 @NotBlank @Size(min=8,max=128) String password) {}

    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void forgot(@Valid @RequestBody Forgot input) {
        resets.send(input.email());
    }

    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reset(@Valid @RequestBody Reset input) {
        resets.reset(input.token(), input.password());
    }
}
