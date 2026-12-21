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
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class SponsorshipIntegrationTest {

    @Autowired
    private SponsorshipService service;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private JdbcTemplate jdbc;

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

    @Test
    void chairAndSponsorHttpWorkflowWithSessionAccessControl() throws Exception {
        MockMvc mvc = MockMvcBuilders.webAppContextSetup(context).build();
        String ajaxHeader = "X-Requested-With";
        String ajaxValue = "XMLHttpRequest";

        // 1. Unauthenticated access is blocked by AuthConfiguration
        mvc.perform(get("/api/sponsorships/packages"))
                .andExpect(status().isUnauthorized());

        // 2. Seeded Chair (Michael Stonebraker, user_id=1) logs in through /api/auth/login
        MockHttpSession chairSession = (MockHttpSession) mvc.perform(post("/api/auth/login")
                        .header(ajaxHeader, ajaxValue)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"michael.stonebraker@mit.edu","password":"Convene2026!","accountType":"academic"}
                                """))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
        assertNotNull(chairSession);

        // 3. Chair cannot call sponsor-only endpoints
        mvc.perform(get("/api/sponsorships/mine").session(chairSession))
                .andExpect(status().isForbidden());

        // 4. Chair creates a new conference (Pending Approval initially)
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        mvc.perform(post("/api/conferences")
                        .header(ajaxHeader, ajaxValue)
                        .session(chairSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Convene Integration Summit 2027",
                                  "locationCity": "Ankara",
                                  "locationCountry": "Turkiye",
                                  "startDate": "%s",
                                  "endDate": "%s",
                                  "submissionDeadline": "%sT12:00:00",
                                  "reviewDeadline": "%sT12:00:00",
                                  "cameraReadyDeadline": "%sT12:00:00",
                                  "maxSubmissionsPerAuthor": 5, "maxPapersPerReviewer": 5,
                                  "reviewCriteria": ["Clarity"],
                                  "tracks": [{"name": "AI Systems"}, {"name": "Cloud Engines"}]
                                }
                                """.formatted(today.plusDays(90), today.plusDays(94), today.plusDays(30), today.plusDays(60), today.plusDays(75))))
                .andExpect(status().isCreated());

        Integer newConfId = jdbc.queryForObject(
                "SELECT conference_id FROM Conference WHERE name = 'Convene Integration Summit 2027'",
                Integer.class
        );
        assertNotNull(newConfId);

        Integer aiTrackId = jdbc.queryForObject(
                "SELECT track_id FROM Track WHERE conference_id = ? AND name = 'AI Systems'",
                Integer.class,
                newConfId
        );
        assertNotNull(aiTrackId);

        // 5. Chair creates a Platinum naming-rights package on the new conference
        mvc.perform(post("/api/sponsorships/packages")
                        .header(ajaxHeader, ajaxValue)
                        .session(chairSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "conferenceId": %d,
                                  "packageType": "Platinum Summit",
                                  "packageCost": 30000,
                                  "description": "VIP Booth + Award Naming",
                                  "hasNamingRights": true,
                                  "benefitIds": [2, 4]
                                }
                                """.formatted(newConfId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.hasNamingRights").value(true))
                .andExpect(jsonPath("$.spotsRemaining").value(2));

        Integer newPkgId = jdbc.queryForObject(
                "SELECT package_id FROM Sponsorship_Package WHERE conference_id = ? AND package_type = 'Platinum Summit'",
                Integer.class,
                newConfId
        );
        assertNotNull(newPkgId);

        // 6. Register and log in a fresh Sponsor via /api/auth/register/sponsor + /api/auth/login
        String sponsorEmail = "sponsor-" + UUID.randomUUID() + "@example.test";
        mvc.perform(post("/api/auth/register/sponsor")
                        .header(ajaxHeader, ajaxValue)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "NovaDB Corp",
                                  "organization_type": "Cloud & Database Systems",
                                  "email": ["%s"],
                                  "phone_number": ["+90 312 555 0199"],
                                  "password": "SponsorPass2026!"
                                }
                                """.formatted(sponsorEmail)))
                .andExpect(status().isCreated());

        MockHttpSession sponsorSession = (MockHttpSession) mvc.perform(post("/api/auth/login")
                        .header(ajaxHeader, ajaxValue)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"SponsorPass2026!","accountType":"sponsor"}
                                """.formatted(sponsorEmail)))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
        assertNotNull(sponsorSession);

        // 7. Sponsor cannot call Chair-only endpoints, and cannot see unapproved conference package yet
        mvc.perform(get("/api/sponsorships").param("conferenceId", String.valueOf(newConfId)).session(sponsorSession))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/sponsorships/packages").param("conferenceId", String.valueOf(newConfId)).session(sponsorSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        // 8. Admin approves the conference -> Sponsor now sees the package & submits an application
        jdbc.update("UPDATE Conference SET approval_status = 'Approved' WHERE conference_id = ?", newConfId);

        mvc.perform(get("/api/sponsorships/packages").param("conferenceId", String.valueOf(newConfId)).session(sponsorSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].packageType").value("Platinum Summit"));

        mvc.perform(get("/api/sponsors/me").session(sponsorSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("NovaDB Corp"));

        mvc.perform(post("/api/sponsorships")
                        .header(ajaxHeader, ajaxValue)
                        .session(sponsorSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "packageId": %d,
                                  "offeredAmount": 35000,
                                  "contactName": "Ada Kaya",
                                  "contactEmail": "%s",
                                  "notes": "Corner booth near AI Systems room",
                                  "preferredTrackIds": [%d]
                                }
                                """.formatted(newPkgId, sponsorEmail, aiTrackId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("Pending"));

        Integer newSponsorshipId = jdbc.queryForObject(
                "SELECT sponsorship_id FROM Sponsorship WHERE package_id = ?",
                Integer.class,
                newPkgId
        );
        assertNotNull(newSponsorshipId);

        // 9. Chair reviews track options and approves the sponsor on AI Systems track
        mvc.perform(get("/api/sponsorships/" + newSponsorshipId + "/track-options").session(chairSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("AI Systems"))
                .andExpect(jsonPath("$[0].namingTaken").value(false));

        mvc.perform(patch("/api/sponsorships/" + newSponsorshipId + "/status")
                        .header(ajaxHeader, ajaxValue)
                        .session(chairSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"Approved","assignedTrackId":%d}
                                """.formatted(aiTrackId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Approved"))
                .andExpect(jsonPath("$.awardTitle").value("NovaDB Corp Best Paper Award in AI Systems"));

        // 10. Sponsor portfolio reflects Approved status, awardTitle, and confirmed booth
        mvc.perform(get("/api/sponsorships/mine").session(sponsorSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.approvedPackages").value(1))
                .andExpect(jsonPath("$.summary.confirmedBooths").value(1))
                .andExpect(jsonPath("$.applications[0].awardTitle").value("NovaDB Corp Best Paper Award in AI Systems"));
    }
}