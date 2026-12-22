package com.convene.assignment;

import com.convene.assignment.dto.AssignmentPaperDto;
import com.convene.assignment.dto.ChairPaperDto;
import com.convene.assignment.dto.AssignmentStatsDto;
import com.convene.assignment.dto.BiddingPaperDto;
import com.convene.assignment.dto.BiddingSummaryDto;
import com.convene.assignment.dto.CommitteeInvitationDto;
import com.convene.assignment.dto.CommitteeMemberDto;
import com.convene.assignment.dto.ConferenceRefDto;
import com.convene.assignment.dto.ReviewerCandidateDto;
import com.convene.assignment.dto.ReviewerSuggestionDto;
import com.convene.assignment.dto.ReviewerWorkloadDto;
import com.convene.assignment.dto.TrackDto;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Data access for the program committee, bidding, conflict-of-interest and reviewer assignment module.
 * Tables: ReviewerExpertise, Serves_On, Bids, DeclaresConflict, Assigned.
 * Views: ReviewerConflicts, ReviewerWorkload, ReviewerSuggestions.
 * Triggers fired from here: check_bid_eligibility (Bids), check_assignment (Assigned).
 */
@Repository
public class AssignmentRepository {

    /*
     * Workload limits come from Conference.max_papers_per_reviewer and are counted per conference,
     * the same way trigger check_assignment and view ReviewerSuggestions count them.
     */

    /**
     * Joined as "cl": per reviewer and conference, the assigned papers and those with a submitted review.
     * Join on cl.reviewer_id and cl.conference_id with a LEFT JOIN and wrap the counts in COALESCE.
     */
    private static final String CONFERENCE_LOAD = """
            (SELECT a.reviewer_id, t.conference_id,
                    COUNT(*) AS assigned_count,
                    SUM(EXISTS (SELECT 1 FROM `Review` rv
                                WHERE rv.paper_id = a.paper_id
                                  AND rv.reviewer_id = a.reviewer_id)) AS completed_count
             FROM `Assigned` a
             JOIN `Paper` p ON p.paper_id = a.paper_id
             JOIN `Track` t ON t.track_id = p.track_id
             GROUP BY a.reviewer_id, t.conference_id) cl""";

    /** A paper counts as fully assigned with this many reviewers (design report 4.1.9). */
    public static final int REQUIRED_REVIEWERS = 3;

    private final NamedParameterJdbcTemplate jdbc;

    public AssignmentRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ---------------------------------------------------------------------
    // Conferences of the logged-in user
    // ---------------------------------------------------------------------

    private static final RowMapper<ConferenceRefDto> CONFERENCE_MAPPER = (rs, rowNum) -> new ConferenceRefDto(
            rs.getInt("conference_id"),
            rs.getString("name"),
            rs.getString("location_city"),
            rs.getString("location_country"),
            rs.getString("start_date"),
            rs.getString("end_date"),
            rs.getString("submission_deadline"),
            rs.getString("review_deadline")
    );

    public List<ConferenceRefDto> findCommitteeConferences(int reviewerId) {
        String sql = """
                SELECT c.conference_id, c.name, c.location_city, c.location_country,
                       c.start_date, c.end_date, c.submission_deadline, c.review_deadline
                FROM `Serves_On` so
                JOIN `Conference` c ON c.conference_id = so.conference_id
                WHERE so.reviewer_id = :reviewerId
                ORDER BY c.start_date, c.name
                """;
        return jdbc.query(sql, Map.of("reviewerId", reviewerId), CONFERENCE_MAPPER);
    }

    public List<ConferenceRefDto> findChairConferences(int chairId) {
        String sql = """
                SELECT c.conference_id, c.name, c.location_city, c.location_country,
                       c.start_date, c.end_date, c.submission_deadline, c.review_deadline
                FROM `Conference` c
                WHERE c.chair_id = :chairId
                ORDER BY c.start_date, c.name
                """;
        return jdbc.query(sql, Map.of("chairId", chairId), CONFERENCE_MAPPER);
    }

    public boolean servesOn(int reviewerId, int conferenceId) {
        String sql = """
                SELECT EXISTS (SELECT 1 FROM `Serves_On`
                               WHERE reviewer_id = :reviewerId AND conference_id = :conferenceId)
                """;
        return isTrue(jdbc.queryForObject(sql,
                Map.of("reviewerId", reviewerId, "conferenceId", conferenceId), Integer.class));
    }

    public boolean isChairOfConference(int chairId, int conferenceId) {
        String sql = """
                SELECT EXISTS (SELECT 1 FROM `Conference`
                               WHERE conference_id = :conferenceId AND chair_id = :chairId)
                """;
        return isTrue(jdbc.queryForObject(sql,
                Map.of("chairId", chairId, "conferenceId", conferenceId), Integer.class));
    }

    public Optional<Integer> findConferenceOfPaper(int paperId) {
        String sql = """
                SELECT t.conference_id
                FROM `Paper` p
                JOIN `Track` t ON t.track_id = p.track_id
                WHERE p.paper_id = :paperId
                """;
        return jdbc.queryForList(sql, Map.of("paperId", paperId), Integer.class).stream().findFirst();
    }

    public Optional<String> findConferenceName(int conferenceId) {
        return jdbc.queryForList("SELECT name FROM `Conference` WHERE conference_id = :id",
                Map.of("id", conferenceId), String.class).stream().findFirst();
    }

    // ---------------------------------------------------------------------
    // ReviewerExpertise
    // ---------------------------------------------------------------------

