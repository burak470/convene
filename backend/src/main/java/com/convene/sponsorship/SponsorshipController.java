package com.convene.sponsorship;

import com.convene.sponsorship.dto.BenefitDto;
import com.convene.sponsorship.dto.CreatePackageRequest;
import com.convene.sponsorship.dto.CreateSponsorshipRequest;
import com.convene.sponsorship.dto.PackageCatalogDto;
import com.convene.sponsorship.dto.SponsorPortfolioResponse;
import com.convene.sponsorship.dto.SponsorshipDecisionRequest;
import com.convene.sponsorship.dto.SponsorshipOverviewDto;
import com.convene.sponsorship.dto.TrackOptionDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/sponsorships")
public class SponsorshipController {

    private final SponsorshipService service;

    public SponsorshipController(SponsorshipService service) {
        this.service = service;
    }

    @GetMapping("/benefits")
    public List<BenefitDto> listBenefits() {
        return service.listBenefits();
    }

    @GetMapping("/packages")
    public List<PackageCatalogDto> listPackages(
            @RequestParam(required = false) Integer conferenceId,
            @RequestParam(defaultValue = "false") boolean chairOnly,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        if (chairOnly && conferenceId != null) {
            return service.listChairPackages(conferenceId, chairId);
        }

        return service.listActivePackages(conferenceId);
    }

    @PostMapping("/packages")
    @ResponseStatus(HttpStatus.CREATED)
    public PackageCatalogDto createPackage(
            @Valid @RequestBody CreatePackageRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.createPackage(chairId, request);
    }

    @GetMapping("/packages/{packageId}/tracks")
    public List<TrackOptionDto> listPackageTracks(@PathVariable int packageId) {
        return service.listTracksForPackage(packageId);
    }

    @GetMapping
    public List<SponsorshipOverviewDto> listApplications(
            @RequestParam int conferenceId,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.listApplicationsForChair(conferenceId, chairId);
    }

    @GetMapping("/mine")
    public SponsorPortfolioResponse getMySponsorships(
            @RequestHeader(value = "X-Sponsor-Id", defaultValue = "2") int sponsorId
    ) {
        return service.getSponsorPortfolio(sponsorId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SponsorshipOverviewDto submitApplication(
            @Valid @RequestBody CreateSponsorshipRequest request,
            @RequestHeader(value = "X-Sponsor-Id", defaultValue = "2") int sponsorId
    ) {
        return service.submitApplication(sponsorId, request);
    }

    @GetMapping("/{sponsorshipId}/track-options")
    public List<TrackOptionDto> listTrackOptions(@PathVariable int sponsorshipId) {
        return service.listTrackOptionsForDecision(sponsorshipId);
    }

    @PatchMapping("/{sponsorshipId}/status")
    public SponsorshipOverviewDto decideApplication(
            @PathVariable int sponsorshipId,
            @Valid @RequestBody SponsorshipDecisionRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") int chairId
    ) {
        return service.decideOrReassign(sponsorshipId, chairId, request);
    }

}
