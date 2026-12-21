package com.convene.auth;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.UUID;
import static com.convene.auth.AuthModels.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class AuthIntegrationTests {
    @Autowired AuthService auth;
    @Autowired JdbcTemplate db;
    @Autowired PasswordResetService resets;

    private final MockHttpServletRequest request = new MockHttpServletRequest();
    private final String email = UUID.randomUUID() + "@example.test";
    private final String password = "Example-password-42";

    private User register() {
        return auth.register(new Registration(new Name("Test", "Author"), email, password,
            List.of("123", "456"), "Bilkent", "Dr.", new Address("TR", "Ankara", "06800")));
    }

    @Test
    void registersAuthorAndRestoresSessionUntilLogout() {
        User user = register();
        assertEquals(List.of("123", "456"), user.phone_numbers());
        assertEquals(java.util.Set.of(Role.Author), user.roles());
        assertNotEquals(password, db.queryForObject("SELECT password FROM `User` WHERE user_id = ?",
            String.class, user.user_id()));
        assertThrows(ResponseStatusException.class,
            () -> auth.login(new Login(email, password, AccountType.admin), request));
        assertThrows(ResponseStatusException.class,
            () -> auth.login(new Login(email, "wrong", AccountType.academic), request));
        auth.login(new Login(email, password, AccountType.academic), request);
        assertEquals(user, auth.current(request).user());
        auth.logout(request);
        assertNull(auth.current(request));
    }

    @Test
    void sponsorCanLoginWithEveryRegisteredEmail() {
        String second = "billing-" + email;
        var registration = new SponsorRegistration("Example", "Research", List.of(email, second),
            List.of("111", "222"), password);
        var sponsor = auth.registerSponsor(registration);
        assertEquals(2, db.queryForObject("SELECT COUNT(*) FROM SponsorPhoneNumber WHERE sponsor_id = ?",
            Integer.class, sponsor.sponsor_id()));
        assertNotEquals(password, db.queryForObject("SELECT password FROM Sponsor WHERE sponsor_id = ?",
            String.class, sponsor.sponsor_id()));
        for (var address : registration.email()) {
            auth.login(new Login(address, password, AccountType.sponsor), request);
            assertEquals(sponsor, auth.current(request).sponsor());
            auth.logout(request);
        }
        assertThrows(ResponseStatusException.class,
            () -> auth.login(new Login(email, "wrong", AccountType.sponsor), request));
        assertEquals(409, assertThrows(ResponseStatusException.class,
            () -> auth.registerSponsor(registration)).getStatusCode().value());
    }

    @Test
    void rejectsDuplicateEmail() {
        register();
        assertThrows(org.springframework.dao.DuplicateKeyException.class, this::register);
    }

    @Test
    void checksChairAndCommitteeMembershipIndependently() {
        int id = register().user_id();
        db.update("INSERT INTO Chair VALUES (?)", id);
        db.update("INSERT INTO Reviewer VALUES (?)", id);
        db.update("""
            INSERT INTO Conference (name, start_date, end_date, submission_deadline, chair_id)
            VALUES (?, CURDATE(), CURDATE(), NOW(), ?)
            """, email, id);
        int conference = db.queryForObject("SELECT conference_id FROM Conference WHERE chair_id = ?", Integer.class, id);
        auth.login(new Login(email, password, AccountType.academic), request);
        var access = new AccessControl(auth, request, db);
        assertEquals(id, access.requireChair(conference));
        assertThrows(ResponseStatusException.class, () -> access.requireChair(-1));
        assertThrows(ResponseStatusException.class, () -> access.requireReviewer(conference));
        db.update("INSERT INTO Serves_On (reviewer_id, conference_id) VALUES (?, ?)", id, conference);
        assertEquals(id, access.requireReviewer(conference));
        assertThrows(ResponseStatusException.class, () -> access.requireRole(Role.Admin));
    }

    @Test
    void resetRevokesSessionsAndConsumesToken() {
        int id = register().user_id();
        auth.login(new Login(email, password, AccountType.academic), request);
        String token = "a".repeat(64);
        db.update("INSERT INTO PasswordReset VALUES (?, UNHEX(SHA2(?, 256)), NOW() + INTERVAL 1 MINUTE)", id, token);
        resets.reset(token, "New-password-42");
        assertNull(auth.current(request));
        assertThrows(ResponseStatusException.class, () -> resets.reset(token, password));
    }
}