    public boolean isReviewer(int userId) {
        return isTrue(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM `Reviewer` WHERE user_id = :userId)",
                Map.of("userId", userId), Integer.class));
    }

    public List<String> findExpertise(int reviewerId) {
        return jdbc.queryForList(
                "SELECT expertise FROM `ReviewerExpertise` WHERE reviewer_id = :reviewerId ORDER BY expertise",
                Map.of("reviewerId", reviewerId), String.class);
    }

    public int insertExpertise(int reviewerId, String expertise) {
        return jdbc.update("""
                        INSERT IGNORE INTO `ReviewerExpertise` (reviewer_id, expertise)
                        VALUES (:reviewerId, :expertise)
                        """,
                Map.of("reviewerId", reviewerId, "expertise", expertise));
    }

    public int deleteExpertise(int reviewerId, String expertise) {
        return jdbc.update("""
                        DELETE FROM `ReviewerExpertise`
                        WHERE reviewer_id = :reviewerId AND expertise = :expertise
                        """,
                Map.of("reviewerId", reviewerId, "expertise", expertise));
    }

    // ---------------------------------------------------------------------
    // ReviewerWorkload view
    // ---------------------------------------------------------------------

    public Optional<ReviewerWorkloadDto> findWorkload(int reviewerId) {
        // Design report 4.1.4.2, statement 1. Counts cover every conference, so the cap is the sum
        // of the per-conference limits of the committees the reviewer serves on.
        String sql = """
                SELECT wl.reviewer_id, wl.first_name, wl.last_name,
                       wl.assigned_count, wl.completed_count, wl.pending_count,
                       (SELECT COALESCE(SUM(c.max_papers_per_reviewer), 0)
                        FROM `Serves_On` so
                        JOIN `Conference` c ON c.conference_id = so.conference_id
                        WHERE so.reviewer_id = wl.reviewer_id) AS workload_cap
                FROM ReviewerWorkload wl
                WHERE wl.reviewer_id = :reviewerId
                """;
        return jdbc.query(sql, Map.of("reviewerId", reviewerId), (rs, rowNum) -> new ReviewerWorkloadDto(
                rs.getInt("reviewer_id"),
                rs.getString("first_name"),
                rs.getString("last_name"),
                rs.getInt("assigned_count"),
                rs.getInt("completed_count"),
                rs.getInt("pending_count"),
                rs.getInt("workload_cap")
        )).stream().findFirst();
    }

    // ---------------------------------------------------------------------
    // Bidding & COI (design report 4.1.8)
    // ---------------------------------------------------------------------

    public Optional<BiddingSummaryDto> findBiddingSummary(int reviewerId, int conferenceId) {
        // Statement 1: header with conference, workload cap and bidding counters
        String sql = """
                SELECT c.name AS conference_name, c.max_papers_per_reviewer AS workload_cap,
                       COALESCE(cl.assigned_count, 0) AS assigned_count,
                       COUNT(CASE WHEN b.preference = 2 THEN 1 END) AS eager_count,
                       COUNT(CASE WHEN b.preference = 1 THEN 1 END) AS willing_count,
                       COUNT(CASE WHEN b.preference = 0 THEN 1 END) AS not_willing_count,
                       (SELECT COUNT(*)
                        FROM `DeclaresConflict` dc
                        JOIN `Paper` p2 ON p2.paper_id = dc.paper_id
                        JOIN `Track` t2 ON t2.track_id = p2.track_id
                        WHERE dc.reviewer_id = so.reviewer_id
                          AND t2.conference_id = so.conference_id) AS conflict_count
                FROM `Serves_On` so
                JOIN `Conference` c ON c.conference_id = so.conference_id
                LEFT JOIN %s ON cl.reviewer_id = so.reviewer_id AND cl.conference_id = so.conference_id
                LEFT JOIN (`Bids` b
                    JOIN `Paper` p ON p.paper_id = b.paper_id
                    JOIN `Track` t ON t.track_id = p.track_id)
                    ON b.reviewer_id = so.reviewer_id AND t.conference_id = so.conference_id
                WHERE so.reviewer_id = :reviewerId
                  AND so.conference_id = :conferenceId
                GROUP BY so.reviewer_id, so.conference_id, c.name, c.max_papers_per_reviewer, cl.assigned_count
                """.formatted(CONFERENCE_LOAD);
        return jdbc.query(sql, Map.of("reviewerId", reviewerId, "conferenceId", conferenceId),
                (rs, rowNum) -> new BiddingSummaryDto(
                        conferenceId,
                        rs.getString("conference_name"),
                        rs.getInt("assigned_count"),
                        rs.getInt("workload_cap"),
                        rs.getInt("eager_count"),
                        rs.getInt("willing_count"),
                        rs.getInt("not_willing_count"),
                        rs.getInt("conflict_count")
                )).stream().findFirst();
    }

    public List<BiddingPaperDto> findBiddingQueue(int reviewerId, int conferenceId) {
        // Statement 2: the bidding queue; the reviewer's own papers are left out.
        // Automatic (co-author) conflicts are read from the ReviewerConflicts view.
        String sql = """
                SELECT p.paper_id, p.title, t.track_id, t.name AS track_name, p.abstract,
                       (SELECT GROUP_CONCAT(CONCAT(u.first_name, ' ', u.last_name)
                                            ORDER BY w.author_order SEPARATOR ', ')
                        FROM `Writes` w JOIN `User` u ON u.user_id = w.author_id
                        WHERE w.paper_id = p.paper_id) AS authors,
                       (SELECT GROUP_CONCAT(DISTINCT COALESCE(u.affiliation, '-')
                                            ORDER BY u.affiliation SEPARATOR ', ')
                        FROM `Writes` w JOIN `User` u ON u.user_id = w.author_id
                        WHERE w.paper_id = p.paper_id) AS affiliations,
                       CASE WHEN dc.paper_id IS NOT NULL THEN 'CONFLICT'
                            WHEN b.preference = 2 THEN 'EAGER'
                            WHEN b.preference = 1 THEN 'WILLING'
                            WHEN b.preference = 0 THEN 'NOT_WILLING'
                       END AS current_choice,
                       dc.reason AS conflict_reason,
                       (SELECT rc.conflict_type FROM ReviewerConflicts rc
                        WHERE rc.reviewer_id = :reviewerId AND rc.paper_id = p.paper_id
                          AND rc.conflict_type <> 'DECLARED'
                        ORDER BY rc.conflict_type LIMIT 1) AS auto_conflict_type,
                       (SELECT rc.reason FROM ReviewerConflicts rc
                        WHERE rc.reviewer_id = :reviewerId AND rc.paper_id = p.paper_id
                          AND rc.conflict_type <> 'DECLARED'
                        ORDER BY rc.conflict_type LIMIT 1) AS auto_conflict_reason,
                       EXISTS (SELECT 1 FROM `ReviewerExpertise` re
                               WHERE re.reviewer_id = :reviewerId
                                 AND (re.expertise = t.name
                                      OR EXISTS (SELECT 1 FROM `PaperKeyword` pk
                                                 WHERE pk.paper_id = p.paper_id
                                                   AND pk.keyword = re.expertise))) AS matches_expertise
                FROM `Paper` p
                JOIN `Track` t ON t.track_id = p.track_id
                JOIN `Serves_On` so ON so.conference_id = t.conference_id
                    AND so.reviewer_id = :reviewerId
                LEFT JOIN `Bids` b ON b.paper_id = p.paper_id AND b.reviewer_id = :reviewerId
                LEFT JOIN `DeclaresConflict` dc ON dc.paper_id = p.paper_id AND dc.reviewer_id = :reviewerId
                WHERE t.conference_id = :conferenceId
                  AND p.status IN ('Submitted', 'Under Review')
                  AND NOT EXISTS (SELECT 1 FROM `Writes` w
                                  WHERE w.paper_id = p.paper_id AND w.author_id = :reviewerId)
                ORDER BY p.paper_id
                """;
        return jdbc.query(sql, Map.of("reviewerId", reviewerId, "conferenceId", conferenceId),
                (rs, rowNum) -> new BiddingPaperDto(
                        rs.getInt("paper_id"),
                        rs.getString("title"),
                        rs.getInt("track_id"),
                        rs.getString("track_name"),
                        rs.getString("abstract"),
                        rs.getString("authors"),
                        rs.getString("affiliations"),
                        rs.getString("current_choice"),
                        rs.getString("conflict_reason"),
                        rs.getString("auto_conflict_type"),
                        rs.getString("auto_conflict_reason"),
                        rs.getBoolean("matches_expertise")
                ));
    }

    /** Statement 4: removes an earlier conflict declaration of the paper. */
    public int deleteConflict(int reviewerId, int paperId) {
        return jdbc.update("""
                        DELETE FROM `DeclaresConflict`
                        WHERE reviewer_id = :reviewerId AND paper_id = :paperId
                        """,
                Map.of("reviewerId", reviewerId, "paperId", paperId));
    }

    /** Statement 5: stores or changes the bid; trigger check_bid_eligibility rejects own / foreign-conference papers. */
    public void upsertBid(int reviewerId, int paperId, int preference) {
        jdbc.update("""
                        INSERT INTO `Bids` (reviewer_id, paper_id, preference)
                        VALUES (:reviewerId, :paperId, :preference)
                        ON DUPLICATE KEY UPDATE preference = VALUES(preference)
                        """,
                Map.of("reviewerId", reviewerId, "paperId", paperId, "preference", preference));
    }

    /** Statement 6: removes the bid of a paper marked Conflict of Interest. */
    public int deleteBid(int reviewerId, int paperId) {
        return jdbc.update("""
                        DELETE FROM `Bids`
                        WHERE reviewer_id = :reviewerId AND paper_id = :paperId
                        """,
                Map.of("reviewerId", reviewerId, "paperId", paperId));
    }

    /** Statement 7: declares the conflict; only papers of conferences the reviewer serves on are accepted. */
    public int upsertConflict(int reviewerId, int paperId, String reason) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("reviewerId", reviewerId)
                .addValue("paperId", paperId)
                .addValue("reason", reason);
        return jdbc.update("""
                        INSERT INTO `DeclaresConflict` (reviewer_id, paper_id, reason)
                        SELECT so.reviewer_id, p.paper_id, :reason
                        FROM `Paper` p
                        JOIN `Track` t ON t.track_id = p.track_id
                        JOIN `Serves_On` so ON so.conference_id = t.conference_id
                        WHERE p.paper_id = :paperId
                          AND so.reviewer_id = :reviewerId
                        ON DUPLICATE KEY UPDATE reason = VALUES(reason)
                        """,
                params);
    }

    public boolean isAuthorOf(int userId, int paperId) {
        return isTrue(jdbc.queryForObject("""
                        SELECT EXISTS (SELECT 1 FROM `Writes`
                                       WHERE author_id = :userId AND paper_id = :paperId)
                        """,
                Map.of("userId", userId, "paperId", paperId), Integer.class));
    }

    // ---------------------------------------------------------------------
    // Paper assignment by the chair (design report 4.1.9)
    // ---------------------------------------------------------------------

    public AssignmentStatsDto findAssignmentStats(int chairId, int conferenceId) {
        // Statement 1: a paper counts as fully assigned with three reviewers
        String sql = """
                SELECT COUNT(CASE WHEN NOT x.chair_authored THEN 1 END) AS total_submissions,
                       COUNT(CASE WHEN NOT x.chair_authored AND x.reviewer_count >= :required THEN 1 END) AS fully_assigned,
                       COUNT(CASE WHEN NOT x.chair_authored AND x.reviewer_count < :required THEN 1 END) AS pending_reviewers,
                       COUNT(CASE WHEN x.chair_authored THEN 1 END) AS admin_handled
                FROM (SELECT p.paper_id, COUNT(a.reviewer_id) AS reviewer_count,
                             EXISTS (SELECT 1 FROM ChairAuthoredPapers cap
                                     WHERE cap.paper_id = p.paper_id) AS chair_authored
                      FROM `Paper` p
                      JOIN `Track` t ON t.track_id = p.track_id
                      JOIN `Conference` c ON c.conference_id = t.conference_id
                      LEFT JOIN `Assigned` a ON a.paper_id = p.paper_id
                      WHERE t.conference_id = :conferenceId
                        AND c.chair_id = :chairId
                        AND p.status IN ('Submitted', 'Under Review')
                      GROUP BY p.paper_id) x
                """;
        return jdbc.queryForObject(sql,
                Map.of("chairId", chairId, "conferenceId", conferenceId, "required", REQUIRED_REVIEWERS),
                (rs, rowNum) -> new AssignmentStatsDto(
                        rs.getInt("total_submissions"),
                        rs.getInt("fully_assigned"),
                        rs.getInt("pending_reviewers"),
                        REQUIRED_REVIEWERS,
                        rs.getInt("admin_handled")
                ));
    }

    public List<TrackDto> findTracks(int conferenceId) {
        // Statement 2: track filter pills
        return jdbc.query("""
                        SELECT track_id, name
                        FROM `Track`
                        WHERE conference_id = :conferenceId
                        ORDER BY name
                        """,
                Map.of("conferenceId", conferenceId),
                (rs, rowNum) -> new TrackDto(rs.getInt("track_id"), rs.getString("name")));
    }

    public List<AssignmentPaperDto> findAssignmentPapers(int chairId, int conferenceId, Integer trackId) {
        // Statement 3: paper cards; a NULL track shows all tracks
        String sql = """
                SELECT p.paper_id, p.title, t.track_id, t.name AS track_name,
                       (SELECT GROUP_CONCAT(CONCAT(u.first_name, ' ', u.last_name)
                                            ORDER BY w.author_order SEPARATOR ', ')
                        FROM `Writes` w JOIN `User` u ON u.user_id = w.author_id
                        WHERE w.paper_id = p.paper_id) AS authors,
                       (SELECT GROUP_CONCAT(CONCAT(COALESCE(CONCAT(u.title, ' '), ''), u.first_name, ' ', u.last_name)
                                            ORDER BY u.last_name SEPARATOR '|')
                        FROM `Assigned` a2 JOIN `User` u ON u.user_id = a2.reviewer_id
                        WHERE a2.paper_id = p.paper_id) AS assigned_names,
                       COUNT(a.reviewer_id) AS assigned_reviewers
                FROM `Paper` p
                JOIN `Track` t ON t.track_id = p.track_id
                JOIN `Conference` c ON c.conference_id = t.conference_id
                LEFT JOIN `Assigned` a ON a.paper_id = p.paper_id
                WHERE t.conference_id = :conferenceId
                  AND c.chair_id = :chairId
                  AND p.status IN ('Submitted', 'Under Review')
                  AND (:trackId IS NULL OR t.track_id = :trackId)
                  AND NOT EXISTS (SELECT 1 FROM ChairAuthoredPapers cap WHERE cap.paper_id = p.paper_id)
                GROUP BY p.paper_id, p.title, t.track_id, t.name
                ORDER BY p.paper_id
                """;
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("chairId", chairId)
                .addValue("conferenceId", conferenceId)
                .addValue("trackId", trackId);
        return jdbc.query(sql, params, (rs, rowNum) -> new AssignmentPaperDto(
                rs.getInt("paper_id"),
                rs.getString("title"),
                rs.getInt("track_id"),
                rs.getString("track_name"),
                rs.getString("authors"),
                rs.getInt("assigned_reviewers"),
                REQUIRED_REVIEWERS,
                splitList(rs.getString("assigned_names"), "\\|")
        ));
    }

    public boolean isChairOfPaper(int chairId, int paperId) {
        return isTrue(jdbc.queryForObject("""
                        SELECT EXISTS (SELECT 1
                                       FROM `Paper` p
                                       JOIN `Track` t ON t.track_id = p.track_id
                                       JOIN `Conference` c ON c.conference_id = t.conference_id
                                       WHERE p.paper_id = :paperId AND c.chair_id = :chairId)
                        """,
                Map.of("chairId", chairId, "paperId", paperId), Integer.class));
    }

    /** True when the chair of the paper's conference is one of its authors (view ChairAuthoredPapers). */
    public boolean isChairAuthored(int paperId) {
        return isTrue(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM ChairAuthoredPapers WHERE paper_id = :paperId)",
                Map.of("paperId", paperId), Integer.class));
    }

    public Optional<Integer> findChairOfPaper(int paperId) {
        return jdbc.queryForList("""
                        SELECT c.chair_id
                        FROM `Paper` p
                        JOIN `Track` t ON t.track_id = p.track_id
                        JOIN `Conference` c ON c.conference_id = t.conference_id
                        WHERE p.paper_id = :paperId
                        """,
                Map.of("paperId", paperId), Integer.class).stream().findFirst();
    }

    /**
     * Statements 4 and 5 combined: every program committee member of the paper's conference with
     * bid, workload (ReviewerWorkload), conflict (ReviewerConflicts) and suggestion (ReviewerSuggestions).
     */
    public List<ReviewerCandidateDto> findCandidates(int chairId, int paperId) {
        String sql = """
                SELECT so.reviewer_id, u.title, u.first_name, u.last_name, u.affiliation,
                       (SELECT GROUP_CONCAT(re.expertise ORDER BY re.expertise SEPARATOR ', ')
                        FROM `ReviewerExpertise` re
                        WHERE re.reviewer_id = so.reviewer_id) AS expertise,
                       b.preference,
                       COALESCE(cl.assigned_count, 0) AS assigned_count,
                       c.max_papers_per_reviewer AS workload_cap,
                       (a.reviewer_id IS NOT NULL) AS is_assigned,
                       EXISTS (SELECT 1 FROM `Review` rv
                               WHERE rv.paper_id = p.paper_id
                                 AND rv.reviewer_id = so.reviewer_id) AS review_submitted,
                       (SELECT rc.conflict_type FROM ReviewerConflicts rc
                        WHERE rc.reviewer_id = so.reviewer_id AND rc.paper_id = p.paper_id
                        ORDER BY FIELD(rc.conflict_type, 'OWN_PAPER', 'DECLARED', 'COAUTHOR') LIMIT 1) AS conflict_type,
                       (SELECT rc.reason FROM ReviewerConflicts rc
                        WHERE rc.reviewer_id = so.reviewer_id AND rc.paper_id = p.paper_id
                        ORDER BY FIELD(rc.conflict_type, 'OWN_PAPER', 'DECLARED', 'COAUTHOR') LIMIT 1) AS conflict_reason,
                       rs.priority AS suggestion_priority
                FROM `Paper` p
                JOIN `Track` t ON t.track_id = p.track_id
                JOIN `Conference` c ON c.conference_id = t.conference_id
                JOIN `Serves_On` so ON so.conference_id = t.conference_id
                JOIN `User` u ON u.user_id = so.reviewer_id
                LEFT JOIN %s ON cl.reviewer_id = so.reviewer_id AND cl.conference_id = so.conference_id
                LEFT JOIN `Bids` b ON b.paper_id = p.paper_id AND b.reviewer_id = so.reviewer_id
                LEFT JOIN `Assigned` a ON a.paper_id = p.paper_id AND a.reviewer_id = so.reviewer_id
                LEFT JOIN ReviewerSuggestions rs ON rs.paper_id = p.paper_id AND rs.reviewer_id = so.reviewer_id
                WHERE p.paper_id = :paperId
                  AND c.chair_id = :chairId
                ORDER BY is_assigned DESC,
                         (conflict_type IS NOT NULL),
                         COALESCE(rs.priority, 3),
                         COALESCE(b.preference, -1) DESC,
                         assigned_count,
                         u.last_name
                """.formatted(CONFERENCE_LOAD);
        return jdbc.query(sql, Map.of("chairId", chairId, "paperId", paperId), (rs, rowNum) -> {
            Integer preference = nullableInt(rs, "preference");
            Integer priority = nullableInt(rs, "suggestion_priority");
            return new ReviewerCandidateDto(
                    rs.getInt("reviewer_id"),
                    rs.getString("title"),
                    rs.getString("first_name"),
                    rs.getString("last_name"),
                    rs.getString("affiliation"),
                    rs.getString("expertise"),
                    bidLevel(preference),
                    rs.getInt("assigned_count"),
                    rs.getInt("workload_cap"),
                    rs.getBoolean("is_assigned"),
                    rs.getBoolean("review_submitted"),
                    rs.getString("conflict_type"),
                    rs.getString("conflict_reason"),
                    priority != null,
                    priority
            );
        });
    }

    public List<ReviewerSuggestionDto> findSuggestions(int chairId, int conferenceId, Integer paperId) {
        // Statement 5: ReviewerSuggestions already leaves out conflicts, full workloads
        // and reviewers without a positive bid.
        String sql = """
                SELECT rs.paper_id, rs.paper_title, rs.conference_id, rs.reviewer_id,
                       rs.first_name, rs.last_name, u.affiliation,
                       rs.preference, rs.bid_level, rs.priority, rs.current_load,
                       c.max_papers_per_reviewer AS workload_cap
                FROM ReviewerSuggestions rs
                JOIN `User` u ON u.user_id = rs.reviewer_id
                JOIN `Conference` c ON c.conference_id = rs.conference_id
                WHERE rs.conference_id = :conferenceId
                  AND c.chair_id = :chairId
                  AND (:paperId IS NULL OR rs.paper_id = :paperId)
                  AND NOT EXISTS (SELECT 1 FROM ChairAuthoredPapers cap WHERE cap.paper_id = rs.paper_id)
                ORDER BY rs.paper_id, rs.preference DESC, rs.current_load
                """;
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("chairId", chairId)
                .addValue("conferenceId", conferenceId)
                .addValue("paperId", paperId);
        return jdbc.query(sql, params, (rs, rowNum) -> new ReviewerSuggestionDto(
                rs.getInt("paper_id"),
                rs.getString("paper_title"),
                rs.getInt("conference_id"),
                rs.getInt("reviewer_id"),
                rs.getString("first_name"),
                rs.getString("last_name"),
                rs.getString("affiliation"),
                rs.getInt("preference"),
                rs.getString("bid_level"),
                rs.getInt("priority"),
                rs.getInt("current_load"),
                rs.getInt("workload_cap")
        ));
    }

    /**
     * Statement 6: nothing is inserted unless the user is the chair of the conference and the reviewer
     * serves on its program committee; trigger check_assignment blocks conflicts and full workloads.
     */
    public int insertAssignment(int chairId, int paperId, int reviewerId) {
        return jdbc.update("""
                        INSERT INTO `Assigned` (paper_id, reviewer_id, chair_id)
                        SELECT p.paper_id, :reviewerId, c.chair_id
                        FROM `Paper` p
                        JOIN `Track` t ON t.track_id = p.track_id
                        JOIN `Conference` c ON c.conference_id = t.conference_id
                        JOIN `Serves_On` so ON so.conference_id = c.conference_id
                            AND so.reviewer_id = :reviewerId
                        WHERE p.paper_id = :paperId
                          AND c.chair_id = :chairId
                        """,
                Map.of("chairId", chairId, "paperId", paperId, "reviewerId", reviewerId));
    }

    // ---------------------------------------------------------------------
    // Chair-authored papers, handled by an administrator (14_chair_coi_admin.sql)
    // ---------------------------------------------------------------------

    public List<ChairPaperDto> findChairAuthoredPapers() {
        String sql = """
                SELECT cap.paper_id, cap.title, cap.status, cap.conference_id, cap.conference_name,
                       cap.track_name,
                       (SELECT GROUP_CONCAT(CONCAT(u.first_name, ' ', u.last_name)
                                            ORDER BY w.author_order SEPARATOR ', ')
                        FROM `Writes` w JOIN `User` u ON u.user_id = w.author_id
                        WHERE w.paper_id = cap.paper_id) AS authors,
                       CONCAT(ch.first_name, ' ', ch.last_name) AS chair_name,
                       (SELECT COUNT(*) FROM `Assigned` a WHERE a.paper_id = cap.paper_id) AS assigned_reviewers,
                       (SELECT COUNT(*) FROM `Review` rv WHERE rv.paper_id = cap.paper_id) AS completed_reviews,
                       pss.avg_score, pss.score_disagreement,
                       p.decision_date,
                       (p.decided_by_admin_id IS NOT NULL) AS decided_by_admin
                FROM ChairAuthoredPapers cap
                JOIN `Paper` p ON p.paper_id = cap.paper_id
                JOIN `User` ch ON ch.user_id = cap.chair_id
                LEFT JOIN PaperScoreSummary pss ON pss.paper_id = cap.paper_id
                ORDER BY (cap.status IN ('Accepted', 'Rejected')), cap.conference_name, cap.paper_id
                """;
        return jdbc.query(sql, (rs, rowNum) -> new ChairPaperDto(
                rs.getInt("paper_id"),
                rs.getString("title"),
                rs.getString("status"),
                rs.getInt("conference_id"),
                rs.getString("conference_name"),
                rs.getString("track_name"),
                rs.getString("authors"),
                rs.getString("chair_name"),
                rs.getInt("assigned_reviewers"),
                rs.getInt("completed_reviews"),
                REQUIRED_REVIEWERS,
                rs.getBigDecimal("avg_score"),
                rs.getBigDecimal("score_disagreement"),
                rs.getObject("decision_date", java.time.LocalDate.class),
                rs.getBoolean("decided_by_admin")
        ));
    }

    /**
     * The administrator assigns in place of the chair; chair_id still names the conference chair and
     * assigned_by_admin_id records who acted. Trigger check_assignment checks both.
     */
    public int insertAdminAssignment(int adminId, int paperId, int reviewerId) {
        return jdbc.update("""
                        INSERT INTO `Assigned` (paper_id, reviewer_id, chair_id, assigned_by_admin_id)
                        SELECT p.paper_id, :reviewerId, c.chair_id, :adminId
                        FROM `Paper` p
                        JOIN `Track` t ON t.track_id = p.track_id
                        JOIN `Conference` c ON c.conference_id = t.conference_id
                        JOIN `Serves_On` so ON so.conference_id = c.conference_id
                            AND so.reviewer_id = :reviewerId
                        WHERE p.paper_id = :paperId
                        """,
                Map.of("adminId", adminId, "paperId", paperId, "reviewerId", reviewerId));
    }

    public Optional<String> findPaperStatus(int paperId) {
        return jdbc.queryForList(
                        "SELECT status FROM `Paper` WHERE paper_id = :paperId",
                        Map.of("paperId", paperId),
                        String.class)
                .stream()
                .findFirst();
    }

    public Optional<String> findAutoConflictReason(int reviewerId, int paperId) {
        return jdbc.queryForList("""
                        SELECT rc.reason FROM ReviewerConflicts rc
                        WHERE rc.reviewer_id = :reviewerId
                          AND rc.paper_id = :paperId
                          AND rc.conflict_type <> 'DECLARED'
                        ORDER BY FIELD(rc.conflict_type, 'OWN_PAPER', 'COAUTHOR')
                        LIMIT 1
                        """,
                Map.of("reviewerId", reviewerId, "paperId", paperId),
                String.class).stream().findFirst();
    }

    public Optional<String> checkConferencePcInviteEligibility(int conferenceId) {
        return jdbc.query("""
                        SELECT approval_status,
                               (review_deadline IS NOT NULL AND review_deadline <= NOW()) AS review_closed
                        FROM `Conference`
                        WHERE conference_id = :conferenceId
                        """,
                Map.of("conferenceId", conferenceId),
                (rs, n) -> {
                    String status = rs.getString("approval_status");
                    boolean closed = rs.getBoolean("review_closed");
                    if ("Rejected".equalsIgnoreCase(status)) {
                        return "Cannot invite program committee members to a rejected conference.";
                    }
                    if (closed) {
                        return "Cannot invite program committee members after the review deadline has passed.";
                    }
                    return "";
                }).stream().findFirst();
    }

    /** Trigger check_paper_decision allows this only for chair-authored papers and complete reviews. */
    public int updateAdminDecision(int adminId, int paperId, String status, java.time.LocalDate decisionDate) {
        if (!"Accepted".equals(status)) {
            jdbc.update("DELETE FROM `Award` WHERE paper_id = :paperId", Map.of("paperId", paperId));
        }
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("adminId", adminId)
                .addValue("paperId", paperId)
                .addValue("status", status)
                .addValue("decisionDate", decisionDate);
        return jdbc.update("""
                        UPDATE `Paper`
                        SET status = :status,
                            decided_by_admin_id = :adminId,
                            decision_date = :decisionDate,
                            session_id = CASE WHEN :status = 'Accepted' THEN session_id ELSE NULL END
                        WHERE paper_id = :paperId
                        """, params);
    }

    public boolean isAssigned(int paperId, int reviewerId) {
        return isTrue(jdbc.queryForObject("""
                        SELECT EXISTS (SELECT 1 FROM `Assigned`
                                       WHERE paper_id = :paperId AND reviewer_id = :reviewerId)
                        """,
                Map.of("paperId", paperId, "reviewerId", reviewerId), Integer.class));
    }

    public Optional<String> findConflictReason(int reviewerId, int paperId) {
        return jdbc.queryForList("""
                        SELECT rc.reason FROM ReviewerConflicts rc
                        WHERE rc.reviewer_id = :reviewerId AND rc.paper_id = :paperId
                        ORDER BY FIELD(rc.conflict_type, 'OWN_PAPER', 'DECLARED', 'COAUTHOR')
                        LIMIT 1
                        """,
                Map.of("reviewerId", reviewerId, "paperId", paperId), String.class).stream().findFirst();
    }

    /**
     * The reviewer's load in the conference of the paper, next to that conference's limit,
     * exactly as trigger check_assignment counts it. Index 0: assigned papers, index 1: limit.
     */
    public int[] findConferenceLoadForPaper(int reviewerId, int paperId) {
        return jdbc.queryForObject("""
                        SELECT (SELECT COUNT(*)
                                FROM `Assigned` a
                                JOIN `Paper` other_p ON other_p.paper_id = a.paper_id
                                JOIN `Track` other_t ON other_t.track_id = other_p.track_id
                                WHERE a.reviewer_id = :reviewerId
                                  AND other_t.conference_id = c.conference_id) AS assigned_count,
                               c.max_papers_per_reviewer AS workload_cap
                        FROM `Paper` p
                        JOIN `Track` t ON t.track_id = p.track_id
                        JOIN `Conference` c ON c.conference_id = t.conference_id
                        WHERE p.paper_id = :paperId
                        """,
                Map.of("reviewerId", reviewerId, "paperId", paperId),
                (rs, rowNum) -> new int[]{rs.getInt("assigned_count"), rs.getInt("workload_cap")});
    }

    public boolean hasReview(int paperId, int reviewerId) {
        return isTrue(jdbc.queryForObject("""
                        SELECT EXISTS (SELECT 1 FROM `Review`
                                       WHERE paper_id = :paperId AND reviewer_id = :reviewerId)
                        """,
                Map.of("paperId", paperId, "reviewerId", reviewerId), Integer.class));
    }

    /** Statement 7: unassigns a reviewer who has not submitted a review yet. */
    public int deleteAssignment(int chairId, int paperId, int reviewerId) {
        return jdbc.update("""
                        DELETE a
                        FROM `Assigned` a
                        JOIN `Paper` p ON p.paper_id = a.paper_id
                        JOIN `Track` t ON t.track_id = p.track_id
                        JOIN `Conference` c ON c.conference_id = t.conference_id
                        WHERE a.paper_id = :paperId
                          AND a.reviewer_id = :reviewerId
                          AND c.chair_id = :chairId
                          AND NOT EXISTS (SELECT 1 FROM `Review` rv
                                          WHERE rv.paper_id = a.paper_id
                                            AND rv.reviewer_id = a.reviewer_id)
                        """,
                Map.of("chairId", chairId, "paperId", paperId, "reviewerId", reviewerId));
    }

    // ---------------------------------------------------------------------
    // Program committee (Serves_On)
    // ---------------------------------------------------------------------

    public List<CommitteeMemberDto> findCommittee(int chairId, int conferenceId) {
        String sql = """
                SELECT so.reviewer_id, u.title, u.first_name, u.last_name, u.email, u.affiliation,
                       (SELECT GROUP_CONCAT(re.expertise ORDER BY re.expertise SEPARATOR ', ')
                        FROM `ReviewerExpertise` re
                        WHERE re.reviewer_id = so.reviewer_id) AS expertise,
                       COALESCE(cl.assigned_count, 0) AS assigned_count,
                       COALESCE(cl.completed_count, 0) AS completed_count,
                       COALESCE(cl.assigned_count, 0) - COALESCE(cl.completed_count, 0) AS pending_count,
                       c.max_papers_per_reviewer AS workload_cap,
                       (SELECT COUNT(*)
                        FROM `Bids` b
                        JOIN `Paper` p ON p.paper_id = b.paper_id
                        JOIN `Track` t ON t.track_id = p.track_id
                        WHERE b.reviewer_id = so.reviewer_id
                          AND t.conference_id = so.conference_id) AS bid_count
                FROM `Serves_On` so
                JOIN `Conference` c ON c.conference_id = so.conference_id
                JOIN `User` u ON u.user_id = so.reviewer_id
                LEFT JOIN %s ON cl.reviewer_id = so.reviewer_id AND cl.conference_id = so.conference_id
                WHERE so.conference_id = :conferenceId
                  AND c.chair_id = :chairId
                ORDER BY u.last_name, u.first_name
                """.formatted(CONFERENCE_LOAD);
        return jdbc.query(sql, Map.of("chairId", chairId, "conferenceId", conferenceId),
                (rs, rowNum) -> new CommitteeMemberDto(
                        rs.getInt("reviewer_id"),
                        rs.getString("title"),
                        rs.getString("first_name"),
                        rs.getString("last_name"),
                        rs.getString("email"),
                        rs.getString("affiliation"),
                        rs.getString("expertise"),
                        rs.getInt("assigned_count"),
                        rs.getInt("completed_count"),
                        rs.getInt("pending_count"),
                        rs.getInt("workload_cap"),
                        rs.getInt("bid_count")
                ));
    }

    public Optional<Integer> findUserIdByEmail(String email) {
        return jdbc.queryForList("SELECT user_id FROM `User` WHERE email = :email",
                Map.of("email", email), Integer.class).stream().findFirst();
    }

    /** Gives the user the Reviewer role if they do not have it yet. */
    public void ensureReviewer(int userId) {
        jdbc.update("INSERT IGNORE INTO `Reviewer` (user_id) VALUES (:userId)", Map.of("userId", userId));
    }

    /** Status of the user's PC invitation for the conference, if one was ever sent. */
    public Optional<String> findInvitationStatus(int conferenceId, int reviewerId) {
        return jdbc.queryForList("""
                        SELECT status FROM `PC_Invitation`
                        WHERE conference_id = :conferenceId AND reviewer_id = :reviewerId
                        """, Map.of("conferenceId", conferenceId, "reviewerId", reviewerId), String.class)
                .stream().findFirst();
    }

    /**
     * Sends (or re-sends after a decline or removal) a PC invitation. The reviewer joins Serves_On only
     * when they accept it (ConferenceService.respond).
     */
    public int upsertInvitation(int chairId, int conferenceId, int reviewerId) {
        return jdbc.update("""
                        INSERT INTO `PC_Invitation` (conference_id, reviewer_id, status, invited_at, responded_at)
                        SELECT c.conference_id, :reviewerId, 'Pending', NOW(), NULL
                        FROM `Conference` c
                        WHERE c.conference_id = :conferenceId
                          AND c.chair_id = :chairId
                        ON DUPLICATE KEY UPDATE status = 'Pending', invited_at = NOW(), responded_at = NULL
                        """,
                Map.of("chairId", chairId, "conferenceId", conferenceId, "reviewerId", reviewerId));
    }

    /** Invitations of the conference that are still open or were declined (accepted ones are in Serves_On). */
    public List<CommitteeInvitationDto> findCommitteeInvitations(int chairId, int conferenceId) {
        return jdbc.query("""
                        SELECT i.reviewer_id, u.first_name, u.last_name, u.email, u.affiliation,
                               i.status, i.invited_at, i.responded_at
                        FROM `PC_Invitation` i
                        JOIN `Conference` c ON c.conference_id = i.conference_id
                        JOIN `User` u ON u.user_id = i.reviewer_id
                        WHERE i.conference_id = :conferenceId
                          AND c.chair_id = :chairId
                          AND i.status IN ('Pending', 'Declined')
                          AND NOT EXISTS (SELECT 1 FROM `Serves_On` so
                                          WHERE so.conference_id = i.conference_id
                                            AND so.reviewer_id = i.reviewer_id)
                        ORDER BY i.status DESC, i.invited_at DESC, u.last_name
                        """,
                Map.of("chairId", chairId, "conferenceId", conferenceId),
                (rs, n) -> new CommitteeInvitationDto(
                        rs.getInt("reviewer_id"),
                        rs.getString("first_name"),
                        rs.getString("last_name"),
                        rs.getString("email"),
                        rs.getString("affiliation"),
                        rs.getString("status"),
                        rs.getObject("invited_at", java.time.LocalDateTime.class),
                        rs.getObject("responded_at", java.time.LocalDateTime.class)));
    }

    /** Withdraws an invitation the reviewer has not answered yet. */
    public int deletePendingInvitation(int chairId, int conferenceId, int reviewerId) {
        return jdbc.update("""
                        DELETE i
                        FROM `PC_Invitation` i
                        JOIN `Conference` c ON c.conference_id = i.conference_id
                        WHERE i.conference_id = :conferenceId
                          AND i.reviewer_id = :reviewerId
                          AND i.status = 'Pending'
                          AND c.chair_id = :chairId
                        """,
                Map.of("chairId", chairId, "conferenceId", conferenceId, "reviewerId", reviewerId));
    }

    public int countAssignmentsInConference(int reviewerId, int conferenceId) {
        Integer count = jdbc.queryForObject("""
                        SELECT COUNT(*)
                        FROM `Assigned` a
                        JOIN `Paper` p ON p.paper_id = a.paper_id
                        JOIN `Track` t ON t.track_id = p.track_id
                        WHERE a.reviewer_id = :reviewerId
                          AND t.conference_id = :conferenceId
                        """,
                Map.of("reviewerId", reviewerId, "conferenceId", conferenceId), Integer.class);
        return count == null ? 0 : count;
    }

    public int deleteServesOn(int chairId, int conferenceId, int reviewerId) {
        return jdbc.update("""
                        DELETE so
                        FROM `Serves_On` so
                        JOIN `Conference` c ON c.conference_id = so.conference_id
                        WHERE so.conference_id = :conferenceId
                          AND so.reviewer_id = :reviewerId
                          AND c.chair_id = :chairId
                        """,
                Map.of("chairId", chairId, "conferenceId", conferenceId, "reviewerId", reviewerId));
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    private static boolean isTrue(Integer value) {
        return value != null && value == 1;
    }

    private static List<String> splitList(String value, String separatorRegex) {
        if (value == null || value.isBlank()) {
            return Collections.emptyList();
        }
        return Arrays.stream(value.split(separatorRegex)).map(String::trim).toList();
    }

    static String bidLevel(Integer preference) {
        if (preference == null) {
            return null;
        }
        return switch (preference) {
            case 2 -> "EAGER";
            case 1 -> "WILLING";
            default -> "NOT_WILLING";
        };
    }

    private static Integer nullableInt(ResultSet rs, String column) throws SQLException {
        int value = rs.getInt(column);
        return rs.wasNull() ? null : value;
    }

}
