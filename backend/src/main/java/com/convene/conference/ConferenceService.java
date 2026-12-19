package com.convene.conference;

import com.convene.auth.AccessControl;
import com.convene.auth.AuthModels.Role;
import org.springframework.jdbc.core.JdbcTemplate;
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

    public List<Summary> chaired() {
        return list("WHERE c.chair_id = ?", access.requireRole(Role.Chair));
    }

    public List<Summary> reviewing() {
        return list("JOIN Serves_On s ON s.conference_id = c.conference_id WHERE s.reviewer_id = ?",
                    access.requireRole(Role.Reviewer));
    }

    public List<Summary> all() {
        access.requireRole(Role.Admin);
        return list("");
    }

    private List<Summary> list(String scope, Object... args) {
        var results = new LinkedHashMap<Integer, Summary>();
        db.query("""
            SELECT c.*, c.area_id, c.approval_status, c.requested_at, a.name AS area,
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
                        rs.getInt("remaining"), new ArrayList<>()));
                }
                if (rs.getObject("track_id") != null) results.get(id).tracks().add(
                    new Track(rs.getInt("track_id"), rs.getString("track_name"), rs.getString("description"), rs.getInt("track_count")));
            }, args);
        return List.copyOf(results.values());
    }

    @Transactional
    public Summary create(Create input) {
        int chair = access.requireRole(Role.Chair);
        input.validateSchedule();
        var key = new GeneratedKeyHolder();
        db.update(connection -> {
            var ps = connection.prepareStatement("""
                INSERT INTO Conference (name, location_city, location_country, start_date, end_date,
                    submission_deadline, review_deadline, registration_deadline, chair_id, area_id, approval_status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Approval')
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
            return ps;
        }, key);
        int id = Objects.requireNonNull(key.getKey()).intValue();
        for (var t : input.tracks()) {
            db.update("INSERT INTO Track (conference_id, name, description) VALUES (?, ?, ?)", id, t.name().strip(), t.description());
        }
        if (input.reviewerIds() != null) {
            for (int reviewer : input.reviewerIds()) {
                db.update("INSERT INTO Serves_On (conference_id, reviewer_id) VALUES (?, ?)", id, reviewer);
            }
        }
        return list("WHERE c.conference_id = ?", id).getFirst();
    }
}
