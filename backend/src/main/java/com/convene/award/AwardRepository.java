package com.convene.award;

import com.convene.award.AwardDtos.ApprovedSponsorshipOptionResponse;
import com.convene.award.AwardDtos.AwardFundingResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Types;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public class AwardRepository {

    private final JdbcTemplate jdbc;

    public AwardRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record AwardRow(
            int awardId,
            String name,
            LocalDate awardDate,
            String description,
            BigDecimal prizeAmount,
            int conferenceId,
            int paperId,
            String paperTitle,
            int trackId,
            String trackName,
            String authors
    ) {
    }

    public List<AwardRow> findAwardsByConference(int conferenceId) {
        String sql = """
                SELECT a.award_id,
                       a.name,
                       a.award_date,
                       a.description,
                       a.prize_amount,
                       a.conference_id,
                       a.paper_id,
                       p.title                                                AS paper_title,
                       t.track_id,
                       t.name                                                 AS track_name,
                       COALESCE((SELECT GROUP_CONCAT(CONCAT(u.first_name, ' ', u.last_name)
                                                     ORDER BY w.author_order, u.user_id SEPARATOR ', ')
                                 FROM `Writes` w
                                          JOIN `User` u ON u.user_id = w.author_id
                                 WHERE w.paper_id = p.paper_id), '')          AS authors
                FROM `Award` a
                         JOIN `Paper` p ON p.paper_id = a.paper_id
                         JOIN `Track` t ON t.track_id = p.track_id
                WHERE a.conference_id = ?
                ORDER BY a.award_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> mapAwardRow(rs), conferenceId);
    }

    public Optional<AwardRow> findAwardById(int awardId) {
        String sql = """
                SELECT a.award_id,
                       a.name,
                       a.award_date,
                       a.description,
                       a.prize_amount,
                       a.conference_id,
                       a.paper_id,
                       p.title                                                AS paper_title,
                       t.track_id,
                       t.name                                                 AS track_name,
                       COALESCE((SELECT GROUP_CONCAT(CONCAT(u.first_name, ' ', u.last_name)
                                                     ORDER BY w.author_order, u.user_id SEPARATOR ', ')
                                 FROM `Writes` w
                                          JOIN `User` u ON u.user_id = w.author_id
                                 WHERE w.paper_id = p.paper_id), '')          AS authors
                FROM `Award` a
                         JOIN `Paper` p ON p.paper_id = a.paper_id
                         JOIN `Track` t ON t.track_id = p.track_id
                WHERE a.award_id = ?
                """;
        List<AwardRow> rows = jdbc.query(sql, (rs, rowNum) -> mapAwardRow(rs), awardId);
        return rows.stream().findFirst();
    }

    public List<AwardFundingResponse> findFundingsByAwardId(int awardId) {
        String sql = """
                SELECT f.sponsorship_id,
                       sp.name            AS sponsor_name,
                       pkg.package_type,
                       f.funded_amount
                FROM `Funds` f
                         JOIN `Sponsorship` s ON s.sponsorship_id = f.sponsorship_id
                         JOIN `Sponsor` sp ON sp.sponsor_id = s.sponsor_id
                         JOIN `Sponsorship_Package` pkg ON pkg.package_id = s.package_id
                WHERE f.award_id = ?
                ORDER BY f.funded_amount DESC, f.sponsorship_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> new AwardFundingResponse(
                rs.getInt("sponsorship_id"),
                rs.getString("sponsor_name"),
                rs.getString("package_type"),
                rs.getBigDecimal("funded_amount")
        ), awardId);
    }

    public List<ApprovedSponsorshipOptionResponse> findApprovedSponsorshipsForConference(int conferenceId) {
        String sql = """
                SELECT s.sponsorship_id,
                       s.sponsor_id,
                       sp.name                                                AS sponsor_name,
                       pkg.package_type,
                       s.offered_amount,
                       COALESCE(SUM(f.funded_amount), 0)                      AS already_funded_amount,
                       s.offered_amount - COALESCE(SUM(f.funded_amount), 0)   AS remaining_amount,
                       s.assigned_track_id,
                       EXISTS (SELECT 1
                               FROM `Includes` i
                                        JOIN `Benefit` b ON b.benefit_id = i.benefit_id
                               WHERE i.package_id = pkg.package_id
                                 AND b.category = 'Naming Rights')            AS has_naming_rights
                FROM `Sponsorship` s
                         JOIN `Sponsor` sp ON sp.sponsor_id = s.sponsor_id
                         JOIN `Sponsorship_Package` pkg ON pkg.package_id = s.package_id
                         LEFT JOIN `Funds` f ON f.sponsorship_id = s.sponsorship_id
                WHERE pkg.conference_id = ?
                  AND s.status = 'Approved'
                GROUP BY s.sponsorship_id, s.sponsor_id, sp.name, pkg.package_type,
                         s.offered_amount, s.assigned_track_id, pkg.package_id
                ORDER BY s.offered_amount DESC, s.sponsorship_id ASC
                """;
        return jdbc.query(sql, (rs, rowNum) -> new ApprovedSponsorshipOptionResponse(
                rs.getInt("sponsorship_id"),
                rs.getInt("sponsor_id"),
                rs.getString("sponsor_name"),
                rs.getString("package_type"),
                rs.getBigDecimal("offered_amount"),
                rs.getBigDecimal("already_funded_amount"),
                rs.getBigDecimal("remaining_amount"),
                rs.getObject("assigned_track_id", Integer.class),
                rs.getBoolean("has_naming_rights")
        ), conferenceId);
    }

    public Optional<BigDecimal> findApprovedSponsorshipRemaining(int sponsorshipId, int conferenceId) {
        String sql = """
                SELECT s.offered_amount - COALESCE(SUM(f.funded_amount), 0) AS remaining_amount
                FROM `Sponsorship` s
                         JOIN `Sponsorship_Package` pkg ON pkg.package_id = s.package_id
                         LEFT JOIN `Funds` f ON f.sponsorship_id = s.sponsorship_id
                WHERE s.sponsorship_id = ?
                  AND pkg.conference_id = ?
                  AND s.status = 'Approved'
                GROUP BY s.sponsorship_id, s.offered_amount
                """;
        List<BigDecimal> rows = jdbc.query(sql, (rs, rowNum) -> rs.getBigDecimal("remaining_amount"), sponsorshipId, conferenceId);
        return rows.stream().findFirst();
    }

    public int insertAward(
            String name,
            LocalDate awardDate,
            String description,
            BigDecimal prizeAmount,
            int conferenceId,
            int paperId
    ) {
        String sql = """
                INSERT INTO `Award` (name, award_date, description, prize_amount, conference_id, paper_id)
                VALUES (?, ?, ?, ?, ?, ?)
                """;
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, name);
            if (awardDate != null) {
                ps.setDate(2, Date.valueOf(awardDate));
            } else {
                ps.setNull(2, Types.DATE);
            }
            ps.setString(3, description);
            ps.setBigDecimal(4, prizeAmount);
            ps.setInt(5, conferenceId);
            ps.setInt(6, paperId);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        return key != null ? key.intValue() : 0;
    }

    public void insertFunding(int sponsorshipId, int awardId, BigDecimal fundedAmount) {
        String sql = "INSERT INTO `Funds` (sponsorship_id, award_id, funded_amount) VALUES (?, ?, ?)";
        jdbc.update(sql, sponsorshipId, awardId, fundedAmount);
    }

    public int deleteAward(int awardId) {
        return jdbc.update("DELETE FROM `Award` WHERE award_id = ?", awardId);
    }

    public boolean isChairOfConference(int userId, int conferenceId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM `Conference` WHERE conference_id = ? AND chair_id = ?",
                Integer.class,
                conferenceId,
                userId
        );
        return count != null && count > 0;
    }

    public Optional<Integer> findConferenceIdByAwardId(int awardId) {
        List<Integer> rows = jdbc.query(
                "SELECT conference_id FROM `Award` WHERE award_id = ?",
                (rs, rowNum) -> rs.getInt("conference_id"),
                awardId
        );
        return rows.stream().findFirst();
    }

    private AwardRow mapAwardRow(java.sql.ResultSet rs) throws java.sql.SQLException {
        Date d = rs.getDate("award_date");
        return new AwardRow(
                rs.getInt("award_id"),
                rs.getString("name"),
                d != null ? d.toLocalDate() : null,
                rs.getString("description"),
                rs.getBigDecimal("prize_amount"),
                rs.getInt("conference_id"),
                rs.getInt("paper_id"),
                rs.getString("paper_title"),
                rs.getInt("track_id"),
                rs.getString("track_name"),
                rs.getString("authors")
        );
    }
}
