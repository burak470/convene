package com.convene.conference;

import com.convene.auth.AccessControl;
import com.convene.auth.AuthModels.Role;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.sql.Statement;
import java.time.*;
import java.util.*;
import static com.convene.conference.ConferenceModels.*;

@Service
@Transactional(readOnly = true)
public class ConferenceService {
    private final JdbcTemplate db;
    private final AccessControl access;

    public ConferenceService(JdbcTemplate db, AccessControl access) {
        this.db = db;
        this.access = access;
    }

    public List<Summary> open() {
        access.requireSession();
        return list("JOIN OpenConferences o ON o.conference_id = c.conference_id");
    }

    public List<Summary> sponsorable() {
        access.requireSponsor();
        return list("WHERE c.approval_status = 'Approved' AND c.end_date >= CURDATE()");
    }

    public List<Summary> chaired() {
        return list("WHERE c.chair_id = ?", access.requireRole(Role.Chair));
    }

    public List<Summary> reviewing() {
        return list("JOIN Serves_On s ON s.conference_id = c.conference_id WHERE s.reviewer_id = ? AND c.approval_status <> 'Rejected'",
                    access.requireRole(Role.Reviewer));
    }

    public List<Invitation> invitations() {
        int reviewer = access.requireRole(Role.Reviewer);
        return db.query("""
            SELECT c.conference_id, c.name, c.review_deadline, i.invited_at, c.approval_status
            FROM PC_Invitation i JOIN Conference c USING (conference_id)
            WHERE i.reviewer_id = ? AND i.status = 'Pending' AND c.approval_status <> 'Rejected'
              AND (c.review_deadline IS NULL OR c.review_deadline > NOW())
            ORDER BY i.invited_at DESC, c.conference_id
            """, (rs, row) -> new Invitation(rs.getInt(1), rs.getString(2),
                rs.getObject(3, LocalDateTime.class), rs.getObject(4, LocalDateTime.class), rs.getString(5)), reviewer);
    }

    @Transactional
    public void respond(int conferenceId, Decision decision) {
        int reviewer = access.requireRole(Role.Reviewer);
        int changed = db.update("""
            UPDATE PC_Invitation i JOIN Conference c USING (conference_id)
            SET i.status = ?, i.responded_at = NOW()
            WHERE i.conference_id = ? AND i.reviewer_id = ? AND i.status = 'Pending'
              AND c.approval_status <> 'Rejected' AND (c.review_deadline IS NULL OR c.review_deadline > NOW())
            """, decision.name(), conferenceId, reviewer);
        if (changed != 1) throw new ResponseStatusException(HttpStatus.CONFLICT, "Invitation is no longer available.");
        if (decision == Decision.Accepted) {
            db.update("INSERT IGNORE INTO Serves_On (conference_id, reviewer_id) VALUES (?, ?)", conferenceId, reviewer);
        }
    }

    public List<Summary> all() {
        access.requireRole(Role.Admin);
        return list("");
    }

