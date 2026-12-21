package com.convene.review;

import com.convene.review.ReviewDtos.ConferenceCriterionResponse;
import com.convene.review.ReviewDtos.CriterionScoreResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;

/**
 * Single Responsibility: SQL persistence for conference review criteria and per-criterion scores
 * (Review_Criterion, Review_Criterion_Score, ReviewDraft_Criterion_Score).
 */
@Repository
public class ReviewCriterionRepository {

    private final JdbcTemplate jdbc;

    public ReviewCriterionRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<ConferenceCriterionResponse> findCriteriaByConferenceId(int conferenceId) {
        String sql = """
                SELECT criterion_id, name, min_score, max_score
                FROM `Review_Criterion`
                WHERE conference_id = ?
                ORDER BY criterion_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> new ConferenceCriterionResponse(
                rs.getInt("criterion_id"),
                rs.getString("name"),
                rs.getInt("min_score"),
                rs.getInt("max_score")
        ), conferenceId);
    }

    public List<ConferenceCriterionResponse> findCriteriaByPaperId(int paperId) {
        String sql = """
                SELECT rc.criterion_id, rc.name, rc.min_score, rc.max_score
                FROM `Paper` p
                         JOIN `Track` t ON t.track_id = p.track_id
                         JOIN `Review_Criterion` rc ON rc.conference_id = t.conference_id
                WHERE p.paper_id = ?
                ORDER BY rc.criterion_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> new ConferenceCriterionResponse(
                rs.getInt("criterion_id"),
                rs.getString("name"),
                rs.getInt("min_score"),
                rs.getInt("max_score")
        ), paperId);
    }

    public List<CriterionScoreResponse> findReviewCriterionScores(int reviewId) {
        String sql = """
                SELECT rc.criterion_id, rc.name, rc.min_score, rc.max_score, rcs.score
                FROM `Review_Criterion_Score` rcs
                         JOIN `Review_Criterion` rc ON rc.criterion_id = rcs.criterion_id
                WHERE rcs.review_id = ?
                ORDER BY rc.criterion_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> new CriterionScoreResponse(
                rs.getInt("criterion_id"),
                rs.getString("name"),
                rs.getInt("min_score"),
                rs.getInt("max_score"),
                rs.getInt("score")
        ), reviewId);
    }

    public List<CriterionScoreResponse> findDraftCriterionScores(int paperId, int reviewerId) {
        String sql = """
                SELECT rc.criterion_id, rc.name, rc.min_score, rc.max_score, dcs.score
                FROM `ReviewDraft_Criterion_Score` dcs
                         JOIN `Review_Criterion` rc ON rc.criterion_id = dcs.criterion_id
                WHERE dcs.paper_id = ?
                  AND dcs.reviewer_id = ?
                ORDER BY rc.criterion_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> new CriterionScoreResponse(
                rs.getInt("criterion_id"),
                rs.getString("name"),
                rs.getInt("min_score"),
                rs.getInt("max_score"),
                rs.getInt("score")
        ), paperId, reviewerId);
    }

    public void replaceDraftCriterionScores(int paperId, int reviewerId, Map<Integer, Integer> scoresByCriterionId) {
        jdbc.update(
                "DELETE FROM `ReviewDraft_Criterion_Score` WHERE paper_id = ? AND reviewer_id = ?",
                paperId,
                reviewerId
        );
        String sql = """
                INSERT INTO `ReviewDraft_Criterion_Score` (paper_id, reviewer_id, criterion_id, score)
                VALUES (?, ?, ?, ?)
                """;
        for (Map.Entry<Integer, Integer> entry : scoresByCriterionId.entrySet()) {
            jdbc.update(sql, paperId, reviewerId, entry.getKey(), entry.getValue());
        }
    }

    public void insertReviewCriterionScores(int reviewId, Map<Integer, Integer> scoresByCriterionId) {
        String sql = """
                INSERT INTO `Review_Criterion_Score` (review_id, criterion_id, score)
                VALUES (?, ?, ?)
                """;
        for (Map.Entry<Integer, Integer> entry : scoresByCriterionId.entrySet()) {
            jdbc.update(sql, reviewId, entry.getKey(), entry.getValue());
        }
    }
}
