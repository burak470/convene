package com.convene.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import static com.convene.auth.AuthModels.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Transactional
class ConferenceWorkflowTests {
    @Autowired WebApplicationContext context;
    @Autowired AuthService auth;
    @Autowired JdbcTemplate db;
    private MockMvc mvc;
    private static final String HEADER = "X-Requested-With";
    private static final String AJAX = "XMLHttpRequest";
    private final String email = UUID.randomUUID() + "@example.test";
    private final String password = "Example-password-42";
    private int id;

    @BeforeEach
    void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
        id = auth.register(new Registration(new Name("Test", "Chair"), email, password, List.of("123"),
            "Bilkent", "Dr.", new Address("TR", "Ankara", "06800"))).user_id();
        db.update("INSERT INTO Admin VALUES (?)", id);
        db.update("UPDATE `User` SET is_admin = TRUE WHERE user_id = ?", id);
        db.update("INSERT INTO Chair VALUES (?)", id);
    }

    private MockHttpSession login(String type) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login").header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"email":"%s","password":"%s","accountType":"%s"}
                    """.formatted(email, password, type)))
            .andExpect(status().isOk()).andExpect(jsonPath("$.user.password").doesNotExist())
            .andReturn().getRequest().getSession(false);
    }

    private String payload(int reviewer) {
        var today = LocalDate.now(ZoneOffset.UTC);
        return """
            {"name":"Systems","startDate":"%s","endDate":"%s","submissionDeadline":"%sT12:00:00",
             "reviewDeadline":"%sT12:00:00","cameraReadyDeadline":"%sT12:00:00",
             "maxSubmissionsPerAuthor":3,"maxPapersPerReviewer":4,"reviewCriteria":["Clarity"],
             "tracks":[{"name":"Storage"},{"name":"Graphics"}],"reviewerIds":[%d]}
            """.formatted(today.plusDays(30), today.plusDays(31), today.plusDays(7), today.plusDays(14), today.plusDays(21), reviewer);
    }

    @Test
    void protectsAdminAndConferenceWrites() throws Exception {
        mvc.perform(get("/api/admin/users")).andExpect(status().isUnauthorized());
        var academic = login("academic");
        mvc.perform(get("/api/admin/users").session(academic)).andExpect(status().isForbidden());
        mvc.perform(post("/api/conferences").session(academic)).andExpect(status().isForbidden());
        mvc.perform(post("/api/conferences").session(academic).header(HEADER, AJAX)
            .contentType(MediaType.APPLICATION_JSON).content(payload(id).replace("Graphics", " storage ")))
            .andExpect(status().isBadRequest());
        var admin = login("admin");
        mvc.perform(delete("/api/admin/users/" + id).header(HEADER, AJAX).session(admin))
            .andExpect(status().isConflict());
        db.update("DELETE FROM Admin WHERE user_id = ?", id);
        mvc.perform(get("/api/admin/users").session(admin)).andExpect(status().isUnauthorized());
    }

    @Test
    void conferenceDateErrorsNameTheBrokenRule() throws Exception {
        db.update("INSERT INTO Reviewer VALUES (?)", id);
        var academic = login("academic");
        var today = LocalDate.now(ZoneOffset.UTC);
        String lateCameraReady = payload(id).replace(today.plusDays(21) + "T12:00:00", today.plusDays(35) + "T12:00:00");
        mvc.perform(post("/api/conferences").session(academic).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(lateCameraReady))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("The camera-ready deadline must be before the start date."));
        String earlyReview = payload(id).replace(today.plusDays(14) + "T12:00:00", today.plusDays(5) + "T12:00:00");
        mvc.perform(post("/api/conferences").session(academic).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(earlyReview))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("The review deadline must be after the submission deadline."));
        mvc.perform(post("/api/conferences").session(academic).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(payload(id)))
            .andExpect(status().isCreated());
    }

    @Test
    void adminGetsReadableReasonWhenDeletingLinkedAccount() throws Exception {
        db.update("INSERT INTO Reviewer VALUES (?)", id);
        mvc.perform(post("/api/conferences").session(login("academic")).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(payload(id)))
            .andExpect(status().isCreated());
        var admin = login("admin");
        int other = auth.register(new Registration(new Name("Other", "Chair"), UUID.randomUUID() + "@example.test",
            password, List.of("123"), "Bilkent", "Dr.", new Address("TR", "Ankara", "06800"))).user_id();
        db.update("INSERT INTO Chair VALUES (?)", other);
        db.update("UPDATE Conference SET chair_id = ? WHERE chair_id = ?", other, id);
        mvc.perform(delete("/api/admin/users/" + other).header(HEADER, AJAX).session(admin))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("chairs a conference")))
            .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("foreign key"))));
        db.update("UPDATE Conference SET chair_id = ? WHERE chair_id = ?", id, other);
        mvc.perform(delete("/api/admin/users/" + other).header(HEADER, AJAX).session(admin))
            .andExpect(status().isNoContent());
    }

    @Test
    void publishesAfterApprovalAndRegeneratesOneReport() throws Exception {
        db.update("INSERT INTO Reviewer VALUES (?)", id);
        var academic = login("academic");
        mvc.perform(post("/api/conferences").session(academic).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(payload(id)))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.chairId").value(id))
            .andExpect(jsonPath("$.tracks.length()").value(2));
        int conf = db.queryForObject("SELECT conference_id FROM Conference WHERE chair_id = ?", Integer.class, id);
        String count = "SELECT COUNT(*) FROM OpenConferences WHERE conference_id = ?";
        assertEquals(0, db.queryForObject(count, Integer.class, conf));
        mvc.perform(get("/api/conferences/chair").session(academic))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].conferenceId").value(conf))
            .andExpect(jsonPath("$[0].status").value("Pending Approval"))
            .andExpect(jsonPath("$[0].tracks.length()").value(2));
        mvc.perform(get("/api/conferences/open").session(academic))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.conferenceId == " + conf + ")]").isEmpty());
        mvc.perform(get("/api/conferences/reviewer").session(academic))
            .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mvc.perform(get("/api/conferences/invitations").session(academic))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.conferenceId == " + conf + ")]").isNotEmpty())
            .andExpect(jsonPath("$[?(@.conferenceId == " + conf + ")].status").value(org.hamcrest.Matchers.hasItem("Pending Approval")));
        var admin = login("admin");
        mvc.perform(patch("/api/admin/conferences/" + conf).session(admin).header(HEADER, AJAX)
            .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"Approved\"}"))
            .andExpect(status().isNoContent());
        assertEquals(1, db.queryForObject(count, Integer.class, conf));
        mvc.perform(patch("/api/conferences/" + conf + "/invitation").session(academic).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content("{\"decision\":\"Accepted\"}"))
            .andExpect(status().isNoContent());
        mvc.perform(get("/api/conferences/reviewer").session(academic))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].conferenceId").value(conf));
        mvc.perform(get("/api/conferences/open").session(academic))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.conferenceId == " + conf + ")]").isNotEmpty());
        db.update("""
            INSERT INTO Paper (title, submission_date, status, track_id, decision_chair_id)
            SELECT 'Test', NOW(), 'Accepted', track_id, ? FROM Track WHERE conference_id = ? AND name = 'Storage'
            """, id, conf);
        db.update("INSERT INTO Writes (author_id, paper_id) SELECT ?, paper_id FROM Paper WHERE decision_chair_id = ?", id, id);
        mvc.perform(get("/api/conferences/chair").session(academic))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].submissionCount").value(1))
            .andExpect(jsonPath("$[0].tracks[0].submissions").value(1));
        mvc.perform(get("/api/admin/reports/conferences/" + conf).session(admin))
            .andExpect(status().isOk()).andExpect(jsonPath("$.generation").doesNotExist());
        for (int i = 0; i < 2; i++) {
            mvc.perform(post("/api/admin/reports/conferences/" + conf).session(admin).header(HEADER, AJAX))
                .andExpect(status().isOk()).andExpect(jsonPath("$.tracks[0].accepted").value(1))
                .andExpect(jsonPath("$.tracks[1].submissions").value(0))
                .andExpect(jsonPath("$.reviewers[0].assigned").value(0))
                .andExpect(jsonPath("$.authors[0].submissions").value(1))
                .andExpect(jsonPath("$.generation.adminId").value(id));
        }
        assertEquals(1, db.queryForObject("SELECT COUNT(*) FROM Report WHERE conference_id = ?", Integer.class, conf));
    }

    @Test
    void adminCreatesPublishedConferenceAndDeletesEmptyConferenceAndArea() throws Exception {
        db.update("INSERT INTO Reviewer VALUES (?)", id);
        var admin = login("admin");
        var academic = login("academic");
        String areaName = "Test area " + UUID.randomUUID();
        db.update("INSERT INTO ResearchArea (name) VALUES (?)", areaName);
        int area = db.queryForObject("SELECT area_id FROM ResearchArea WHERE name = ?", Integer.class, areaName);
        String conference = payload(id).replaceFirst("\\{", "{\"areaId\":" + area + ",");
        String request = "{\"chairId\":" + id + ",\"conference\":" + conference + "}";
        mvc.perform(post("/api/admin/conferences").session(academic).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(request))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/conferences").session(admin).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(request))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("Approved"))
            .andExpect(jsonPath("$.chairId").value(id));
        int conf = db.queryForObject("SELECT conference_id FROM Conference WHERE chair_id = ?", Integer.class, id);
        assertEquals(1, db.queryForObject("SELECT COUNT(*) FROM OpenConferences WHERE conference_id = ?", Integer.class, conf));

        mvc.perform(delete("/api/admin/conferences/" + conf).session(academic).header(HEADER, AJAX))
            .andExpect(status().isForbidden());
        mvc.perform(delete("/api/admin/conferences/" + conf).session(admin).header(HEADER, AJAX))
            .andExpect(status().isNoContent());
        assertEquals(0, db.queryForObject("SELECT COUNT(*) FROM Track WHERE conference_id = ?", Integer.class, conf));
        assertEquals(0, db.queryForObject("SELECT COUNT(*) FROM Serves_On WHERE conference_id = ?", Integer.class, conf));

        mvc.perform(delete("/api/admin/areas/" + area).session(admin).header(HEADER, AJAX))
            .andExpect(status().isNoContent());
        assertEquals(0, db.queryForObject("SELECT COUNT(*) FROM ResearchArea WHERE area_id = ?", Integer.class, area));
    }

    @Test
    void adminCannotDeleteConferenceWithPapersOrAreaInUse() throws Exception {
        db.update("INSERT INTO Reviewer VALUES (?)", id);
        var admin = login("admin");
        String areaName = "Protected area " + UUID.randomUUID();
        db.update("INSERT INTO ResearchArea (name) VALUES (?)", areaName);
        int area = db.queryForObject("SELECT area_id FROM ResearchArea WHERE name = ?", Integer.class, areaName);
        String conference = payload(id).replaceFirst("\\{", "{\"areaId\":" + area + ",");
        String request = "{\"chairId\":" + id + ",\"conference\":" + conference + "}";
        mvc.perform(post("/api/admin/conferences").session(admin).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(request))
            .andExpect(status().isCreated());
        int conf = db.queryForObject("SELECT conference_id FROM Conference WHERE chair_id = ?", Integer.class, id);
        db.update("""
            INSERT INTO Paper (title, submission_date, status, track_id, decision_chair_id)
            SELECT 'Protected paper', NOW(), 'Accepted', track_id, ? FROM Track WHERE conference_id = ? AND name = 'Storage'
            """, id, conf);
        mvc.perform(delete("/api/admin/areas/" + area).session(admin).header(HEADER, AJAX))
            .andExpect(status().isConflict());
        mvc.perform(delete("/api/admin/conferences/" + conf).session(admin).header(HEADER, AJAX))
            .andExpect(status().isConflict());
        assertEquals(2, db.queryForObject("SELECT COUNT(*) FROM Track WHERE conference_id = ?", Integer.class, conf));
        assertEquals(1, db.queryForObject("SELECT COUNT(*) FROM Conference WHERE conference_id = ?", Integer.class, conf));
    }

    @Test
    void sponsorAppliesForPublishedConferenceUsingOnlyTheirSession() throws Exception {
        db.update("INSERT INTO Reviewer VALUES (?)", id);
        var chair = login("academic");
        mvc.perform(post("/api/conferences").session(chair).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(payload(id)))
            .andExpect(status().isCreated());
        int conference = db.queryForObject("SELECT conference_id FROM Conference WHERE chair_id = ?", Integer.class, id);
        int track = db.queryForObject("SELECT MIN(track_id) FROM Track WHERE conference_id = ?", Integer.class, conference);
        String address = UUID.randomUUID() + "@example.test";
        int sponsor = auth.registerSponsor(new SponsorRegistration("Test sponsor", "Company",
                List.of(address), List.of("111"), password)).sponsor_id();
        var session = (MockHttpSession) mvc.perform(post("/api/auth/login").header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"email":"%s","password":"%s","accountType":"sponsor"}
                    """.formatted(address, password)))
            .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
        String path = "/api/sponsorships/conferences/" + conference + "/offers";
        String offer = """
                {"offeredAmount":500,"contactName":"Test","contactEmail":"%s","preferredTrackIds":[%d]}
                """.formatted(address, track);
        String matchesConference = "$[?(@.conferenceId == " + conference + ")]";
        mvc.perform(get("/api/conferences/sponsorable").session(session))
            .andExpect(status().isOk()).andExpect(jsonPath(matchesConference).isEmpty());
        mvc.perform(post(path).session(session).header(HEADER, AJAX).contentType(MediaType.APPLICATION_JSON).content(offer))
            .andExpect(status().isConflict());
        db.update("UPDATE Conference SET approval_status = 'Approved' WHERE conference_id = ?", conference);
        mvc.perform(get("/api/conferences/sponsorable").session(session))
            .andExpect(status().isOk()).andExpect(jsonPath(matchesConference).isNotEmpty());
        mvc.perform(post(path).session(chair).header(HEADER, AJAX).contentType(MediaType.APPLICATION_JSON).content(offer))
            .andExpect(status().isForbidden());
        mvc.perform(post(path).session(session).header(HEADER, AJAX).header("X-Sponsor-Id", sponsor + 1)
                .contentType(MediaType.APPLICATION_JSON).content(offer))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.sponsorId").value(sponsor))
            .andExpect(jsonPath("$.conferenceId").value(conference)).andExpect(jsonPath("$.status").value("Pending"));
        mvc.perform(get("/api/sponsorships/mine").session(session).header("X-Sponsor-Id", sponsor + 1))
            .andExpect(status().isOk()).andExpect(jsonPath("$.applications.length()").value(1))
            .andExpect(jsonPath("$.applications[0].preferredTracks[0]").value("Storage"))
            .andExpect(jsonPath("$.summary.pendingDecisions").value(1));
        int pkg = db.queryForObject("SELECT package_id FROM Sponsorship_Package WHERE conference_id = ?", Integer.class, conference);
        mvc.perform(get("/api/sponsorships/packages").param("conferenceId", String.valueOf(conference)).session(session))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].packageId").value(pkg));
        int application = db.queryForObject("SELECT sponsorship_id FROM Sponsorship WHERE sponsor_id = ?", Integer.class, sponsor);
        String withdraw = "/api/sponsorships/mine/" + application;
        mvc.perform(post(path).session(session).header(HEADER, AJAX).contentType(MediaType.APPLICATION_JSON).content(offer))
            .andExpect(status().isConflict());
        db.update("INSERT INTO Sponsorship_Package (conference_id, package_type, package_cost) VALUES (?, 'Silver', 100)", conference);
        int other = db.queryForObject("SELECT package_id FROM Sponsorship_Package WHERE conference_id = ? AND package_type = 'Silver'",
                Integer.class, conference);
        mvc.perform(post("/api/sponsorships").session(session).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(offer.replace("{", "{\"packageId\":" + other + ",")))
            .andExpect(status().isConflict());
        mvc.perform(delete(withdraw).session(chair).header(HEADER, AJAX)).andExpect(status().isForbidden());
        String secondEmail = UUID.randomUUID() + "@example.test";
        auth.registerSponsor(new SponsorRegistration("Other sponsor", "Company", List.of(secondEmail), List.of("222"), password));
        var second = (MockHttpSession) mvc.perform(post("/api/auth/login").header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"email":"%s","password":"%s","accountType":"sponsor"}
                    """.formatted(secondEmail, password)))
            .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
        mvc.perform(delete(withdraw).session(second).header(HEADER, AJAX)).andExpect(status().isConflict());
        mvc.perform(delete(withdraw).session(session).header(HEADER, AJAX)).andExpect(status().isNoContent());
        mvc.perform(get("/api/sponsorships/mine").session(session))
            .andExpect(jsonPath("$.applications").isEmpty()).andExpect(jsonPath("$.summary.pendingDecisions").value(0));
        mvc.perform(post("/api/sponsorships").session(session).header(HEADER, AJAX)
                .contentType(MediaType.APPLICATION_JSON).content(offer.replace("{", "{\"packageId\":" + pkg + ",")))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.sponsorId").value(sponsor));
        int replacement = db.queryForObject("SELECT sponsorship_id FROM Sponsorship WHERE sponsor_id = ?", Integer.class, sponsor);
        db.update("UPDATE Sponsorship SET status = 'Rejected' WHERE sponsorship_id = ?", replacement);
        mvc.perform(delete("/api/sponsorships/mine/" + replacement).session(session).header(HEADER, AJAX))
            .andExpect(status().isConflict());
    }
}
