package com.convene.sponsorship;

import com.convene.sponsorship.dto.BenefitDto;
import com.convene.sponsorship.dto.PackageCatalogDto;
import com.convene.sponsorship.dto.SponsorAuthRecord;
import com.convene.sponsorship.dto.SponsorPortfolioSummaryDto;
import com.convene.sponsorship.dto.SponsorProfileDto;
import com.convene.sponsorship.dto.SponsorshipOverviewDto;
import com.convene.sponsorship.dto.TrackOptionDto;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public class SponsorshipRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public SponsorshipRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    //Sponsor Accounts (Sponsor, SponsorEmail, SponsorPhoneNumber

    public Optional<SponsorAuthRecord> findSponsorByEmail(String email) {
        String sql = """
                SELECT s.sponsor_id, s.name, s.status, s.password
                FROM `Sponsor` s
                JOIN `SponsorEmail` e ON e.sponsor_id = s.sponsor_id
                WHERE e.email = :email
                LIMIT 1
                """;
        List<SponsorAuthRecord> rows = jdbc.query(sql, Map.of("email", email), (rs, rowNum) ->
                new SponsorAuthRecord(
                        rs.getInt("sponsor_id"),
                        rs.getString("name"),
                        rs.getString("status"),
                        rs.getString("password")
                ));

        return rows.stream().findFirst();
    }

    public boolean sponsorEmailExists(String email) {
        String sql = "SELECT EXISTS (SELECT 1 " +
                "                    FROM `SponsorEmail` " +
                "                    WHERE email = :email)";

        Integer exists = jdbc.queryForObject(sql, Map.of("email", email), Integer.class);

        return exists != null && exists == 1;
    }

    public int insertSponsor(String status, String name, String organizationType, String logo, String passwordHash) {
        String sql = """
                INSERT INTO `Sponsor` (status, name, organization_type, logo, password)
                VALUES (:status, :name, :organizationType, :logo, :passwordHash)
                """;

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("status", status)
                .addValue("name", name)
                .addValue("organizationType", organizationType)
                .addValue("logo", logo)
                .addValue("passwordHash", passwordHash);

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(sql, params, keyHolder);
        Number key = keyHolder.getKey();

        if (key == null) {
            throw new IllegalStateException("Failed to retrieve generated sponsor_id");
        }

        return key.intValue();
    }

    public void insertSponsorEmail(int sponsorId, String email) {
        String sql = "INSERT INTO `SponsorEmail` (sponsor_id, email) " +
                "     VALUES (:sponsorId, :email)";
        jdbc.update(sql, Map.of("sponsorId", sponsorId, "email", email));
    }

    public void insertSponsorPhone(int sponsorId, String phoneNumber) {
        String sql = "INSERT INTO `SponsorPhoneNumber` (sponsor_id, phone_number) " +
                "     VALUES (:sponsorId, :phoneNumber)";
        jdbc.update(sql, Map.of("sponsorId", sponsorId, "phoneNumber", phoneNumber));
    }

    public Optional<SponsorProfileDto> findSponsorProfileById(int sponsorId) {
        String sponsorSql = """
                SELECT sponsor_id, status, name, organization_type, logo
                FROM `Sponsor`
                WHERE sponsor_id = :sponsorId
                """;

        List<SponsorProfileDto> rows = jdbc.query(sponsorSql, Map.of("sponsorId", sponsorId), (rs, rowNum) -> {
            List<String> emails = jdbc.queryForList(
                    "SELECT email FROM `SponsorEmail` WHERE sponsor_id = :sponsorId ORDER BY email",
                    Map.of("sponsorId", sponsorId),
                    String.class
            );

            List<String> phones = jdbc.queryForList(
                    "SELECT phone_number FROM `SponsorPhoneNumber` WHERE sponsor_id = :sponsorId ORDER BY phone_number",
                    Map.of("sponsorId", sponsorId),
                    String.class
            );

            return new SponsorProfileDto(
                    rs.getInt("sponsor_id"),
                    rs.getString("status"),
                    rs.getString("name"),
                    rs.getString("organization_type"),
                    rs.getString("logo"),
                    emails,
                    phones
            );
        });

        return rows.stream().findFirst();
    }


    //Benefits & Packages (Benefits, Sponsorship_Package, Includes, PackageCatalog)

    public List<BenefitDto> findAllBenefits() {
        String sql = "SELECT benefit_id, name, description, category FROM `Benefit` ORDER BY category, name";

        return jdbc.query(sql, (rs, rowNum) -> new BenefitDto(
                rs.getInt("benefit_id"),
                rs.getString("name"),
                rs.getString("description"),
                rs.getString("category")
        ));
    }

    public List<PackageCatalogDto> findActivePackages(Integer conferenceId) {
        String sql = """
                SELECT pc.package_id, pc.package_type, pc.description, pc.package_cost,
                       pc.conference_id, pc.conference_name, pc.start_date, pc.end_date,
                       pc.has_naming_rights, pc.benefits, pc.approved_sponsors, pc.spots_remaining
                FROM PackageCatalog pc
                JOIN `Conference` c ON c.conference_id = pc.conference_id
                WHERE pc.end_date >= CURDATE()
                  AND c.approval_status = 'Approved'
                  AND (:conferenceId IS NULL OR pc.conference_id = :conferenceId)
                ORDER BY pc.conference_name, pc.package_cost DESC
                """;

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("conferenceId", conferenceId);

        return jdbc.query(sql, params, PACKAGE_CATALOG_MAPPER);
    }

    public boolean isChairOfConference(int conferenceId, int chairId) {
        String sql = """
                SELECT EXISTS (
                    SELECT 1
                    FROM `Conference`
                    WHERE conference_id = :conferenceId
                      AND chair_id = :chairId
                )
                """;
        Integer exists = jdbc.queryForObject(sql, Map.of("conferenceId", conferenceId, "chairId", chairId), Integer.class);
        return exists != null && exists == 1;
    }

    public List<PackageCatalogDto> findChairConferencePackages(int conferenceId, int chairId) {
        String sql = """
                SELECT pc.package_id, pc.package_type, pc.description, pc.package_cost,
                       pc.conference_id, pc.conference_name, pc.start_date, pc.end_date,
                       pc.has_naming_rights, pc.benefits, pc.approved_sponsors, pc.spots_remaining
                FROM PackageCatalog pc
                JOIN `Conference` c ON c.conference_id = pc.conference_id
                WHERE pc.conference_id = :conferenceId
                  AND c.chair_id = :chairId
                ORDER BY pc.package_cost DESC
                """;

        return jdbc.query(sql, Map.of("conferenceId", conferenceId, "chairId", chairId), PACKAGE_CATALOG_MAPPER);
    }

    public Optional<PackageCatalogDto> findPackageById(int packageId) {
        String sql = """
                SELECT package_id, package_type, description, package_cost,
                       conference_id, conference_name, start_date, end_date,
                       has_naming_rights, benefits, approved_sponsors, spots_remaining
                FROM PackageCatalog
                WHERE package_id = :packageId
                """;

        return jdbc.query(sql, Map.of("packageId", packageId), PACKAGE_CATALOG_MAPPER)
                .stream()
                .findFirst();
    }

    public Optional<Integer> insertPackage(int conferenceId, int chairId, String packageType,
                                           BigDecimal packageCost, String description) {
        String sql = """
                INSERT INTO `Sponsorship_Package` (description, package_type, package_cost, conference_id)
                SELECT :description, :packageType, :packageCost, c.conference_id
                FROM `Conference` c
                WHERE c.conference_id = :conferenceId
                  AND c.chair_id = :chairId
                """;

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("description", description)
                .addValue("packageType", packageType)
                .addValue("packageCost", packageCost)
                .addValue("conferenceId", conferenceId)
                .addValue("chairId", chairId);

        KeyHolder keyHolder = new GeneratedKeyHolder();
        int updated = jdbc.update(sql, params, keyHolder);

        if (updated == 0 || keyHolder.getKey() == null) {
            return Optional.empty();
        }

        return Optional.of(keyHolder.getKey().intValue());
    }

    public int linkNamingRightsBenefits(int packageId) {
        String sql = """
                INSERT IGNORE INTO `Includes` (package_id, benefit_id)
                SELECT :packageId, b.benefit_id
                FROM `Benefit` b
                WHERE b.category = 'Naming Rights'
                """;

        return jdbc.update(sql, Map.of("packageId", packageId));
    }

    public int linkBenefitToPackage(int packageId, int benefitId) {
        String sql = "INSERT IGNORE INTO `Includes` (package_id, benefit_id) VALUES (:packageId, :benefitId)";

        return jdbc.update(sql, Map.of("packageId", packageId, "benefitId", benefitId));
    }


    // Sponsorship Applications & Portfolio (Sponsorship, SponsorshipPreferredTrack, SponsorshipOverview)

    public List<TrackOptionDto> findTracksForPackage(int packageId) {
        String sql = """
                SELECT t.track_id, t.name,
                       EXISTS (SELECT 1
                               FROM SponsorshipOverview o
                               WHERE o.assigned_track_id = t.track_id
                                 AND o.status = 'Approved'
                                 AND o.has_naming_rights) AS naming_taken
                FROM `Track` t
                JOIN `Sponsorship_Package` sp ON sp.conference_id = t.conference_id
                WHERE sp.package_id = :packageId
                ORDER BY t.name
                """;

        return jdbc.query(sql, Map.of("packageId", packageId), (rs, rowNum) ->
                new TrackOptionDto(
                        rs.getInt("track_id"),
                        rs.getString("name"),
                        rs.getBoolean("naming_taken")
                ));
    }

    // Serialize the first general offer per conference. Browsing never writes packages.
    public int generalPackage(int conferenceId) {
        var params = Map.of("id", conferenceId);
        if (jdbc.queryForList("""
                SELECT conference_id FROM Conference WHERE conference_id = :id
                AND approval_status = 'Approved' AND end_date >= CURDATE() FOR UPDATE
                """, params, Integer.class).isEmpty()) {
            throw new SponsorshipException(HttpStatus.CONFLICT, "Conference no longer available.");
        }
        var packages = jdbc.queryForList("""
                SELECT package_id FROM Sponsorship_Package WHERE conference_id = :id FOR UPDATE
                """, params, Integer.class);
        if (!packages.isEmpty()) {
            var general = jdbc.queryForList("""
                    SELECT package_id FROM Sponsorship_Package WHERE conference_id = :id
                    AND package_type = 'General' AND package_cost = 0 FOR UPDATE
                    """, params, Integer.class);
            if (!general.isEmpty()) return general.getFirst();
            throw new SponsorshipException(HttpStatus.CONFLICT, "Packages are now available. Refresh and select a package.");
        }
        KeyHolder keys = new GeneratedKeyHolder();
        jdbc.update("""
                INSERT INTO Sponsorship_Package (conference_id, package_type, package_cost)
                VALUES (:id, 'General', 0)
                """, new MapSqlParameterSource(params), keys);
        return java.util.Objects.requireNonNull(keys.getKey()).intValue();
    }

    public void lockSponsor(int sponsorId) {
        // Serialize submissions from the same sponsor, even when no application exists yet.
        jdbc.queryForObject("SELECT sponsor_id FROM Sponsor WHERE sponsor_id = :id FOR UPDATE",
                Map.of("id", sponsorId), Integer.class);
    }

    public boolean hasPendingOffer(int sponsorId, int conferenceId) {
        return !jdbc.queryForList("""
                SELECT s.sponsorship_id FROM Sponsorship s
                JOIN Sponsorship_Package p ON p.package_id = s.package_id
                WHERE s.sponsor_id = :sponsor AND p.conference_id = :conference
                  AND s.status = 'Pending' LIMIT 1 FOR UPDATE
                """, Map.of("sponsor", sponsorId, "conference", conferenceId), Integer.class).isEmpty();
    }

    public boolean withdrawPending(int sponsorId, int sponsorshipId) {
        return jdbc.update("""
                DELETE FROM Sponsorship
                WHERE sponsorship_id = :id AND sponsor_id = :sponsor AND status = 'Pending'
                """, Map.of("id", sponsorshipId, "sponsor", sponsorId)) == 1;
    }

    public boolean availablePackage(int packageId) {
        return !jdbc.queryForList("""
                SELECT p.package_id FROM Sponsorship_Package p JOIN Conference c USING (conference_id)
                WHERE p.package_id = :id AND c.approval_status = 'Approved' AND c.end_date >= CURDATE()
                FOR SHARE
                """, Map.of("id", packageId), Integer.class).isEmpty();
    }

    public int insertSponsorship(int sponsorId, int packageId, BigDecimal offeredAmount,
                                 String contactName, String contactEmail, String notes) {
        // Trigger check_sponsorship_application validates offered_amount >= package_cost and end_date >= CURDATE()
        String sql = """
                INSERT INTO `Sponsorship`
                    (contract_date, status, sponsor_id, package_id, offered_amount, contact_name, contact_email, notes)
                VALUES
                    (CURDATE(), 'Pending', :sponsorId, :packageId, :offeredAmount, :contactName, :contactEmail, :notes)
                """;

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("sponsorId", sponsorId)
                .addValue("packageId", packageId)
                .addValue("offeredAmount", offeredAmount)
                .addValue("contactName", contactName)
                .addValue("contactEmail", contactEmail)
                .addValue("notes", notes);

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(sql, params, keyHolder);
        Number key = keyHolder.getKey();

        if (key == null) {
            throw new IllegalStateException("Failed to retrieve generated sponsorship_id");
        }

        return key.intValue();
    }

    public int insertPreferredTrack(int sponsorshipId, int packageId, int trackId) {
        String sql = """
                INSERT IGNORE INTO `SponsorshipPreferredTrack` (sponsorship_id, track_id)
                SELECT :sponsorshipId, t.track_id
                FROM `Track` t
                JOIN `Sponsorship_Package` sp ON sp.conference_id = t.conference_id
                WHERE sp.package_id = :packageId
                  AND t.track_id = :trackId
                """;

        return jdbc.update(sql, Map.of(
                "sponsorshipId", sponsorshipId,
                "packageId", packageId,
                "trackId", trackId
        ));
    }

    public List<SponsorshipOverviewDto> findApplicationsForChair(int conferenceId, int chairId) {
        String sql = """
                SELECT so.sponsorship_id, so.sponsor_id, so.sponsor_name, so.status,
                       so.contract_date, so.offered_amount, so.contact_name, so.contact_email, so.notes,
                       so.package_id, so.package_type, so.package_cost, so.has_naming_rights,
                       so.conference_id, so.conference_name,
                       so.assigned_track_id, so.assigned_track_name, so.award_title,
                       (SELECT GROUP_CONCAT(t.name ORDER BY t.name SEPARATOR '||')
                        FROM `SponsorshipPreferredTrack` pt
                        JOIN `Track` t ON t.track_id = pt.track_id
                        WHERE pt.sponsorship_id = so.sponsorship_id) AS preferred_tracks
                FROM SponsorshipOverview so
                JOIN `Conference` c ON c.conference_id = so.conference_id
                WHERE so.conference_id = :conferenceId
                  AND c.chair_id = :chairId
                ORDER BY so.status, so.contract_date DESC
                """;

        return jdbc.query(sql, Map.of("conferenceId", conferenceId, "chairId", chairId), SPONSORSHIP_OVERVIEW_MAPPER);
    }

    public List<SponsorshipOverviewDto> findApplicationsBySponsor(int sponsorId) {
        String sql = """
                SELECT so.sponsorship_id, so.sponsor_id, so.sponsor_name, so.status,
                       so.contract_date, so.offered_amount, so.contact_name, so.contact_email, so.notes,
                       so.package_id, so.package_type, so.package_cost, so.has_naming_rights,
                       so.conference_id, so.conference_name,
                       so.assigned_track_id, so.assigned_track_name, so.award_title,
                       (SELECT GROUP_CONCAT(t.name ORDER BY t.name SEPARATOR '||')
                        FROM `SponsorshipPreferredTrack` pt
                        JOIN `Track` t ON t.track_id = pt.track_id
                        WHERE pt.sponsorship_id = so.sponsorship_id) AS preferred_tracks
                FROM SponsorshipOverview so
                WHERE so.sponsor_id = :sponsorId
                ORDER BY so.contract_date DESC, so.sponsorship_id DESC
                """;

        return jdbc.query(sql, Map.of("sponsorId", sponsorId), SPONSORSHIP_OVERVIEW_MAPPER);
    }

    public Optional<SponsorshipOverviewDto> findApplicationById(int sponsorshipId) {
        String sql = """
                SELECT so.sponsorship_id, so.sponsor_id, so.sponsor_name, so.status,
                       so.contract_date, so.offered_amount, so.contact_name, so.contact_email, so.notes,
                       so.package_id, so.package_type, so.package_cost, so.has_naming_rights,
                       so.conference_id, so.conference_name,
                       so.assigned_track_id, so.assigned_track_name, so.award_title,
                       (SELECT GROUP_CONCAT(t.name ORDER BY t.name SEPARATOR '||')
                        FROM `SponsorshipPreferredTrack` pt
                        JOIN `Track` t ON t.track_id = pt.track_id
                        WHERE pt.sponsorship_id = so.sponsorship_id) AS preferred_tracks
                FROM SponsorshipOverview so
                WHERE so.sponsorship_id = :sponsorshipId
                """;

        return jdbc.query(sql, Map.of("sponsorshipId", sponsorshipId), SPONSORSHIP_OVERVIEW_MAPPER)
                .stream()
                .findFirst();
    }

    public SponsorPortfolioSummaryDto findSponsorPortfolioSummary(int sponsorId) {
        String sql = """
                SELECT COALESCE(SUM(so.offered_amount), 0) AS total_pledged,
                       COUNT(CASE WHEN so.status = 'Approved' THEN 1 END) AS approved_packages,
                       COUNT(CASE WHEN so.status = 'Pending' THEN 1 END) AS pending_decisions,
                       COUNT(CASE WHEN so.status = 'Approved'
                                   AND EXISTS (SELECT 1
                                               FROM `Includes` i
                                               JOIN `Benefit` b ON b.benefit_id = i.benefit_id
                                               WHERE i.package_id = so.package_id
                                                 AND b.category = 'Booth')
                                  THEN 1 END) AS confirmed_booths
                FROM SponsorshipOverview so
                WHERE so.sponsor_id = :sponsorId
                  AND so.status <> 'Rejected'
                """;

        return jdbc.queryForObject(sql, Map.of("sponsorId", sponsorId), (rs, rowNum) ->
                new SponsorPortfolioSummaryDto(
                        rs.getBigDecimal("total_pledged"),
                        rs.getInt("approved_packages"),
                        rs.getInt("pending_decisions"),
                        rs.getInt("confirmed_booths")
                ));
    }


    // Chair Decision & Track Allocation

    public List<TrackOptionDto> findTrackOptionsForDecision(int sponsorshipId) {
        String sql = """
                SELECT t.track_id, t.name,
                       EXISTS (SELECT 1
                               FROM SponsorshipOverview o
                               WHERE o.assigned_track_id = t.track_id
                                 AND o.status = 'Approved'
                                 AND o.has_naming_rights
                                 AND o.sponsorship_id <> so.sponsorship_id) AS naming_taken
                FROM SponsorshipOverview so
                JOIN `Track` t ON t.conference_id = so.conference_id
                WHERE so.sponsorship_id = :sponsorshipId
                  AND (NOT so.has_naming_rights
                       OR t.track_id IN (SELECT pt.track_id
                                         FROM `SponsorshipPreferredTrack` pt
                                         WHERE pt.sponsorship_id = so.sponsorship_id))
                ORDER BY t.name
                """;

        return jdbc.query(sql, Map.of("sponsorshipId", sponsorshipId), (rs, rowNum) ->
                new TrackOptionDto(
                        rs.getInt("track_id"),
                        rs.getString("name"),
                        rs.getBoolean("naming_taken")
                ));
    }

    public int approveSponsorship(int sponsorshipId, int trackId, int chairId) {
        // Trigger check_sponsorship_approval validates track belongs to conference & naming rights uniqueness
        String sql = """
                UPDATE `Sponsorship` s
                JOIN `Sponsorship_Package` sp ON sp.package_id = s.package_id
                JOIN `Conference` c ON c.conference_id = sp.conference_id
                SET s.status = 'Approved',
                    s.assigned_track_id = :trackId,
                    s.contract_date = CURDATE()
                WHERE s.sponsorship_id = :sponsorshipId
                  AND s.status = 'Pending'
                  AND c.chair_id = :chairId
                """;

        return jdbc.update(sql, Map.of(
                "sponsorshipId", sponsorshipId,
                "trackId", trackId,
                "chairId", chairId
        ));
    }

    public int rejectSponsorship(int sponsorshipId, int chairId) {
        String sql = """
                UPDATE `Sponsorship` s
                JOIN `Sponsorship_Package` sp ON sp.package_id = s.package_id
                JOIN `Conference` c ON c.conference_id = sp.conference_id
                SET s.status = 'Rejected'
                WHERE s.sponsorship_id = :sponsorshipId
                  AND s.status = 'Pending'
                  AND c.chair_id = :chairId
                """;

        return jdbc.update(sql, Map.of("sponsorshipId", sponsorshipId, "chairId", chairId));
    }

    public boolean hasFundedAwards(int sponsorshipId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM `Funds` WHERE sponsorship_id = :sponsorshipId",
                Map.of("sponsorshipId", sponsorshipId),
                Integer.class
        );
        return count != null && count > 0;
    }

    public int reassignSponsorshipTrack(int sponsorshipId, int newTrackId, int chairId) {
        // Trigger check_sponsorship_approval also runs on track reassignment
        String sql = """
                UPDATE `Sponsorship` s
                JOIN `Sponsorship_Package` sp ON sp.package_id = s.package_id
                JOIN `Conference` c ON c.conference_id = sp.conference_id
                SET s.assigned_track_id = :newTrackId
                WHERE s.sponsorship_id = :sponsorshipId
                  AND s.status = 'Approved'
                  AND c.chair_id = :chairId
                """;

        return jdbc.update(sql, Map.of(
                "sponsorshipId", sponsorshipId,
                "newTrackId", newTrackId,
                "chairId", chairId
        ));
    }


    // Row Mappers

    private static final RowMapper<PackageCatalogDto> PACKAGE_CATALOG_MAPPER = (rs, rowNum) -> {
        Date start = rs.getDate("start_date");
        Date end = rs.getDate("end_date");
        return new PackageCatalogDto(
                rs.getInt("package_id"),
                rs.getString("package_type"),
                rs.getString("description"),
                rs.getBigDecimal("package_cost"),
                rs.getInt("conference_id"),
                rs.getString("conference_name"),
                start != null ? start.toLocalDate() : null,
                end != null ? end.toLocalDate() : null,
                rs.getBoolean("has_naming_rights"),
                rs.getString("benefits"),
                rs.getInt("approved_sponsors"),
                getNullableInt(rs, "spots_remaining")
        );
    };

    private static final RowMapper<SponsorshipOverviewDto> SPONSORSHIP_OVERVIEW_MAPPER = (rs, rowNum) -> {
        Date contractDate = rs.getDate("contract_date");
        String preferredRaw = rs.getString("preferred_tracks");
        List<String> preferredTracks = (preferredRaw == null || preferredRaw.isBlank())
                ? Collections.emptyList()
                : Arrays.asList(preferredRaw.split("\\|\\|"));

        return new SponsorshipOverviewDto(
                rs.getInt("sponsorship_id"),
                rs.getInt("sponsor_id"),
                rs.getString("sponsor_name"),
                rs.getString("status"),
                contractDate != null ? contractDate.toLocalDate() : null,
                rs.getBigDecimal("offered_amount"),
                rs.getString("contact_name"),
                rs.getString("contact_email"),
                rs.getString("notes"),
                rs.getInt("package_id"),
                rs.getString("package_type"),
                rs.getBigDecimal("package_cost"),
                rs.getBoolean("has_naming_rights"),
                rs.getInt("conference_id"),
                rs.getString("conference_name"),
                getNullableInt(rs, "assigned_track_id"),
                rs.getString("assigned_track_name"),
                rs.getString("award_title"),
                preferredTracks
        );
    };

    private static Integer getNullableInt(ResultSet rs, String column) throws SQLException {
        Object val = rs.getObject(column);
        return (val instanceof Number n) ? n.intValue() : null;
    }

}
