package com.convene.review;

import com.convene.review.ReviewDtos.AssignedPaperReviewResponse;
import com.convene.review.ReviewDtos.ReviewDetailResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Types;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public class ReviewRepository {

    private final JdbcTemplate jdbc;

    public ReviewRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean isAuthorOfPaper(int userId, int paperId) {
        Boolean author = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM `Writes` WHERE author_id = ? AND paper_id = ?)",
                Boolean.class, userId, paperId);
        return Boolean.TRUE.equals(author);
    }

    public boolean isChairOfPaperConference(int userId, int paperId) {
        Boolean chair = jdbc.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM `Paper` p
                    JOIN `Track` t ON t.track_id = p.track_id
                    JOIN `Conference` c ON c.conference_id = t.conference_id
                    WHERE p.paper_id = ? AND c.chair_id = ?
                )
                """, Boolean.class, paperId, userId);
        return Boolean.TRUE.equals(chair);
    }

    public boolean canAccessReviewAttachment(int userId, boolean isAdmin, int reviewId) {
        if (isAdmin) {
            return Boolean.TRUE.equals(jdbc.queryForObject(
                    "SELECT NOT EXISTS (SELECT 1 FROM `Review` r JOIN `Writes` w ON w.paper_id = r.paper_id WHERE r.review_id = ? AND w.author_id = ?)",
                    Boolean.class, reviewId, userId));
        }
        Boolean allowed = jdbc.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM `Review` r
                    JOIN `Paper` p ON p.paper_id = r.paper_id
                    JOIN `Track` t ON t.track_id = p.track_id
                    JOIN `Conference` c ON c.conference_id = t.conference_id
                    WHERE r.review_id = ?
                      AND (r.reviewer_id = ?
                           OR (c.chair_id = ? AND NOT EXISTS (
                               SELECT 1 FROM `Writes` w WHERE w.paper_id = p.paper_id AND w.author_id = ?
                           )))
                )
                """, Boolean.class, reviewId, userId, userId, userId);
        return Boolean.TRUE.equals(allowed);
    }

    public List<AssignedPaperReviewResponse> findAssignedPapersWithReviewState(int conferenceId, int reviewerId) {
        String sql = """
                SELECT p.paper_id,
                       p.title,
                       p.abstract                                                       AS abstract_text,
                       t.name                                                           AS track_name,
                       p.status                                                         AS paper_status,
                       COALESCE((SELECT GROUP_CONCAT(CONCAT(u.first_name, ' ', u.last_name)
                                                     ORDER BY w.author_order, u.user_id SEPARATOR ', ')
                                 FROM `Writes` w
                                          JOIN `User` u ON u.user_id = w.author_id
                                 WHERE w.paper_id = p.paper_id), '')                    AS authors,
                       COALESCE((SELECT GROUP_CONCAT(DISTINCT u.affiliation
                                                     ORDER BY u.affiliation SEPARATOR ', ')
                                 FROM `Writes` w
                                          JOIN `User` u ON u.user_id = w.author_id
                                 WHERE w.paper_id = p.paper_id
                                   AND u.affiliation IS NOT NULL), '')                  AS institutions,
                       CASE
                           WHEN r.review_id IS NOT NULL THEN 'Completed'
                           WHEN rd.paper_id IS NOT NULL THEN 'Draft Saved'
                           ELSE 'Pending Review'
                           END                                                          AS review_status,
                       r.review_id,
                       r.score                                                          AS final_score,
                       COALESCE(r.originality_score, rd.originality_score)              AS originality_score,
                       COALESCE(r.technical_quality_score, rd.technical_quality_score)  AS technical_quality_score,
                       COALESCE(r.evaluation_score, rd.evaluation_score)                AS evaluation_score,
                       COALESCE(r.clarity_score, rd.clarity_score)                      AS clarity_score,
                       COALESCE(r.confidence, rd.confidence)                            AS confidence,
                       COALESCE(r.recommendation, rd.recommendation)                    AS recommendation,
                       COALESCE(r.comments, rd.comments)                                AS comments,
                       COALESCE(r.confidential_comments, rd.confidential_comments)      AS confidential_comments,
                       (r.attachment IS NOT NULL OR rd.attachment IS NOT NULL)          AS has_attachment,
                       r.submission_date,
                       rd.saved_at                                                      AS draft_saved_at,
                       c.review_deadline,
                       (SELECT MAX(v.version_no) FROM `PaperVersion` v WHERE v.paper_id = p.paper_id) AS latest_version,
                       c.submission_deadline,
                       NOW() > c.submission_deadline                                    AS manuscript_available
                FROM `Assigned` a
                         JOIN `Paper` p ON p.paper_id = a.paper_id
                         JOIN `Track` t ON t.track_id = p.track_id
                         JOIN `Conference` c ON c.conference_id = t.conference_id
                         LEFT JOIN `Review` r ON r.paper_id = a.paper_id AND r.reviewer_id = a.reviewer_id
                         LEFT JOIN `ReviewDraft` rd ON rd.paper_id = a.paper_id AND rd.reviewer_id = a.reviewer_id
                WHERE t.conference_id = ?
                  AND a.reviewer_id = ?
                ORDER BY p.paper_id
                """;

        return jdbc.query(sql, (rs, rowNum) -> new AssignedPaperReviewResponse(
                rs.getInt("paper_id"),
                rs.getString("title"),
                rs.getString("abstract_text"),
                rs.getString("track_name"),
                rs.getString("paper_status"),
                rs.getString("authors"),
                rs.getString("institutions"),
                rs.getString("review_status"),
                rs.getObject("review_id", Integer.class),
                rs.getBigDecimal("final_score"),
                rs.getObject("originality_score", Integer.class),
                rs.getObject("technical_quality_score", Integer.class),
                rs.getObject("evaluation_score", Integer.class),
                rs.getObject("clarity_score", Integer.class),
                rs.getString("confidence"),
                rs.getString("recommendation"),
                rs.getString("comments"),
                rs.getString("confidential_comments"),
                rs.getBoolean("has_attachment"),
                rs.getObject("submission_date", LocalDateTime.class),
                rs.getObject("draft_saved_at", LocalDateTime.class),
                rs.getObject("review_deadline", LocalDateTime.class),
                List.of(),
                List.of(),
                rs.getInt("latest_version"),
                rs.getObject("submission_deadline", LocalDateTime.class),
                rs.getBoolean("manuscript_available")
        ), conferenceId, reviewerId);
    }

    /** The submission deadline of the paper's conference, when it has not passed yet. */
    public java.util.Optional<LocalDateTime> findOpenSubmissionDeadline(int paperId) {
        return jdbc.query("""
                SELECT c.submission_deadline
                FROM `Paper` p
                         JOIN `Track` t ON t.track_id = p.track_id
                         JOIN `Conference` c ON c.conference_id = t.conference_id
                WHERE p.paper_id = ?
                  AND NOW() <= c.submission_deadline
                """, (rs, n) -> rs.getObject("submission_deadline", LocalDateTime.class), paperId)
                .stream().findFirst();
    }

    public boolean isAssigned(int paperId, int reviewerId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM `Assigned` WHERE paper_id = ? AND reviewer_id = ?",
                Integer.class,
                paperId,
                reviewerId
        );
        return count != null && count > 0;
    }

    public boolean hasSubmittedReview(int paperId, int reviewerId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM `Review` WHERE paper_id = ? AND reviewer_id = ?",
                Integer.class,
                paperId,
                reviewerId
        );
        return count != null && count > 0;
    }

    public void upsertDraft(
            int paperId,
            int reviewerId,
            Integer originalityScore,
            Integer technicalQualityScore,
            Integer evaluationScore,
            Integer clarityScore,
            String confidence,
            String recommendation,
            String comments,
            String confidentialComments,
            byte[] attachment,
            boolean clearAttachment
    ) {
        String attachmentUpdate = clearAttachment
                ? "NULL"
                : "COALESCE(VALUES(attachment), attachment)";
        String sql = """
                INSERT INTO `ReviewDraft`
                (paper_id, reviewer_id, originality_score, technical_quality_score, evaluation_score,
                 clarity_score, confidence, recommendation, comments, confidential_comments, attachment, saved_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                ON DUPLICATE KEY UPDATE
                    originality_score       = VALUES(originality_score),
                    technical_quality_score = VALUES(technical_quality_score),
                    evaluation_score        = VALUES(evaluation_score),
                    clarity_score           = VALUES(clarity_score),
                    confidence              = VALUES(confidence),
                    recommendation          = VALUES(recommendation),
                    comments                = VALUES(comments),
                    confidential_comments   = VALUES(confidential_comments),
                    attachment              = """ + attachmentUpdate + """
                ,
                    saved_at                = CURRENT_TIMESTAMP
                """;

        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql);
            ps.setInt(1, paperId);
            ps.setInt(2, reviewerId);
            setNullableInt(ps, 3, originalityScore);
            setNullableInt(ps, 4, technicalQualityScore);
            setNullableInt(ps, 5, evaluationScore);
            setNullableInt(ps, 6, clarityScore);
            ps.setString(7, confidence);
            ps.setString(8, recommendation);
            ps.setString(9, comments);
            ps.setString(10, confidentialComments);
            if (attachment != null) {
                ps.setBytes(11, attachment);
            } else {
                ps.setNull(11, Types.LONGVARBINARY);
            }
            return ps;
        });
    }

    public Optional<byte[]> findDraftAttachment(int paperId, int reviewerId) {
        List<byte[]> rows = jdbc.query(
                "SELECT attachment FROM `ReviewDraft` WHERE paper_id = ? AND reviewer_id = ? AND attachment IS NOT NULL",
                (rs, rowNum) -> rs.getBytes("attachment"),
                paperId,
                reviewerId
        );
        return rows.stream().findFirst();
    }

    public int insertFinalReview(
            int paperId,
            int reviewerId,
            BigDecimal score,
            Integer originalityScore,
            Integer technicalQualityScore,
            Integer evaluationScore,
            Integer clarityScore,
            String confidence,
            String recommendation,
            String comments,
            String confidentialComments,
            byte[] attachment,
            LocalDateTime submissionDate
    ) {
        String sql = """
                INSERT INTO `Review`
                (comments, score, submission_date, paper_id, reviewer_id,
                 originality_score, technical_quality_score, evaluation_score, clarity_score,
                 confidence, recommendation, confidential_comments, attachment)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, comments);
            ps.setBigDecimal(2, score);
            ps.setObject(3, submissionDate);
            ps.setInt(4, paperId);
            ps.setInt(5, reviewerId);
            setNullableInt(ps, 6, originalityScore);
            setNullableInt(ps, 7, technicalQualityScore);
            setNullableInt(ps, 8, evaluationScore);
            setNullableInt(ps, 9, clarityScore);
            ps.setString(10, confidence);
            ps.setString(11, recommendation);
            ps.setString(12, confidentialComments);
            if (attachment != null) {
                ps.setBytes(13, attachment);
            } else {
                ps.setNull(13, Types.LONGVARBINARY);
            }
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        return key != null ? key.intValue() : 0;
    }

    public void deleteDraft(int paperId, int reviewerId) {
        jdbc.update(
                "DELETE FROM `ReviewDraft` WHERE paper_id = ? AND reviewer_id = ?",
                paperId,
                reviewerId
        );
    }

    public List<ReviewDetailResponse> findReviewsByPaperId(int paperId) {
        String sql = """
                SELECT r.review_id,
                       r.paper_id,
                       r.reviewer_id,
                       CONCAT(u.first_name, ' ', u.last_name) AS reviewer_name,
                       COALESCE(u.affiliation, '')            AS reviewer_affiliation,
                       r.score,
                       r.originality_score,
                       r.technical_quality_score,
                       r.evaluation_score,
                       r.clarity_score,
                       r.confidence,
                       r.recommendation,
                       r.comments,
                       r.confidential_comments,
                       (r.attachment IS NOT NULL)             AS has_attachment,
                       r.submission_date
                FROM `Review` r
                         JOIN `User` u ON u.user_id = r.reviewer_id
                WHERE r.paper_id = ?
                ORDER BY r.submission_date ASC, r.review_id ASC
                """;

        return jdbc.query(sql, (rs, rowNum) -> new ReviewDetailResponse(
                rs.getInt("review_id"),
                rs.getInt("paper_id"),
                rs.getInt("reviewer_id"),
                rs.getString("reviewer_name"),
                rs.getString("reviewer_affiliation"),
                rs.getBigDecimal("score"),
                rs.getObject("originality_score", Integer.class),
                rs.getObject("technical_quality_score", Integer.class),
                rs.getObject("evaluation_score", Integer.class),
                rs.getObject("clarity_score", Integer.class),
                rs.getString("confidence"),
                rs.getString("recommendation"),
                rs.getString("comments"),
                rs.getString("confidential_comments"),
                rs.getBoolean("has_attachment"),
                rs.getObject("submission_date", LocalDateTime.class),
                List.of()
        ), paperId);
    }

    public Optional<ReviewDetailResponse> findReviewById(int reviewId) {
        String sql = """
                SELECT r.review_id,
                       r.paper_id,
                       r.reviewer_id,
                       CONCAT(u.first_name, ' ', u.last_name) AS reviewer_name,
                       COALESCE(u.affiliation, '')            AS reviewer_affiliation,
                       r.score,
                       r.originality_score,
                       r.technical_quality_score,
                       r.evaluation_score,
                       r.clarity_score,
                       r.confidence,
                       r.recommendation,
                       r.comments,
                       r.confidential_comments,
                       (r.attachment IS NOT NULL)             AS has_attachment,
                       r.submission_date
                FROM `Review` r
                         JOIN `User` u ON u.user_id = r.reviewer_id
                WHERE r.review_id = ?
                """;

        List<ReviewDetailResponse> rows = jdbc.query(sql, (rs, rowNum) -> new ReviewDetailResponse(
                rs.getInt("review_id"),
                rs.getInt("paper_id"),
                rs.getInt("reviewer_id"),
                rs.getString("reviewer_name"),
                rs.getString("reviewer_affiliation"),
                rs.getBigDecimal("score"),
                rs.getObject("originality_score", Integer.class),
                rs.getObject("technical_quality_score", Integer.class),
                rs.getObject("evaluation_score", Integer.class),
                rs.getObject("clarity_score", Integer.class),
                rs.getString("confidence"),
                rs.getString("recommendation"),
                rs.getString("comments"),
                rs.getString("confidential_comments"),
                rs.getBoolean("has_attachment"),
                rs.getObject("submission_date", LocalDateTime.class),
                List.of()
        ), reviewId);

        return rows.stream().findFirst();
    }

    public Optional<byte[]> findReviewAttachment(int reviewId) {
        List<byte[]> rows = jdbc.query(
                "SELECT attachment FROM `Review` WHERE review_id = ? AND attachment IS NOT NULL",
                (rs, rowNum) -> rs.getBytes("attachment"),
                reviewId
        );
        return rows.stream().findFirst();
    }

    private void setNullableInt(PreparedStatement ps, int index, Integer value) throws java.sql.SQLException {
        if (value != null) {
            ps.setInt(index, value);
        } else {
            ps.setNull(index, Types.INTEGER);
        }
    }
}
