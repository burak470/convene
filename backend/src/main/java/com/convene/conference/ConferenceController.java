package com.convene.conference;

import com.convene.auth.AccessControl;
import com.convene.auth.AuthModels.Role;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import static com.convene.conference.ConferenceModels.*;

@RestController
@RequestMapping("/api/conferences")
class ConferenceController {
    private final ConferenceService conferences;
    private final AccessControl access;
    private final JdbcTemplate db;

    ConferenceController(ConferenceService conferences, AccessControl access, JdbcTemplate db) {
        this.conferences = conferences;
        this.access = access;
        this.db = db;
    }

    @GetMapping("/open")
    List<Summary> open() { return conferences.open(); }

    @GetMapping("/sponsorable")
    List<Summary> sponsorable() { return conferences.sponsorable(); }

    @GetMapping("/chair")
    List<Summary> chaired() { return conferences.chaired(); }

    @GetMapping("/reviewer")
    List<Summary> reviewing() { return conferences.reviewing(); }

    @GetMapping("/invitations")
    List<Invitation> invitations() { return conferences.invitations(); }

    @PatchMapping("/{id}/invitation")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void respond(@PathVariable int id, @Valid @RequestBody InvitationResponse input) {
        conferences.respond(id, input.decision());
    }

    @GetMapping("/reviewers")
    List<Map<String, Object>> reviewers() {
        access.requireRole(Role.Chair);
        return db.queryForList("""
            SELECT user_id AS id, CONCAT(first_name, ' ', last_name) AS name, affiliation
            FROM Reviewer JOIN `User` USING (user_id) ORDER BY last_name, first_name, user_id
            """);
    }

    record AuthorContact(int user_id, String name, String email, String affiliation) {}

    @GetMapping("/author")
    AuthorContact author(@RequestParam String email) {
        access.requireRole(Role.Author);
        return db.query("""
            SELECT u.user_id, CONCAT(u.first_name, ' ', u.last_name), u.email, u.affiliation
            FROM `User` u
            WHERE LOWER(u.email) = LOWER(?)
              AND (u.is_admin = FALSE
                   OR EXISTS (SELECT 1 FROM Author a WHERE a.user_id = u.user_id)
                   OR EXISTS (SELECT 1 FROM Reviewer r WHERE r.user_id = u.user_id)
                   OR EXISTS (SELECT 1 FROM Chair c WHERE c.user_id = u.user_id))
            """, (rs, row) -> new AuthorContact(rs.getInt(1), rs.getString(2), rs.getString(3), rs.getString(4)),
            email.strip()).stream().findFirst().orElseThrow(() ->
                new org.springframework.web.server.ResponseStatusException(HttpStatus.NOT_FOUND, "No registered user found with that email."));
    }

    @GetMapping("/areas")
    List<Map<String, Object>> areas() {
        return db.queryForList("SELECT area_id AS id, name FROM ResearchArea ORDER BY name");
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Summary create(@Valid @RequestBody Create input) { return conferences.create(input); }
}
