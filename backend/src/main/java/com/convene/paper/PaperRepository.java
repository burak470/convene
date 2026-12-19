package com.convene.paper;

import com.convene.paper.PaperDtos.AnonymousReview;
import com.convene.paper.PaperDtos.DecisionSummary;
import com.convene.paper.PaperDtos.OpenConferenceRow;
import com.convene.paper.PaperDtos.OpenTrack;
import com.convene.paper.PaperDtos.PaperAuthor;
import com.convene.paper.PaperDtos.PaperStatusRow;
import com.convene.paper.PaperDtos.PaperVersionResponse;
import com.convene.paper.PaperDtos.RegisteredUser;
import com.convene.paper.PaperDtos.SubmissionTarget;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public class PaperRepository {

    /** Stored at the start of revision_note, the only column that can tell a final version from a revision. */
    static final String CAMERA_READY_NOTE = "Camera-ready version";

    private static final String PAPER_STATUS_SELECT = """
            SELECT aps.paper_id, aps.title, aps.status, aps.submission_date, aps.decision_date,
                   aps.conference_id, aps.conference_name, aps.submission_deadline,
                   aps.track_id, aps.track_name, aps.latest_version,
                   aps.can_upload_revision, aps.can_upload_camera_ready,
                   p.abstract,
                   (aps.status = 'Accepted'
                       AND EXISTS (SELECT 1
                                   FROM `PaperVersion` v
                                   WHERE v.paper_id = aps.paper_id
                                     AND v.revision_note LIKE CONCAT(?, '%'))) AS camera_ready_uploaded,
                   (SELECT COUNT(*)
                    FROM AuthorVisibleReviews avr
                    WHERE avr.paper_id = aps.paper_id)                        AS visible_review_count
            FROM AuthorPaperStatus aps
                     JOIN `Paper` p ON p.paper_id = aps.paper_id
            WHERE aps.author_id = ?
            """;

    private static final RowMapper<PaperStatusRow> PAPER_STATUS_MAPPER = (rs, i) -> new PaperStatusRow(
            rs.getInt("paper_id"),
            rs.getString("title"),
            rs.getString("status"),
            rs.getObject("submission_date", LocalDateTime.class),
            rs.getObject("decision_date", LocalDate.class),
            rs.getInt("conference_id"),
            rs.getString("conference_name"),
            rs.getObject("submission_deadline", LocalDateTime.class),
            rs.getInt("track_id"),
            rs.getString("track_name"),
            rs.getInt("latest_version"),
            rs.getBoolean("can_upload_revision"),
            rs.getBoolean("can_upload_camera_ready"),
            rs.getString("abstract"),
            rs.getBoolean("camera_ready_uploaded"),
            rs.getInt("visible_review_count"));

    private static final RowMapper<RegisteredUser> USER_MAPPER = (rs, i) -> new RegisteredUser(
            rs.getInt("user_id"),
            rs.getString("first_name"),
            rs.getString("last_name"),
            rs.getString("email"),
            rs.getString("affiliation"));

    private final JdbcTemplate jdbc;

    public PaperRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // --- Submission (report 4.1.5 and 4.1.6) ---

    public List<OpenConferenceRow> findOpenConferences(int userId) {
        String sql = """
                SELECT oc.conference_id, oc.conference_name, oc.location_city, oc.location_country,
                       oc.start_date, oc.end_date, oc.submission_deadline, oc.days_left,
                       (SELECT COUNT(*)
                        FROM `Writes` w
                                 JOIN `Paper` p ON p.paper_id = w.paper_id
                                 JOIN `Track` t ON t.track_id = p.track_id
                        WHERE w.author_id = ?
                          AND t.conference_id = oc.conference_id) AS quota_used
                FROM OpenConferences oc
                ORDER BY oc.submission_deadline, oc.conference_name
                """;
        return jdbc.query(sql, (rs, i) -> new OpenConferenceRow(
                rs.getInt("conference_id"),
                rs.getString("conference_name"),
                rs.getString("location_city"),
                rs.getString("location_country"),
                rs.getObject("start_date", LocalDate.class),
                rs.getObject("end_date", LocalDate.class),
                rs.getObject("submission_deadline", LocalDateTime.class),
                rs.getInt("days_left"),
                rs.getInt("quota_used")), userId);
    }

    public List<OpenTrack> findOpenTracks(int conferenceId) {
        String sql = """
                SELECT t.track_id, t.name, t.description
                FROM `Track` t
                         JOIN OpenConferences oc ON oc.conference_id = t.conference_id
                WHERE t.conference_id = ?
                ORDER BY t.name
                """;
        return jdbc.query(sql, (rs, i) -> new OpenTrack(
                rs.getInt("track_id"),
                rs.getString("name"),
                rs.getString("description")), conferenceId);
    }

    public Optional<SubmissionTarget> findSubmissionTarget(int trackId, int userId) {
        String sql = """
                SELECT c.name                                            AS conference_name,
                       t.name                                            AS track_name,
                       c.submission_deadline,
                       TIMESTAMPDIFF(HOUR, NOW(), c.submission_deadline) AS hours_left,
                       (SELECT COUNT(*)
                        FROM `Writes` w
                                 JOIN `Paper` p ON p.paper_id = w.paper_id
                                 JOIN `Track` t2 ON t2.track_id = p.track_id
                        WHERE w.author_id = ?
                          AND t2.conference_id = c.conference_id)        AS quota_used
                FROM `Track` t
                         JOIN `Conference` c ON c.conference_id = t.conference_id
                WHERE t.track_id = ?
                """;
        return jdbc.query(sql, (rs, i) -> new SubmissionTarget(
                rs.getString("conference_name"),
                rs.getString("track_name"),
                rs.getObject("submission_deadline", LocalDateTime.class),
                rs.getLong("hours_left"),
                rs.getInt("quota_used")), userId, trackId).stream().findFirst();
    }

    public Optional<RegisteredUser> findUserByEmail(String email) {
        return jdbc.query("""
                SELECT user_id, first_name, last_name, email, affiliation
                FROM `User`
                WHERE email = ?
                """, USER_MAPPER, email).stream().findFirst();
    }

    public Optional<RegisteredUser> findUserById(int userId) {
        return jdbc.query("""
                SELECT user_id, first_name, last_name, email, affiliation
                FROM `User`
                WHERE user_id = ?
                """, USER_MAPPER, userId).stream().findFirst();
    }

    /** The chair of the conference becomes the decision chair of the paper. */
    public int insertPaper(String title, String abstractText, int trackId) {
        String sql = """
                INSERT INTO `Paper` (title, abstract, submission_date, status, track_id, decision_chair_id)
                SELECT ?, ?, NOW(), 'Submitted', t.track_id, c.chair_id
                FROM `Track` t
                         JOIN `Conference` c ON c.conference_id = t.conference_id
                WHERE t.track_id = ?
                """;
        KeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, title);
            ps.setString(2, abstractText);
            ps.setInt(3, trackId);
            return ps;
        }, keys);
        Number key = keys.getKey();
        if (key == null) {
            throw new IllegalStateException("Paper was not created.");
        }
        return key.intValue();
    }

    public void ensureAuthorRole(int userId) {
        jdbc.update("INSERT IGNORE INTO `Author` (user_id) VALUES (?)", userId);
    }

    public void insertWrites(int authorId, int paperId, int authorOrder) {
        jdbc.update("INSERT INTO `Writes` (author_id, paper_id, author_order) VALUES (?, ?, ?)",
                authorId, paperId, authorOrder);
    }

    public void insertKeyword(int paperId, String keyword) {
        jdbc.update("INSERT INTO `PaperKeyword` (paper_id, keyword) VALUES (?, ?)", paperId, keyword);
    }

    public void insertFirstVersion(int paperId, byte[] pdf) {
        jdbc.update("INSERT INTO `PaperVersion` (paper_id, version_no, file, submitted_at) VALUES (?, 1, ?, NOW())",
                paperId, pdf);
    }

    // --- Author dashboard (report 4.1.4.3) ---

    public List<PaperStatusRow> findPapersOfAuthor(int authorId) {
        return jdbc.query(PAPER_STATUS_SELECT + "ORDER BY aps.submission_date DESC, aps.paper_id DESC",
                PAPER_STATUS_MAPPER, CAMERA_READY_NOTE, authorId);
    }

    public Optional<PaperStatusRow> findPaperOfAuthor(int paperId, int authorId) {
        return jdbc.query(PAPER_STATUS_SELECT + "AND aps.paper_id = ?",
                PAPER_STATUS_MAPPER, CAMERA_READY_NOTE, authorId, paperId).stream().findFirst();
    }

    public List<PaperAuthor> findAuthors(int paperId) {
        String sql = """
                SELECT u.user_id, CONCAT(u.first_name, ' ', u.last_name) AS name, u.email, u.affiliation,
                       w.author_order
                FROM `Writes` w
                         JOIN `User` u ON u.user_id = w.author_id
                WHERE w.paper_id = ?
                ORDER BY w.author_order, u.user_id
                """;
        return jdbc.query(sql, (rs, i) -> new PaperAuthor(
                rs.getInt("user_id"),
                rs.getString("name"),
                rs.getString("email"),
                rs.getString("affiliation"),
                rs.getInt("author_order")), paperId);
    }

    public List<String> findKeywords(int paperId) {
        return jdbc.queryForList("SELECT keyword FROM `PaperKeyword` WHERE paper_id = ? ORDER BY keyword",
                String.class, paperId);
    }

    // --- Versions (report 4.1.7) ---

    public List<PaperVersionResponse> findVersions(int paperId, int authorId) {
        String sql = """
                SELECT v.version_no, v.submitted_at, v.revision_note
                FROM `PaperVersion` v
                         JOIN `Writes` w ON w.paper_id = v.paper_id
                WHERE v.paper_id = ?
                  AND w.author_id = ?
                ORDER BY v.version_no DESC
                """;
        return jdbc.query(sql, (rs, i) -> new PaperVersionResponse(
                rs.getInt("version_no"),
                rs.getObject("submitted_at", LocalDateTime.class),
                rs.getString("revision_note")), paperId, authorId);
    }

    /** Returns the number of inserted rows: 0 when the user is not an author of the paper. */
    public int insertNextVersion(int paperId, int authorId, byte[] pdf, String revisionNote) {
        String sql = """
                INSERT INTO `PaperVersion` (paper_id, version_no, file, submitted_at, revision_note)
                SELECT w.paper_id,
                       (SELECT MAX(v.version_no) + 1 FROM `PaperVersion` v WHERE v.paper_id = w.paper_id),
                       ?, NOW(), ?
                FROM `Writes` w
                WHERE w.paper_id = ?
                  AND w.author_id = ?
                """;
        return jdbc.update(sql, pdf, revisionNote, paperId, authorId);
    }

    /** Readable by the paper's authors, its decision chair and the reviewers assigned to it. */
    public Optional<byte[]> findVersionFile(int paperId, int versionNo, int userId) {
        String sql = """
                SELECT v.file
                FROM `PaperVersion` v
                         JOIN `Paper` p ON p.paper_id = v.paper_id
                WHERE v.paper_id = ?
                  AND v.version_no = ?
                  AND (p.decision_chair_id = ?
                    OR EXISTS (SELECT 1 FROM `Writes` w WHERE w.paper_id = v.paper_id AND w.author_id = ?)
                    OR EXISTS (SELECT 1 FROM `Assigned` a WHERE a.paper_id = v.paper_id AND a.reviewer_id = ?))
                """;
        return jdbc.query(sql, (rs, i) -> rs.getBytes("file"), paperId, versionNo, userId, userId, userId)
                .stream().findFirst();
    }

    // --- Decisions and anonymous reviews (report 4.1.11) ---

    public Optional<DecisionSummary> findDecision(int paperId, int authorId) {
        String sql = """
                SELECT aps.paper_id, aps.title, aps.conference_name, aps.track_name, aps.latest_version,
                       aps.status, aps.decision_date, pss.avg_score AS composite_score
                FROM AuthorPaperStatus aps
                         JOIN PaperScoreSummary pss ON pss.paper_id = aps.paper_id
                WHERE aps.paper_id = ?
                  AND aps.author_id = ?
                  AND aps.status IN ('Accepted', 'Rejected')
                """;
        return jdbc.query(sql, (rs, i) -> new DecisionSummary(
                rs.getInt("paper_id"),
                rs.getString("title"),
                rs.getString("conference_name"),
                rs.getString("track_name"),
                rs.getInt("latest_version"),
                rs.getString("status"),
                rs.getObject("decision_date", LocalDate.class),
                rs.getBigDecimal("composite_score")), paperId, authorId).stream().findFirst();
    }

    public List<AnonymousReview> findVisibleReviews(int paperId, int authorId) {
        String sql = """
                SELECT avr.reviewer_label, avr.originality_score, avr.technical_quality_score,
                       avr.evaluation_score, avr.clarity_score, avr.confidence, avr.recommendation,
                       avr.score, avr.comments, avr.submission_date
                FROM AuthorVisibleReviews avr
                         JOIN `Writes` w ON w.paper_id = avr.paper_id
                WHERE avr.paper_id = ?
                  AND w.author_id = ?
                ORDER BY avr.reviewer_label
                """;
        return jdbc.query(sql, (rs, i) -> new AnonymousReview(
                rs.getString("reviewer_label"),
                nullableInt(rs, "originality_score"),
                nullableInt(rs, "technical_quality_score"),
                nullableInt(rs, "evaluation_score"),
                nullableInt(rs, "clarity_score"),
                rs.getString("confidence"),
                rs.getString("recommendation"),
                rs.getBigDecimal("score"),
                rs.getString("comments"),
                rs.getObject("submission_date", LocalDateTime.class)), paperId, authorId);
    }

    private static Integer nullableInt(ResultSet rs, String column) throws SQLException {
        int value = rs.getInt(column);
        return rs.wasNull() ? null : value;
    }
}
