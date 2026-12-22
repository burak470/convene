USE convene_db;

CREATE OR REPLACE VIEW PaperScoreSummary AS
SELECT p.paper_id,
       p.title,
       p.status,
       t.track_id,
       t.conference_id,
       COUNT(rv.review_id)                     AS completed_review_count,
       (SELECT COUNT(*)
        FROM `Assigned` a
        WHERE a.paper_id = p.paper_id)         AS assigned_reviewer_count,
       ROUND(AVG(rv.score), 2)                 AS avg_score,
       ROUND(MAX(rv.score) - MIN(rv.score), 2) AS score_disagreement
FROM `Paper` p
         JOIN `Track` t ON t.track_id = p.track_id
         LEFT JOIN `Review` rv ON rv.paper_id = p.paper_id
GROUP BY p.paper_id, p.title, p.status, t.track_id, t.conference_id;

CREATE VIEW ReviewerConflicts AS
SELECT dc.reviewer_id,
       dc.paper_id,
       'DECLARED' AS conflict_type,
       NULL       AS coauthor_id,
       dc.reason  AS reason
FROM `DeclaresConflict` dc
UNION
SELECT w.author_id                           AS reviewer_id,
       w.paper_id,
       'OWN_PAPER'                           AS conflict_type,
       NULL                                  AS coauthor_id,
       'Reviewer is an author of this paper' AS reason
FROM `Writes` w
         JOIN `Reviewer` r ON r.user_id = w.author_id
UNION
SELECT DISTINCT w_rev.author_id                                       AS reviewer_id,
                w_target.paper_id                                     AS paper_id,
                'COAUTHOR'                                            AS conflict_type,
                w_co.author_id                                        AS coauthor_id,
                'Previous co-authorship with an author of this paper' AS reason
FROM `Writes` w_rev
         JOIN `Reviewer` r ON r.user_id = w_rev.author_id
         JOIN `Writes` w_co ON w_co.paper_id = w_rev.paper_id
    AND w_co.author_id <> w_rev.author_id
         JOIN `Writes` w_target ON w_target.author_id = w_co.author_id
    AND w_target.paper_id <> w_rev.paper_id;

CREATE VIEW ReviewerWorkload AS
SELECT r.user_id                                                                           AS reviewer_id,
       u.first_name,
       u.last_name,
       COUNT(a.paper_id)                                                                   AS assigned_count,
       COALESCE(SUM(EXISTS (SELECT 1
                            FROM `Review` rv
                            WHERE rv.paper_id = a.paper_id
                              AND rv.reviewer_id = a.reviewer_id)), 0)                     AS completed_count,
       COUNT(a.paper_id) - COALESCE(SUM(EXISTS (SELECT 1
                                                FROM `Review` rv
                                                WHERE rv.paper_id = a.paper_id
                                                  AND rv.reviewer_id = a.reviewer_id)), 0) AS pending_count
FROM `Reviewer` r
         JOIN `User` u ON u.user_id = r.user_id
         LEFT JOIN `Assigned` a ON a.reviewer_id = r.user_id
GROUP BY r.user_id, u.first_name, u.last_name;

CREATE VIEW ReviewerSuggestions AS
SELECT p.paper_id,
       p.title                                                     AS paper_title,
       t.conference_id,
       b.reviewer_id,
       u.first_name,
       u.last_name,
       b.preference,
       CASE WHEN b.preference >= 2 THEN 'eager' ELSE 'willing' END AS bid_level,
       CASE WHEN b.preference >= 2 THEN 1 ELSE 2 END               AS priority,
       wl.assigned_count                                           AS current_load
FROM `Paper` p
         JOIN `Track` t ON t.track_id = p.track_id
         JOIN `Bids` b ON b.paper_id = p.paper_id AND b.preference >= 1
         JOIN `Serves_On` so ON so.reviewer_id = b.reviewer_id AND so.conference_id = t.conference_id
         JOIN `User` u ON u.user_id = b.reviewer_id
         JOIN ReviewerWorkload wl ON wl.reviewer_id = b.reviewer_id
WHERE wl.assigned_count < 5
  AND NOT EXISTS (SELECT 1
                  FROM ReviewerConflicts rc
                  WHERE rc.reviewer_id = b.reviewer_id
                    AND rc.paper_id = p.paper_id)
  AND NOT EXISTS (SELECT 1
                  FROM `Assigned` a
                  WHERE a.reviewer_id = b.reviewer_id
                    AND a.paper_id = p.paper_id);

CREATE VIEW OpenConferences AS
SELECT c.conference_id,
       c.name                                    AS conference_name,
       c.location_city,
       c.location_country,
       c.start_date,
       c.end_date,
       c.submission_deadline,
       DATEDIFF(c.submission_deadline, NOW())    AS days_left,
       (SELECT GROUP_CONCAT(t.name ORDER BY t.name SEPARATOR ', ')
        FROM `Track` t
        WHERE t.conference_id = c.conference_id) AS topic_tags,
       (SELECT COUNT(*)
        FROM `Paper` p
                 JOIN `Track` t ON t.track_id = p.track_id
        WHERE t.conference_id = c.conference_id) AS submission_count
