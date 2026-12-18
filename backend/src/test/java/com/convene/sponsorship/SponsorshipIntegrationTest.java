package com.convene.sponsorship;

import com.convene.sponsorship.dto.CreatePackageRequest;
import com.convene.sponsorship.dto.CreateSponsorshipRequest;
import com.convene.sponsorship.dto.PackageCatalogDto;
import com.convene.sponsorship.dto.RegisterSponsorRequest;
import com.convene.sponsorship.dto.SponsorAuthResponse;
import com.convene.sponsorship.dto.SponsorLoginRequest;
import com.convene.sponsorship.dto.SponsorPortfolioResponse;
import com.convene.sponsorship.dto.SponsorshipDecisionRequest;
import com.convene.sponsorship.dto.SponsorshipOverviewDto;
import com.convene.sponsorship.dto.TrackOptionDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@Transactional
class SponsorshipIntegrationTest {

    @Autowired
    private SponsorshipService service;

    @Test
    void packageCatalogViewComputesNamingRightsAndRemainingSpots() {
        List<PackageCatalogDto> sigmodPackages = service.listChairPackages(1, 1);

        assertFalse(sigmodPackages.isEmpty());
        PackageCatalogDto platinum = sigmodPackages.stream()
                .filter(p -> "Platinum".equals(p.packageType()))
                .findFirst()
                .orElseThrow();

        assertTrue(platinum.hasNamingRights());
        assertEquals(2, platinum.spotsRemaining());
        assertNotNull(platinum.benefits());
    }

    @Test
    void tracksForPackageReportsTakenNamingTracksAccurately() {
        List<TrackOptionDto> tracks = service.listTracksForPackage(1);

        assertEquals(4, tracks.size());
        TrackOptionDto storage = tracks.stream().filter(t -> t.trackId() == 1).findFirst().orElseThrow();
        TrackOptionDto distributed = tracks.stream().filter(t -> t.trackId() == 4).findFirst().orElseThrow();

        assertTrue(storage.namingTaken());
        assertFalse(distributed.namingTaken());
    }

    @Test
    void triggerCheckSponsorshipApplicationRejectsBelowMinimumOffer() {
        CreateSponsorshipRequest lowOffer = new CreateSponsorshipRequest(
                1,
                new BigDecimal("10000.00"),
                "Jane Doe",
                "partnerships@acmedata.com",
                "Below minimum offer",
                List.of(3)
        );

        SponsorshipException ex = assertThrows(
                SponsorshipException.class,
                () -> service.submitApplication(2, lowOffer)
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
    }

    @Test
    void triggerCheckSponsorshipApprovalBlocksDuplicateTrackNamingAndAllowsFreeTrack() {
        // Track 1 (Storage Systems) already has ASELSAN (approved Naming Rights sponsor)
        SponsorshipException conflict = assertThrows(
                SponsorshipException.class,
                () -> service.decideOrReassign(4, 1, new SponsorshipDecisionRequest("Approved", 1))
        );
        assertEquals(HttpStatus.CONFLICT, conflict.getStatus());

        // Track 4 (Distributed Systems) is free -> should approve & derive award_title
        SponsorshipOverviewDto approved = service.decideOrReassign(
                4, 1, new SponsorshipDecisionRequest("Approved", 4)
        );

        assertEquals("Approved", approved.status());
        assertEquals(4, approved.assignedTrackId());
        assertEquals("Apex Neural Networks Best Paper Award in Distributed Systems", approved.awardTitle());

        // PackageCatalog spots_remaining should dynamically decrement from 2 -> 1
        PackageCatalogDto platinum = service.listChairPackages(1, 1).stream()
                .filter(p -> p.packageId() == 1)
                .findFirst()
                .orElseThrow();
        assertEquals(1, platinum.spotsRemaining());
    }

    @Test
    void createPackageAtomicallyLinksBenefitsAndNamingRights() {
        PackageCatalogDto created = service.createPackage(1, new CreatePackageRequest(
                1,
                "Diamond Test",
                new BigDecimal("50000.00"),
                "Top tier test package",
                true,
                List.of(2, 4)
        ));

        assertTrue(created.hasNamingRights());
        assertEquals(2, created.spotsRemaining());
        assertTrue(created.benefits().contains("Best Paper Award Naming Rights"));
        assertTrue(created.benefits().contains("VIP Exhibition Booth (6x6m)"));
    }

    @Test
    void registerLoginAndPortfolioFlowWorksAtomically() {
        SponsorAuthResponse reg = service.registerSponsor(new RegisterSponsorRequest(
                "JUnit Lakehouse Inc",
                "Cloud & Database Systems",
                "⚡",
                List.of("junit@lakehouse.io"),
                List.of("+1 555-0100"),
                "SecretPass123!"
        ));

        int sponsorId = reg.sponsor().sponsorId();
        assertEquals("JUnit Lakehouse Inc", reg.sponsor().name());
        assertEquals("⚡", reg.sponsor().logo());

        // Valid login succeeds
        SponsorAuthResponse loginOk = service.loginSponsor(
                new SponsorLoginRequest("junit@lakehouse.io", "SecretPass123!")
        );
        assertEquals(sponsorId, loginOk.sponsor().sponsorId());

        // Wrong password fails with 401
        SponsorshipException badLogin = assertThrows(
                SponsorshipException.class,
                () -> service.loginSponsor(new SponsorLoginRequest("junit@lakehouse.io", "WrongPass"))
        );
        assertEquals(HttpStatus.UNAUTHORIZED, badLogin.getStatus());

        // Duplicate email registration fails with 409
        SponsorshipException dupEmail = assertThrows(
                SponsorshipException.class,
                () -> service.registerSponsor(new RegisterSponsorRequest(
                        "Duplicate Org",
                        "Cloud & Database Systems",
                        "🏢",
                        List.of("junit@lakehouse.io"),
                        List.of("+1 555-0199"),
                        "AnotherPass123!"
                ))
        );
        assertEquals(HttpStatus.CONFLICT, dupEmail.getStatus());

        // Portfolio starts at 0, increments after valid submission
        service.submitApplication(sponsorId, new CreateSponsorshipRequest(
                1,
                new BigDecimal("40000.00"),
                "Test Rep",
                "junit@lakehouse.io",
                "Test notes",
                List.of(3, 4)
        ));

        SponsorPortfolioResponse portfolio = service.getSponsorPortfolio(sponsorId);
        assertEquals(0, new BigDecimal("40000.00").compareTo(portfolio.summary().totalPledged()));
        assertEquals(1, portfolio.summary().pendingDecisions());
        assertEquals(1, portfolio.applications().size());
    }
}