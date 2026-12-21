package com.convene.sponsorship;

import com.convene.auth.AccessControl;
import com.convene.sponsorship.dto.SponsorProfileDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sponsors")
public class SponsorAuthController {

    private final SponsorshipService service;
    private final AccessControl access;

    public SponsorAuthController(SponsorshipService service, AccessControl access) {
        this.service = service;
        this.access = access;
    }

    @GetMapping("/me")
    public SponsorProfileDto me() {
        int sponsorId = access.requireSponsor();
        return service.getSponsorProfile(sponsorId);
    }

}
