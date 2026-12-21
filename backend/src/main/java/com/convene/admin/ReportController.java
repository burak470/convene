package com.convene.admin;

import com.convene.auth.AccessControl;
import com.convene.auth.AuthModels.Role;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api/admin/reports/conferences")
@Transactional(readOnly = true)
public class ReportController {
    private final JdbcTemplate db;
    private final AccessControl access;

    ReportController(JdbcTemplate db, AccessControl access) {
        this.db = db;
        this.access = access;
    }

    record Report(List<Map<String,Object>> tracks, List<Map<String,Object>> reviewers,
                  List<Map<String,Object>> authors, Map<String,Object> generation) {}

    @PostMapping("/{id}")
    @Transactional
    public Report generate(@PathVariable int id) {
        int admin = access.requireRole(Role.Admin);
        db.update("""
            INSERT INTO Report (conference_id, admin_id)
            SELECT conference_id, ? FROM Conference WHERE conference_id = ?
            ON DUPLICATE KEY UPDATE admin_id = ?, generated_at = NOW()
            """, admin, id, admin);
        return report(id);
    }

    @GetMapping({"", "/{id}"})
    public Report report(@PathVariable(required = false) Integer id) {
        var metadata = db.queryForList("""
            SELECT r.report_id AS reportId, r.generated_at AS generatedAt, r.admin_id AS adminId
            FROM Conference c LEFT JOIN Report r USING (conference_id) WHERE c.conference_id = ?
            """, id);
        if (id != null && metadata.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown conference.");

        var tracks = db.queryForList("""
            SELECT t.track_id AS id, c.name AS conference, t.name AS track, COUNT(p.paper_id) AS submissions,
                   COUNT(CASE WHEN p.status = 'Accepted' THEN 1 END) AS accepted
            FROM Track t JOIN Conference c USING (conference_id) LEFT JOIN Paper p USING (track_id)
            WHERE (? IS NULL OR c.conference_id = ?)
            GROUP BY t.track_id, c.name, t.name ORDER BY submissions DESC, t.track_id
            """, id, id);
        var reviewers = db.queryForList("""
            WITH workload AS (
                SELECT a.reviewer_id, t.conference_id, a.paper_id, r.review_id,
                       -- A review dated before its assignment has no meaningful completion time.
                       CASE WHEN r.submission_date >= a.assigned_at
                            THEN TIMESTAMPDIFF(SECOND, a.assigned_at, r.submission_date) / 86400.0 END AS days_taken
                FROM Assigned a JOIN Paper p USING (paper_id) JOIN Track t USING (track_id)
                LEFT JOIN Review r ON r.paper_id = a.paper_id AND r.reviewer_id = a.reviewer_id
            ), members AS (
                SELECT reviewer_id, conference_id FROM Serves_On
                UNION SELECT reviewer_id, conference_id FROM workload
            )
            SELECT u.user_id AS id, CONCAT(u.first_name,' ',u.last_name) AS name, u.affiliation AS inst,
                   COUNT(w.paper_id) AS assigned, COUNT(w.review_id) AS completed,
                   COUNT(w.days_taken) AS timed, AVG(w.days_taken) AS avgDays
            FROM members m JOIN `User` u ON u.user_id = m.reviewer_id
            LEFT JOIN workload w ON w.reviewer_id = m.reviewer_id AND w.conference_id = m.conference_id
            WHERE (? IS NULL OR m.conference_id = ?)
            GROUP BY u.user_id ORDER BY assigned DESC, u.user_id
            """, id, id);
        var authors = db.queryForList("""
            SELECT u.user_id AS id, CONCAT(u.first_name,' ',u.last_name) AS name, u.affiliation AS inst,
                   COUNT(*) AS submissions, COUNT(CASE WHEN p.status = 'Accepted' THEN 1 END) AS accepted,
                   GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ' | ') AS venues
            FROM Writes w JOIN `User` u ON u.user_id = w.author_id JOIN Paper p USING (paper_id)
            JOIN Track t USING (track_id) JOIN Conference c USING (conference_id)
            WHERE (? IS NULL OR c.conference_id = ?)
            GROUP BY u.user_id ORDER BY submissions DESC, accepted DESC, u.user_id
            """, id, id);
        // LEFT JOIN yields a row of NULLs for a conference that has no generated report yet.
        var generation = metadata.isEmpty() || metadata.getFirst().get("reportId") == null ? null : metadata.getFirst();
        return new Report(tracks, reviewers, authors, generation);
    }
}