    private List<Summary> list(String scope, Object... args) {
        var results = new LinkedHashMap<Integer, Summary>();
        db.query("""
            SELECT c.*, c.camera_ready_deadline, c.max_submissions_per_author, c.max_papers_per_reviewer,
                   c.area_id, c.approval_status, c.requested_at, a.name AS area,
                   CONCAT(u.first_name, ' ', u.last_name) AS chair_name, u.affiliation,
                   DATEDIFF(c.submission_deadline, NOW()) AS remaining,
                   t.track_id, t.name AS track_name, t.description,
                   COALESCE(p.count_per_track, 0) AS track_count,
                   SUM(COALESCE(p.count_per_track, 0)) OVER (PARTITION BY c.conference_id) AS submissions
            FROM Conference c JOIN `User` u ON u.user_id = c.chair_id
            LEFT JOIN ResearchArea a ON a.area_id = c.area_id
            LEFT JOIN Track t ON t.conference_id = c.conference_id
            LEFT JOIN (SELECT track_id, COUNT(*) AS count_per_track FROM Paper GROUP BY track_id) p
                ON p.track_id = t.track_id
            """ + scope + " ORDER BY c.start_date, c.conference_id, t.track_id", rs -> {
                int id = rs.getInt("conference_id");
                if (!results.containsKey(id)) {
                    results.put(id, new Summary(id, rs.getString("name"), rs.getString("location_city"),
                        rs.getString("location_country"), rs.getObject("start_date", LocalDate.class),
                        rs.getObject("end_date", LocalDate.class), rs.getObject("submission_deadline", LocalDateTime.class),
                        rs.getObject("review_deadline", LocalDateTime.class), rs.getObject("registration_deadline", LocalDateTime.class),
                        rs.getInt("attendee_count"), rs.getInt("chair_id"), rs.getString("chair_name"),
                        rs.getString("affiliation"), rs.getString("approval_status"), rs.getString("area"),
                        rs.getObject("requested_at", LocalDateTime.class), rs.getInt("submissions"),
                        rs.getInt("remaining"), new ArrayList<>(), rs.getObject("camera_ready_deadline", LocalDateTime.class),
                        rs.getInt("max_submissions_per_author"), rs.getInt("max_papers_per_reviewer"), new ArrayList<>()));
                }
                if (rs.getObject("track_id") != null) results.get(id).tracks().add(
                    new Track(rs.getInt("track_id"), rs.getString("track_name"), rs.getString("description"), rs.getInt("track_count")));
            }, args);
        // Fetch criteria separately so joining them cannot multiply track counts.
        if (!results.isEmpty()) {
            new NamedParameterJdbcTemplate(db).query("""
                SELECT conference_id, criterion_id, name, min_score, max_score FROM Review_Criterion
                WHERE conference_id IN (:ids) ORDER BY criterion_id
                """, Map.of("ids", results.keySet()), rs -> {
                    results.get(rs.getInt(1)).reviewCriteria().add(
                            new Criterion(rs.getInt(2), rs.getString(3), rs.getInt(4), rs.getInt(5)));
                });
        }
        return List.copyOf(results.values());
    }

    @Transactional
    public Summary create(Create input) {
        return insert(input, access.requireRole(Role.Chair), "Pending Approval");
    }

    @Transactional
    public Summary createAsAdmin(int chair, Create input) {
        access.requireRole(Role.Admin);
        if (db.queryForList("SELECT user_id FROM Chair WHERE user_id = ? FOR SHARE", Integer.class, chair).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a valid conference chair.");
        }
        return insert(input, chair, "Approved");
    }

    private Summary insert(Create input, int chair, String status) {
        input.validateSchedule();
        var key = new GeneratedKeyHolder();
        db.update(connection -> {
            var ps = connection.prepareStatement("""
                INSERT INTO Conference (name, location_city, location_country, start_date, end_date,
                    submission_deadline, review_deadline, registration_deadline, chair_id, area_id, approval_status,
                    camera_ready_deadline, max_submissions_per_author, max_papers_per_reviewer)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, input.name().strip());
            ps.setString(2, input.locationCity());
            ps.setString(3, input.locationCountry());
            ps.setObject(4, input.startDate());
            ps.setObject(5, input.endDate());
            ps.setObject(6, input.submissionDeadline());
            ps.setObject(7, input.reviewDeadline());
            ps.setObject(8, input.registrationDeadline());
            ps.setInt(9, chair);
            ps.setObject(10, input.areaId());
            ps.setString(11, status);
            ps.setObject(12, input.cameraReadyDeadline());
            ps.setInt(13, input.maxSubmissionsPerAuthor());
            ps.setInt(14, input.maxPapersPerReviewer());
            return ps;
        }, key);
        int id = Objects.requireNonNull(key.getKey()).intValue();
        for (var t : input.tracks()) {
            db.update("INSERT INTO Track (conference_id, name, description) VALUES (?, ?, ?)", id, t.name().strip(), t.description());
        }
        for (var criterion : input.reviewCriteria()) {
            db.update(
                    "INSERT INTO Review_Criterion (conference_id, name, min_score, max_score) VALUES (?, ?, ?, ?)",
                    id,
                    criterion.name().strip(),
                    criterion.minScore(),
                    criterion.maxScore()
            );
        }
        if (input.reviewerIds() != null) {
            for (int reviewer : input.reviewerIds()) {
                if (db.update("""
                    INSERT INTO PC_Invitation (conference_id, reviewer_id)
                    SELECT ?, user_id FROM Reviewer WHERE user_id = ?
                    """, id, reviewer) != 1) {
                    throw new IllegalArgumentException("Select a registered reviewer.");
                }
            }
        }
        return list("WHERE c.conference_id = ?", id).getFirst();
    }
}
