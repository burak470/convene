package com.convene.admin;

import com.convene.auth.*;
import com.convene.auth.AuthModels.*;
import com.convene.conference.ConferenceModels.Summary;
import com.convene.conference.ConferenceModels.Create;
import org.springframework.dao.DataIntegrityViolationException;
import com.convene.conference.ConferenceService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final AccessControl access;
    private final JdbcTemplate db;
    private final AuthRepository accounts;
    private final ConferenceService conferences;

    AdminController(AccessControl access, JdbcTemplate db, AuthRepository accounts, ConferenceService conferences) {
        this.access = access;
        this.db = db;
        this.accounts = accounts;
        this.conferences = conferences;
    }

    @GetMapping("/users")
    public List<User> users() { return accounts.directory(); }

    private void checkTarget(int id) {
        if (id == access.requireRole(Role.Admin)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You cannot remove your own access.");
        }
        if (db.queryForList("SELECT user_id FROM `User` WHERE user_id = ? FOR UPDATE", Integer.class, id).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown user.");
        }
    }

    @DeleteMapping("/users/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable int id) {
        checkTarget(id);
        // Foreign keys with ON DELETE RESTRICT that point at this user's roles.
        var reasons = new ArrayList<String>();
        if (references("SELECT 1 FROM Conference WHERE chair_id = ?", id)) reasons.add("chairs a conference");
        if (references("SELECT 1 FROM Paper WHERE decision_chair_id = ?", id)) reasons.add("is the deciding chair of submitted papers");
        if (references("SELECT 1 FROM Assigned WHERE chair_id = ?", id)) reasons.add("assigned reviewers to papers");
        if (references("SELECT 1 FROM Assigned WHERE reviewer_id = ?", id)) reasons.add("has review assignments");
        if (references("SELECT 1 FROM Report WHERE admin_id = ?", id)) reasons.add("generated admin reports");
        // Writes cascades on delete, which would leave papers without (some of) their authors.
        if (references("SELECT 1 FROM Writes WHERE author_id = ?", id)) reasons.add("is an author of submitted papers");
        if (!reasons.isEmpty()) {
            String last = reasons.removeLast();
            String list = reasons.isEmpty() ? last : String.join(", ", reasons) + " and " + last;
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This account cannot be deleted because the user "
                    + list + ". These records must be reassigned or removed first.");
        }
        try {
            db.update("DELETE FROM `User` WHERE user_id = ?", id);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This account is still linked to conference data and cannot be deleted.");
        }
    }

    private boolean references(String query, int id) {
        return Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS (" + query + ")", Boolean.class, id));
    }

    @PutMapping("/users/{id}/roles/{role}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void grant(@PathVariable int id, @PathVariable Role role) {
        checkTarget(id);
        String sql = switch (role) {
            case Chair -> "INSERT INTO Chair (user_id) VALUES (?) ON DUPLICATE KEY UPDATE user_id = ?";
            case Reviewer -> "INSERT INTO Reviewer (user_id) VALUES (?) ON DUPLICATE KEY UPDATE user_id = ?";
            default -> throw new IllegalArgumentException("Choose Chair or Reviewer.");
        };
        db.update(sql, id, id);
    }

    record Privilege(@NotNull Boolean isAdmin) {}

    @PatchMapping("/users/{id}/admin")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void privilege(@PathVariable int id, @Valid @RequestBody Privilege input) {
        checkTarget(id);
        if (input.isAdmin()) {
            db.update("INSERT INTO Admin (user_id) VALUES (?) ON DUPLICATE KEY UPDATE user_id = ?", id, id);
        } else if (!references("SELECT 1 FROM Report WHERE admin_id = ?", id)) {
            db.update("DELETE FROM Admin WHERE user_id = ?", id);
        }
        db.update("UPDATE `User` SET is_admin = ? WHERE user_id = ?", input.isAdmin(), id);
    }

    @GetMapping("/conferences")
    public List<Summary> conferences() { return conferences.all(); }

    record AdminConference(@Positive int chairId, @NotNull @Valid Create conference) {}

    @PostMapping("/conferences")
    @ResponseStatus(HttpStatus.CREATED)
    public Summary createConference(@Valid @RequestBody AdminConference input) {
        return conferences.createAsAdmin(input.chairId(), input.conference());
    }

    @DeleteMapping("/conferences/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteConference(@PathVariable int id) {
        access.requireRole(Role.Admin);
        var attendees = db.queryForList("SELECT attendee_count FROM Conference WHERE conference_id = ? FOR UPDATE", Integer.class, id);
        if (attendees.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Conference not found.");
        if (attendees.getFirst() > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This conference has attendees and cannot be deleted.");
        }
        db.queryForList("SELECT track_id FROM Track WHERE conference_id = ? FOR UPDATE", Integer.class, id);
        // Preserve research and sponsorship data, including cross-conference track references.
        int linkedSponsorships = Objects.requireNonNull(db.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM Sponsorship s JOIN Track t ON t.track_id = s.assigned_track_id WHERE t.conference_id = ?)
                 OR EXISTS(SELECT 1 FROM SponsorshipPreferredTrack s JOIN Track t USING (track_id) WHERE t.conference_id = ?)
            """, Integer.class, id, id));
        if (linkedSponsorships != 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This conference has sponsorship data and cannot be deleted.");
        }
        try {
            db.update("DELETE FROM Report WHERE conference_id = ?", id);
            db.update("DELETE FROM Track WHERE conference_id = ?", id);
            db.update("DELETE FROM Conference WHERE conference_id = ?", id);
        } catch (DataIntegrityViolationException ex) {
            // The transaction also rolls back track and report removal if a dependent record exists.
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "This conference has linked submissions, sessions, sponsorships or awards and cannot be deleted.");
        }
    }

    record Decision(@NotBlank @Pattern(regexp="Approved|Rejected") String status) {}

    @PatchMapping("/conferences/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void decide(@PathVariable int id, @Valid @RequestBody Decision decision) {
        if (db.update("""
                UPDATE Conference SET approval_status = ?
                WHERE conference_id = ? AND approval_status = 'Pending Approval'
                """, decision.status(), id) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Conference is no longer pending.");
        }
    }

    @GetMapping("/areas")
    public List<Map<String, Object>> areas() {
        return db.queryForList("""
            SELECT CAST(a.area_id AS CHAR) AS id, a.name, a.description,
                   COUNT(DISTINCT CASE WHEN c.end_date >= CURDATE() THEN c.conference_id END) AS activeConferencesCount,
                   COUNT(p.paper_id) AS totalSubmissionsCount
            FROM ResearchArea a LEFT JOIN Conference c ON c.area_id = a.area_id AND c.approval_status = 'Approved'
            LEFT JOIN Track t ON t.conference_id = c.conference_id LEFT JOIN Paper p ON p.track_id = t.track_id
            GROUP BY a.area_id ORDER BY a.name
            """);
    }

    @DeleteMapping("/areas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteArea(@PathVariable int id) {
        access.requireRole(Role.Admin);
        try {
            if (db.update("DELETE FROM ResearchArea WHERE area_id = ?", id) == 0) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Research area not found.");
            }
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This area is used by a conference and cannot be deleted.");
        }
    }

    record Area(@NotBlank @Size(max=150) String name, @Size(max=10000) String description) {}

    @PostMapping("/areas")
    @ResponseStatus(HttpStatus.CREATED)
    public void createArea(@Valid @RequestBody Area area) {
        access.requireRole(Role.Admin);
        try {
            db.update("INSERT INTO ResearchArea (name, description) VALUES (?, ?)", area.name().strip(), area.description());
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A research area with that name already exists.");
        }
    }

    @PutMapping("/areas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateArea(@PathVariable int id, @Valid @RequestBody Area area) {
        access.requireRole(Role.Admin);
        try {
            if (db.update("UPDATE ResearchArea SET name = ?, description = ? WHERE area_id = ?",
                    area.name().strip(), area.description(), id) == 0) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Research area not found.");
            }
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A research area with that name already exists.");
        }
    }
}
