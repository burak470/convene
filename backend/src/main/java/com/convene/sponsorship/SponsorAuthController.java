package com.convene.sponsorship;

import com.convene.sponsorship.dto.RegisterSponsorRequest;
import com.convene.sponsorship.dto.SponsorAuthResponse;
import com.convene.sponsorship.dto.SponsorLoginRequest;
import com.convene.sponsorship.dto.SponsorProfileDto;
import com.convene.auth.AccessControl;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sponsors")
public class SponsorAuthController {

    private final SponsorshipService service;
    private final AccessControl access;

    public SponsorAuthController(SponsorshipService service, AccessControl access) {
        this.access = access;
        this.service = service;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public SponsorAuthResponse register(@Valid @RequestBody RegisterSponsorRequest request) {
        return service.registerSponsor(request);
    }

    @PostMapping("/login")
    public SponsorAuthResponse login(@Valid @RequestBody SponsorLoginRequest request) {
        return service.loginSponsor(request);
    }

    @GetMapping("/me")
    public SponsorProfileDto me() {
        return service.getSponsorProfile(access.requireSponsor());
    }

}
