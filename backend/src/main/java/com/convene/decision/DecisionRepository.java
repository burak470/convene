package com.convene.decision;

import com.convene.decision.DecisionDtos.PendingReviewerResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public class DecisionRepository {

    private final JdbcTemplate jdbc;

    public DecisionRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record PaperSummaryRow(
            int paperId,
            String title,
            String status,
            int trackId,
            String trackName,
            int conferenceId,
            Integer sessionId,
            String authors,
            boolean isChairAuthor,
            int completedReviewCount,
            int assignedReviewerCount,
            BigDecimal avgScore,
            BigDecimal scoreDisagreement,
            int decisionChairId,
            LocalDate decisionDate
    ) {
    }

    public List<PaperSummaryRow> findConferencePaperSummaries(int conferenceId, Integer chairId) {
        String sql = """
                SELECT pss.paper_id,
                       pss.title,
                       pss.status,
                       pss.track_id,
                       t.name                                                        AS track_name,
                       pss.conference_id,
                       p.session_id,
                       COALESCE((SELECT GROUP_CONCAT(CONCAT(u.first_name, ' ', u.last_name)
                                                     ORDER BY w.author_order, u.user_id SEPARATOR ', ')
                                 FROM `Writes` w
                                          JOIN `User` u ON u.user_id = w.author_id
                                 WHERE w.paper_id = pss.paper_id), '')               AS authors,
                       EXISTS (SELECT 1
                               FROM `Writes` w
                               WHERE w.paper_id = pss.paper_id
                                 AND w.author_id = COALESCE(?, p.decision_chair_id)) AS is_chair_author,
                       pss.completed_review_count,
                       COALESCE(pss.assigned_reviewer_count, 0)                      AS assigned_reviewer_count,
                       pss.avg_score,
                       pss.score_disagreement,
                       p.decision_chair_id,
                       p.decision_date
                FROM `PaperScoreSummary` pss
                         JOIN `Paper` p ON p.paper_id = pss.paper_id
                         JOIN `Track` t ON t.track_id = pss.track_id
                WHERE pss.conference_id = ?
                ORDER BY pss.avg_score DESC, pss.paper_id ASC
                """;

        return jdbc.query(sql, (rs, rowNum) -> mapRow(rs), chairId, conferenceId);
    }

    public Optional<PaperSummaryRow> findPaperSummaryById(int paperId, Integer chairId) {
        String sql = """
                SELECT pss.paper_id,
                       pss.title,
                       pss.status,
                       pss.track_id,
                       t.name                                                        AS track_name,
                       pss.conference_id,
                       p.session_id,
                       COALESCE((SELECT GROUP_CONCAT(CONCAT(u.first_name, ' ', u.last_name)
                                                     ORDER BY w.author_order, u.user_id SEPARATOR ', ')
                                 FROM `Writes` w
                                          JOIN `User` u ON u.user_id = w.author_id
                                 WHERE w.paper_id = pss.paper_id), '')               AS authors,
                       EXISTS (SELECT 1
                               FROM `Writes` w
                               WHERE w.paper_id = pss.paper_id
                                 AND w.author_id = COALESCE(?, p.decision_chair_id)) AS is_chair_author,
                       pss.completed_review_count,
                       COALESCE(pss.assigned_reviewer_count, 0)                      AS assigned_reviewer_count,
                       pss.avg_score,
                       pss.score_disagreement,
                       p.decision_chair_id,
                       p.decision_date
                FROM `PaperScoreSummary` pss
                         JOIN `Paper` p ON p.paper_id = pss.paper_id
                         JOIN `Track` t ON t.track_id = pss.track_id
                WHERE pss.paper_id = ?
                """;

        List<PaperSummaryRow> rows = jdbc.query(sql, (rs, rowNum) -> mapRow(rs), chairId, paperId);
        return rows.stream().findFirst();
    }

    /** Assigned reviewers of the paper who have not submitted a review yet. */
    public List<PendingReviewerResponse> findPendingReviewers(int paperId) {
        return jdbc.query("""
                SELECT a.reviewer_id,
                       CONCAT(u.first_name, ' ', u.last_name) AS name,
                       u.affiliation,
                       u.email
                FROM `Assigned` a
                         JOIN `User` u ON u.user_id = a.reviewer_id
                WHERE a.paper_id = ?
                  AND NOT EXISTS (SELECT 1
                                  FROM `Review` rv
                                  WHERE rv.paper_id = a.paper_id
                                    AND rv.reviewer_id = a.reviewer_id)
                ORDER BY u.last_name, u.first_name
                """, (rs, n) -> new PendingReviewerResponse(rs.getInt("reviewer_id"), rs.getString("name"),
                rs.getString("affiliation"), rs.getString("email")), paperId);
    }

    public boolean isChairOfConference(int chairId, int conferenceId) {
        Boolean owns = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM `Conference` WHERE conference_id = ? AND chair_id = ?)",
                Boolean.class, conferenceId, chairId);
        return Boolean.TRUE.equals(owns);
    }

    public int updatePaperDecision(int paperId, String status, int chairId, LocalDate decisionDate) {
        if (!"Accepted".equals(status)) {
            jdbc.update("DELETE FROM `Award` WHERE paper_id = ?", paperId);
        }
        String sql = """
                UPDATE `Paper`
                SET status              = ?,
                    decision_chair_id   = ?,
                    decision_date       = ?,
                    session_id          = CASE WHEN ? = 'Accepted' THEN session_id ELSE NULL END,
                    -- the chair acts for themself, so check_paper_decision applies the chair's rules
                    decided_by_admin_id = NULL
                WHERE paper_id = ?
                """;
        return jdbc.update(
                sql,
                status,
                chairId,
                decisionDate != null ? Date.valueOf(decisionDate) : null,
                status,
                paperId
        );
    }

    private PaperSummaryRow mapRow(java.sql.ResultSet rs) throws java.sql.SQLException {
        Date decDate = rs.getDate("decision_date");
        return new PaperSummaryRow(
                rs.getInt("paper_id"),
                rs.getString("title"),
                rs.getString("status"),
                rs.getInt("track_id"),
                rs.getString("track_name"),
                rs.getInt("conference_id"),
                rs.getObject("session_id", Integer.class),
                rs.getString("authors"),
                rs.getBoolean("is_chair_author"),
                rs.getInt("completed_review_count"),
                rs.getInt("assigned_reviewer_count"),
                rs.getBigDecimal("avg_score"),
                rs.getBigDecimal("score_disagreement"),
                rs.getInt("decision_chair_id"),
                decDate != null ? decDate.toLocalDate() : null
        );
    }
}
