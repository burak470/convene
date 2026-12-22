package com.convene.session;

import com.convene.session.SessionDtos.ParallelAuthorWarning;
import com.convene.session.SessionDtos.SessionPaperResponse;
import com.convene.session.SessionDtos.VenueResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Types;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public class SessionRepository {

    private final JdbcTemplate jdbc;

    public SessionRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record SessionRow(
            int sessionId,
            String title,
            String trackName,
            String sessionChair,
            LocalDateTime startTime,
            LocalDateTime endTime,
            int conferenceId,
            int venueId,
            String roomName,
            String building,
            int capacity
    ) {
    }

    public record PaperConferenceInfo(
            int paperId,
            String status,
            int conferenceId
    ) {
    }

    public record ConferenceDates(java.time.LocalDate startDate, java.time.LocalDate endDate) {
    }

    public Optional<ConferenceDates> findConferenceDates(int conferenceId) {
        return jdbc.query("SELECT start_date, end_date FROM `Conference` WHERE conference_id = ?",
                (rs, n) -> new ConferenceDates(rs.getObject("start_date", java.time.LocalDate.class),
                        rs.getObject("end_date", java.time.LocalDate.class)),
                conferenceId).stream().findFirst();
    }

    public boolean isChairOfConference(int chairId, int conferenceId) {
        Boolean owns = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM `Conference` WHERE conference_id = ? AND chair_id = ?)",
                Boolean.class, conferenceId, chairId);
        return Boolean.TRUE.equals(owns);
    }

    public List<VenueResponse> findAllVenues() {
        String sql = """
                SELECT venue_id, room_name, capacity, building
                FROM `Venue`
                ORDER BY room_name ASC, venue_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> new VenueResponse(
                rs.getInt("venue_id"),
                rs.getString("room_name"),
                rs.getInt("capacity"),
                rs.getString("building")
        ));
    }

    public Optional<VenueResponse> findVenueById(int venueId) {
        String sql = "SELECT venue_id, room_name, capacity, building FROM `Venue` WHERE venue_id = ?";
        List<VenueResponse> rows = jdbc.query(sql, (rs, rowNum) -> new VenueResponse(
                rs.getInt("venue_id"),
                rs.getString("room_name"),
                rs.getInt("capacity"),
                rs.getString("building")
        ), venueId);
        return rows.stream().findFirst();
    }

    public int insertVenue(String roomName, int capacity, String building) {
        String sql = "INSERT INTO `Venue` (room_name, capacity, building) VALUES (?, ?, ?)";
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, roomName);
            ps.setInt(2, capacity);
            ps.setString(3, building);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        return key != null ? key.intValue() : 0;
    }

    public List<SessionRow> findSessionsByConference(int conferenceId) {
        String sql = """
                SELECT s.session_id,
                       s.title,
                       s.track_name,
                       s.session_chair,
                       s.start_time,
                       s.end_time,
                       s.conference_id,
                       s.venue_id,
                       v.room_name,
                       v.building,
                       v.capacity
                FROM `Session` s
                         JOIN `Venue` v ON v.venue_id = s.venue_id
                WHERE s.conference_id = ?
                ORDER BY s.start_time ASC, s.session_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> mapSessionRow(rs), conferenceId);
    }

    public Optional<SessionRow> findSessionById(int sessionId) {
        String sql = """
                SELECT s.session_id,
                       s.title,
                       s.track_name,
                       s.session_chair,
                       s.start_time,
                       s.end_time,
                       s.conference_id,
                       s.venue_id,
                       v.room_name,
                       v.building,
                       v.capacity
                FROM `Session` s
                         JOIN `Venue` v ON v.venue_id = s.venue_id
                WHERE s.session_id = ?
                """;
        List<SessionRow> rows = jdbc.query(sql, (rs, rowNum) -> mapSessionRow(rs), sessionId);
        return rows.stream().findFirst();
    }

    public List<SessionPaperResponse> findPapersBySessionId(int sessionId) {
        String sql = """
                SELECT p.paper_id,
                       p.title,
                       t.name                                                 AS track_name,
                       COALESCE((SELECT GROUP_CONCAT(CONCAT(u.first_name, ' ', u.last_name)
                                                     ORDER BY w.author_order, u.user_id SEPARATOR ', ')
                                 FROM `Writes` w
                                          JOIN `User` u ON u.user_id = w.author_id
                                 WHERE w.paper_id = p.paper_id), '')          AS authors,
                       pss.avg_score
                FROM `Paper` p
                         JOIN `Track` t ON t.track_id = p.track_id
                         LEFT JOIN `PaperScoreSummary` pss ON pss.paper_id = p.paper_id
                WHERE p.session_id = ?
                ORDER BY p.paper_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> new SessionPaperResponse(
                rs.getInt("paper_id"),
                rs.getString("title"),
                rs.getString("track_name"),
                rs.getString("authors"),
                rs.getBigDecimal("avg_score")
        ), sessionId);
    }

    public int insertSession(
            int conferenceId,
            String title,
            String trackName,
            String sessionChair,
            LocalDateTime startTime,
            LocalDateTime endTime,
            int venueId
    ) {
        String sql = """
                INSERT INTO `Session` (title, track_name, session_chair, start_time, end_time, conference_id, venue_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """;
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, title);
            ps.setString(2, trackName);
            ps.setString(3, sessionChair);
            ps.setObject(4, startTime);
            ps.setObject(5, endTime);
            ps.setInt(6, conferenceId);
            ps.setInt(7, venueId);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        return key != null ? key.intValue() : 0;
    }

    public int updateSession(
            int sessionId,
            String title,
            String trackName,
            String sessionChair,
            LocalDateTime startTime,
            LocalDateTime endTime,
            int venueId
    ) {
        String sql = """
                UPDATE `Session`
                SET title         = ?,
                    track_name    = ?,
                    session_chair = ?,
                    start_time    = ?,
                    end_time      = ?,
                    venue_id      = ?
                WHERE session_id = ?
                """;
        return jdbc.update(
                sql,
                title,
                trackName,
                sessionChair,
                startTime,
                endTime,
                venueId,
                sessionId
        );
    }

    public void clearSessionPapers(int sessionId) {
        jdbc.update("UPDATE `Paper` SET session_id = NULL WHERE session_id = ?", sessionId);
    }

    public int deleteSession(int sessionId) {
        return jdbc.update("DELETE FROM `Session` WHERE session_id = ?", sessionId);
    }

    public Optional<PaperConferenceInfo> findPaperConferenceInfo(int paperId) {
        String sql = """
                SELECT p.paper_id, p.status, t.conference_id
                FROM `Paper` p
                         JOIN `Track` t ON t.track_id = p.track_id
                WHERE p.paper_id = ?
                """;
        List<PaperConferenceInfo> rows = jdbc.query(sql, (rs, rowNum) -> new PaperConferenceInfo(
                rs.getInt("paper_id"),
                rs.getString("status"),
                rs.getInt("conference_id")
        ), paperId);
        return rows.stream().findFirst();
    }

    public void updatePaperSession(int paperId, Integer sessionId) {
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement("UPDATE `Paper` SET session_id = ? WHERE paper_id = ?");
            if (sessionId != null) {
                ps.setInt(1, sessionId);
            } else {
                ps.setNull(1, Types.INTEGER);
            }
            ps.setInt(2, paperId);
            return ps;
        });
    }

    public List<ParallelAuthorWarning> findParallelAuthorConflicts(int paperId, int targetSessionId) {
        String sql = """
                SELECT DISTINCT w2.author_id,
                                CONCAT(u.first_name, ' ', u.last_name) AS author_name,
                                s2.session_id                          AS conflicting_session_id,
                                s2.title                               AS conflicting_session_title
                FROM `Writes` w1
                         JOIN `Writes` w2 ON w2.author_id = w1.author_id AND w2.paper_id <> w1.paper_id
                         JOIN `Paper` p2 ON p2.paper_id = w2.paper_id
                         JOIN `Session` s2 ON s2.session_id = p2.session_id
                         JOIN `Session` target ON target.session_id = ?
                         JOIN `User` u ON u.user_id = w2.author_id
                WHERE w1.paper_id = ?
                  AND s2.session_id <> target.session_id
                  AND target.start_time < s2.end_time
                  AND target.end_time > s2.start_time
                ORDER BY w2.author_id ASC, s2.session_id ASC
                """;

        return jdbc.query(sql, (rs, rowNum) -> new ParallelAuthorWarning(
                rs.getInt("author_id"),
                rs.getString("author_name"),
                rs.getInt("conflicting_session_id"),
                rs.getString("conflicting_session_title")
        ), targetSessionId, paperId);
    }

    public List<ParallelAuthorWarning> findParallelAuthorConflictsForSession(int sessionId) {
        String sql = """
                SELECT DISTINCT w2.author_id,
                                CONCAT(u.first_name, ' ', u.last_name) AS author_name,
                                s2.session_id                          AS conflicting_session_id,
                                s2.title                               AS conflicting_session_title
                FROM `Paper` p1
                         JOIN `Writes` w1 ON w1.paper_id = p1.paper_id
                         JOIN `Writes` w2 ON w2.author_id = w1.author_id AND w2.paper_id <> w1.paper_id
                         JOIN `Paper` p2 ON p2.paper_id = w2.paper_id
                         JOIN `Session` s2 ON s2.session_id = p2.session_id
                         JOIN `Session` target ON target.session_id = p1.session_id
                         JOIN `User` u ON u.user_id = w2.author_id
                WHERE p1.session_id = ?
                  AND s2.session_id <> target.session_id
                  AND target.start_time < s2.end_time
                  AND target.end_time > s2.start_time
                ORDER BY w2.author_id ASC, s2.session_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> new ParallelAuthorWarning(
                rs.getInt("author_id"),
                rs.getString("author_name"),
                rs.getInt("conflicting_session_id"),
                rs.getString("conflicting_session_title")
        ), sessionId);
    }

    private SessionRow mapSessionRow(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new SessionRow(
                rs.getInt("session_id"),
                rs.getString("title"),
                rs.getString("track_name"),
                rs.getString("session_chair"),
                rs.getObject("start_time", LocalDateTime.class),
                rs.getObject("end_time", LocalDateTime.class),
                rs.getInt("conference_id"),
                rs.getInt("venue_id"),
                rs.getString("room_name"),
                rs.getString("building"),
                rs.getInt("capacity")
        );
    }
}