FROM `Conference` c
WHERE c.submission_deadline > NOW();

CREATE VIEW AuthorPaperStatus AS
SELECT w.author_id,
       w.author_order,
       p.paper_id,
       p.title,
       p.status,
       p.submission_date,
       p.decision_date,
       c.conference_id,
       c.name                                                      AS conference_name,
       c.submission_deadline,
       t.track_id,
       t.name                                                      AS track_name,
       (SELECT MAX(v.version_no)
        FROM `PaperVersion` v
        WHERE v.paper_id = p.paper_id)                             AS latest_version,
       (p.status = 'Submitted' AND NOW() <= c.submission_deadline) AS can_upload_revision,
       (p.status = 'Accepted')                                     AS can_upload_camera_ready
FROM `Writes` w
         JOIN `Paper` p ON p.paper_id = w.paper_id
         JOIN `Track` t ON t.track_id = p.track_id
         JOIN `Conference` c ON c.conference_id = t.conference_id;

CREATE VIEW AuthorVisibleReviews AS
SELECT rv.paper_id,
       CONCAT('Reviewer ', ROW_NUMBER() OVER (PARTITION BY rv.paper_id ORDER BY rv.review_id)) AS reviewer_label,
       rv.originality_score,
       rv.technical_quality_score,
       rv.evaluation_score,
       rv.clarity_score,
       rv.confidence,
       rv.recommendation,
       rv.score,
       rv.comments,
       rv.submission_date
FROM `Review` rv
         JOIN `Paper` p ON p.paper_id = rv.paper_id
WHERE p.status IN ('Accepted', 'Rejected', 'Removed');

CREATE VIEW PackageCatalog AS
SELECT sp.package_id,
       sp.package_type,
       sp.description,
       sp.package_cost,
       c.conference_id,
       c.name                                      AS conference_name,
       c.start_date,
       c.end_date,
       EXISTS (SELECT 1
               FROM `Includes` i
                        JOIN `Benefit` b ON b.benefit_id = i.benefit_id
               WHERE i.package_id = sp.package_id
                 AND b.category = 'Naming Rights') AS has_naming_rights,
       (SELECT GROUP_CONCAT(b.name ORDER BY b.name SEPARATOR ', ')
        FROM `Includes` i
                 JOIN `Benefit` b ON b.benefit_id = i.benefit_id
        WHERE i.package_id = sp.package_id)        AS benefits,
       (SELECT COUNT(*)
        FROM `Sponsorship` s
        WHERE s.package_id = sp.package_id
          AND s.status = 'Approved')               AS approved_sponsors,
       CASE
           WHEN EXISTS (SELECT 1
                        FROM `Includes` i
                                 JOIN `Benefit` b ON b.benefit_id = i.benefit_id
                        WHERE i.package_id = sp.package_id
                          AND b.category = 'Naming Rights')
               THEN (SELECT COUNT(*)
                     FROM `Track` t
                     WHERE t.conference_id = sp.conference_id
                       AND NOT EXISTS (SELECT 1
                                       FROM `Sponsorship` s
                                                JOIN `Includes` i ON i.package_id = s.package_id
                                                JOIN `Benefit` b ON b.benefit_id = i.benefit_id
                                       WHERE s.assigned_track_id = t.track_id
                                         AND s.status = 'Approved'
                                         AND b.category = 'Naming Rights'))
           END                                     AS spots_remaining
FROM `Sponsorship_Package` sp
         JOIN `Conference` c ON c.conference_id = sp.conference_id;

CREATE VIEW SponsorshipOverview AS
SELECT s.sponsorship_id,
       s.sponsor_id,
       sr.name AS sponsor_name,
       s.status,
       s.contract_date,
       s.offered_amount,
       s.contact_name,
       s.contact_email,
       s.notes,
       pc.package_id,
       pc.package_type,
       pc.package_cost,
       pc.has_naming_rights,
       pc.conference_id,
       pc.conference_name,
       s.assigned_track_id,
       t.name  AS assigned_track_name,
       CASE
           WHEN pc.has_naming_rights AND s.status = 'Approved' AND t.track_id IS NOT NULL
               THEN CONCAT(sr.name, ' Best Paper Award in ', t.name)
           END AS award_title
FROM `Sponsorship` s
         JOIN `Sponsor` sr ON sr.sponsor_id = s.sponsor_id
         JOIN PackageCatalog pc ON pc.package_id = s.package_id
         LEFT JOIN `Track` t ON t.track_id = s.assigned_track_id;