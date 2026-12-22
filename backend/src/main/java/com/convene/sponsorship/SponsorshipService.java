package com.convene.sponsorship;

import com.convene.sponsorship.dto.BenefitDto;
import com.convene.sponsorship.dto.CreatePackageRequest;
import com.convene.sponsorship.dto.CreateSponsorshipRequest;
import com.convene.sponsorship.dto.PackageCatalogDto;
import com.convene.sponsorship.dto.RegisterSponsorRequest;
import com.convene.sponsorship.dto.SponsorAuthRecord;
import com.convene.sponsorship.dto.SponsorAuthResponse;
import com.convene.sponsorship.dto.SponsorLoginRequest;
import com.convene.sponsorship.dto.SponsorPortfolioResponse;
import com.convene.sponsorship.dto.SponsorPortfolioSummaryDto;
import com.convene.sponsorship.dto.SponsorProfileDto;
import com.convene.sponsorship.dto.SponsorshipDecisionRequest;
import com.convene.sponsorship.dto.SponsorshipOverviewDto;
import com.convene.sponsorship.dto.TrackOptionDto;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class SponsorshipService {

    private final SponsorshipRepository repo;
    private final PasswordEncoder passwordEncoder;

    public SponsorshipService(SponsorshipRepository repo, PasswordEncoder passwordEncoder) {
        this.repo = repo;
        this.passwordEncoder = passwordEncoder;
    }


    //Sponsor Accounts

    @Transactional
    public SponsorAuthResponse registerSponsor(RegisterSponsorRequest req) {
        Set<String> normalizedEmails = new LinkedHashSet<>();

        for (String email : req.emails()) {
            String clean = email.trim().toLowerCase();

            if (repo.sponsorEmailExists(clean)) {
                throw new SponsorshipException(HttpStatus.CONFLICT, "Corporate email is already registered: " + clean);
            }
            normalizedEmails.add(clean);
        }

        String passwordHash = passwordEncoder.encode(req.password());
        int sponsorId = repo.insertSponsor(
                "Active",
                req.name().trim(),
                req.organizationType(),
                req.logo(),
                passwordHash
        );

        for (String email : normalizedEmails) {
            repo.insertSponsorEmail(sponsorId, email);
        }

        Set<String> uniquePhones = new LinkedHashSet<>();

        for (String phone : req.phoneNumbers()) {
            String clean = phone.trim();

            if (!clean.isEmpty() && uniquePhones.add(clean)) {
                repo.insertSponsorPhone(sponsorId, clean);
            }
        }

        SponsorProfileDto profile = getSponsorProfile(sponsorId);

        return new SponsorAuthResponse("sponsor", profile);
    }

    public SponsorAuthResponse loginSponsor(SponsorLoginRequest req) {
        String cleanEmail = req.email().trim().toLowerCase();
        SponsorAuthRecord auth = repo.findSponsorByEmail(cleanEmail)
                .orElseThrow(() -> new SponsorshipException(HttpStatus.UNAUTHORIZED, "Invalid corporate email or password."));

        if (!passwordEncoder.matches(req.password(), auth.passwordHash())) {
            throw new SponsorshipException(HttpStatus.UNAUTHORIZED, "Invalid corporate email or password.");
        }

        SponsorProfileDto profile = getSponsorProfile(auth.sponsorId());

        return new SponsorAuthResponse("sponsor", profile);
    }

    public SponsorProfileDto getSponsorProfile(int sponsorId) {
        return repo.findSponsorProfileById(sponsorId)
                .orElseThrow(() -> new SponsorshipException(HttpStatus.NOT_FOUND, "Sponsor not found: " + sponsorId));
    }


    // Benefits & Packages

    public List<BenefitDto> listBenefits() {
        return repo.findAllBenefits();
    }

    public List<PackageCatalogDto> listActivePackages(Integer conferenceId) {
        return repo.findActivePackages(conferenceId);
    }

    public List<PackageCatalogDto> listChairPackages(int conferenceId, int chairId) {
        return repo.findChairConferencePackages(conferenceId, chairId);
    }

    @Transactional
    public PackageCatalogDto createPackage(int chairId, CreatePackageRequest req) {
        int packageId = repo.insertPackage(
                        req.conferenceId(),
                        chairId,
                        req.packageType().trim(),
                        req.packageCost(),
                        req.description()
                )
                .orElseThrow(() -> new SponsorshipException(
                        HttpStatus.FORBIDDEN,
                        "Conference not found or you are not the Chair of conference " + req.conferenceId()
                ));

        if (req.hasNamingRights()) {
            repo.linkNamingRightsBenefits(packageId);
        }

        if (req.benefitIds() != null) {
            for (Integer benefitId : req.benefitIds()) {

                if (benefitId != null) {
                    repo.linkBenefitToPackage(packageId, benefitId);
                }
            }
        }

        return repo.findPackageById(packageId)
                .orElseThrow(() -> new SponsorshipException(HttpStatus.INTERNAL_SERVER_ERROR, "Created package could not be loaded."));
    }

    public List<TrackOptionDto> listTracksForPackage(int packageId) {
        return repo.findTracksForPackage(packageId);
    }


    // Sponsorship Applications & Portfolio

    @Transactional
    public SponsorshipOverviewDto submitGeneralOffer(int sponsorId, int conferenceId, GeneralOffer offer) {
        repo.lockSponsor(sponsorId);
        int packageId = repo.generalPackage(conferenceId);
        return insertApplication(sponsorId, new CreateSponsorshipRequest(packageId, offer.offeredAmount(),
                offer.contactName(), offer.contactEmail(), offer.notes(), offer.preferredTrackIds()));
    }

    @Transactional
    public SponsorshipOverviewDto submitApplication(int sponsorId, CreateSponsorshipRequest req) {
        repo.lockSponsor(sponsorId);
        return insertApplication(sponsorId, req);
    }

    @Transactional
    public void withdraw(int sponsorId, int sponsorshipId) {
        if (!repo.withdrawPending(sponsorId, sponsorshipId)) {
            throw new SponsorshipException(HttpStatus.CONFLICT, "Only your own pending applications can be withdrawn.");
        }
    }

    private SponsorshipOverviewDto insertApplication(int sponsorId, CreateSponsorshipRequest req) {
        if (!repo.availablePackage(req.packageId())) {
            throw new SponsorshipException(HttpStatus.CONFLICT, "This package is no longer available.");
        }
        var pkg = repo.findPackageById(req.packageId()).orElseThrow();
        if (repo.hasPendingOffer(sponsorId, pkg.conferenceId())) {
            throw new SponsorshipException(HttpStatus.CONFLICT,
                    "You already have a pending application for this conference. Withdraw it in My sponsorships first.");
        }
        if (req.offeredAmount().signum() <= 0 || req.offeredAmount().compareTo(pkg.packageCost()) < 0) {
            throw new SponsorshipException(HttpStatus.CONFLICT, "Enter a positive offer at least equal to the package minimum.");
        }
        var available = repo.findTracksForPackage(req.packageId()).stream()
                .filter(track -> !pkg.hasNamingRights() || !track.namingTaken())
                .map(TrackOptionDto::trackId).toList();
        if (!available.containsAll(req.preferredTrackIds())) {
            throw new SponsorshipException(HttpStatus.BAD_REQUEST, "Select available tracks from this conference.");
        }
        int sponsorshipId;
        try {
            sponsorshipId = repo.insertSponsorship(
                    sponsorId,
                    req.packageId(),
                    req.offeredAmount(),
                    req.contactName(),
                    req.contactEmail(),
                    req.notes()
            );
        } catch (DataIntegrityViolationException ex) {
            throw new SponsorshipException(
                    HttpStatus.CONFLICT,
                    "Sponsorship application rejected by database rule: offered amount must be at least the package minimum cost and the conference must not have ended."
            );
        }

        int linkedTracks = 0;
        for (Integer trackId : new LinkedHashSet<>(req.preferredTrackIds())) {

            if (trackId != null) {
                linkedTracks += repo.insertPreferredTrack(sponsorshipId, req.packageId(), trackId);
            }
        }
        if (linkedTracks == 0) {
            throw new SponsorshipException(
                    HttpStatus.BAD_REQUEST,
                    "None of the selected preferred tracks belong to this package's conference."
            );
        }

        return repo.findApplicationById(sponsorshipId)
                .orElseThrow(() -> new SponsorshipException(HttpStatus.INTERNAL_SERVER_ERROR, "Created sponsorship could not be loaded."));
    }

    public List<SponsorshipOverviewDto> listApplicationsForChair(int conferenceId, int chairId) {
        return repo.findApplicationsForChair(conferenceId, chairId);
    }

    public SponsorPortfolioResponse getSponsorPortfolio(int sponsorId) {
        SponsorPortfolioSummaryDto summary = repo.findSponsorPortfolioSummary(sponsorId);
        List<SponsorshipOverviewDto> applications = repo.findApplicationsBySponsor(sponsorId);
        return new SponsorPortfolioResponse(summary, applications);
    }


    // Chair Decision & Track Allocation

    public List<TrackOptionDto> listTrackOptionsForDecision(int sponsorshipId) {
        repo.findApplicationById(sponsorshipId)
                .orElseThrow(() -> new SponsorshipException(HttpStatus.NOT_FOUND, "Sponsorship not found: " + sponsorshipId));

        return repo.findTrackOptionsForDecision(sponsorshipId);
    }

    public List<TrackOptionDto> listTrackOptionsForDecision(int sponsorshipId, int chairId) {
        SponsorshipOverviewDto existing = repo.findApplicationById(sponsorshipId)
                .orElseThrow(() -> new SponsorshipException(HttpStatus.NOT_FOUND, "Sponsorship not found: " + sponsorshipId));

        if (!repo.isChairOfConference(existing.conferenceId(), chairId)) {
            throw new SponsorshipException(HttpStatus.FORBIDDEN, "You are not the chair of this sponsorship's conference.");
        }

        return repo.findTrackOptionsForDecision(sponsorshipId);
    }

    @Transactional
    public SponsorshipOverviewDto decideOrReassign(int sponsorshipId, int chairId, SponsorshipDecisionRequest req) {
        SponsorshipOverviewDto existing = repo.findApplicationById(sponsorshipId)
                .orElseThrow(() -> new SponsorshipException(HttpStatus.NOT_FOUND, "Sponsorship not found: " + sponsorshipId));

        try {
            int updated;

            if ("Rejected".equals(req.status())) {
                updated = repo.rejectSponsorship(sponsorshipId, chairId);

                if (updated == 0) {
                    throw new SponsorshipException(HttpStatus.BAD_REQUEST, "Only pending sponsorships can be rejected by the conference chair.");
                }
            }

            else {
                if (req.assignedTrackId() == null) {
                    throw new SponsorshipException(HttpStatus.BAD_REQUEST, "assignedTrackId is required when approving or reassigning a sponsorship.");
                }

                if ("Approved".equals(existing.status())) {
                    if (existing.hasNamingRights()
                            && !req.assignedTrackId().equals(existing.assignedTrackId())
                            && repo.hasFundedAwards(sponsorshipId)) {
                        throw new SponsorshipException(
                                HttpStatus.CONFLICT,
                                "Cannot reassign this naming-rights sponsor while it funds an active track award. Reset the award first."
                        );
                    }
                    updated = repo.reassignSponsorshipTrack(sponsorshipId, req.assignedTrackId(), chairId);
                }

                else {
                    updated = repo.approveSponsorship(sponsorshipId, req.assignedTrackId(), chairId);
                }

                if (updated == 0) {
                    throw new SponsorshipException(HttpStatus.FORBIDDEN, "Sponsorship could not be updated. Check status and chair permissions.");
                }
            }
        } catch (DataIntegrityViolationException ex) {
            throw new SponsorshipException(
                    HttpStatus.CONFLICT,
                    "Track assignment rejected by database rule: the track must belong to this conference and cannot already have an approved Naming Rights sponsor."
            );
        }

        return repo.findApplicationById(sponsorshipId)
                .orElseThrow(() -> new SponsorshipException(HttpStatus.INTERNAL_SERVER_ERROR, "Updated sponsorship could not be loaded."));
    }

}