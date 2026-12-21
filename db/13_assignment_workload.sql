USE convene_db;

-- ReviewerSuggestions counts the workload the same way trigger check_assignment does
-- (10_conference_settings.sql): per conference, against Conference.max_papers_per_reviewer.
-- The columns are unchanged; current_load is now the reviewer's load in the paper's conference.
-- Safe to run again on an existing database.
CREATE OR REPLACE VIEW ReviewerSuggestions AS
SELECT p.paper_id,
       p.title                                                     AS paper_title,
       t.conference_id,
       b.reviewer_id,
       u.first_name,
       u.last_name,
       b.preference,
       CASE WHEN b.preference >= 2 THEN 'eager' ELSE 'willing' END AS bid_level,
       CASE WHEN b.preference >= 2 THEN 1 ELSE 2 END               AS priority,
       (SELECT COUNT(*)
        FROM `Assigned` a2
                 JOIN `Paper` p2 ON p2.paper_id = a2.paper_id
                 JOIN `Track` t2 ON t2.track_id = p2.track_id
        WHERE a2.reviewer_id = b.reviewer_id
          AND t2.conference_id = t.conference_id)                  AS current_load
FROM `Paper` p
         JOIN `Track` t ON t.track_id = p.track_id
         JOIN `Conference` c ON c.conference_id = t.conference_id
         JOIN `Bids` b ON b.paper_id = p.paper_id AND b.preference >= 1
         JOIN `Serves_On` so ON so.reviewer_id = b.reviewer_id AND so.conference_id = t.conference_id
         JOIN `User` u ON u.user_id = b.reviewer_id
WHERE (SELECT COUNT(*)
       FROM `Assigned` a2
                JOIN `Paper` p2 ON p2.paper_id = a2.paper_id
                JOIN `Track` t2 ON t2.track_id = p2.track_id
       WHERE a2.reviewer_id = b.reviewer_id
         AND t2.conference_id = t.conference_id) < c.max_papers_per_reviewer
  AND NOT EXISTS (SELECT 1
                  FROM ReviewerConflicts rc
                  WHERE rc.reviewer_id = b.reviewer_id
                    AND rc.paper_id = p.paper_id)
  AND NOT EXISTS (SELECT 1
                  FROM `Assigned` a
                  WHERE a.reviewer_id = b.reviewer_id
                    AND a.paper_id = p.paper_id);
