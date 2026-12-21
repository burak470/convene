SET NAMES utf8mb4;
USE convene_db;

-- 1. Extend Review_Criterion with integer score bounds [min_score, max_score]
SET @rc_min_ddl = IF(EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'Review_Criterion'
      AND column_name = 'min_score'
), 'SELECT 1', 'ALTER TABLE `Review_Criterion`
    ADD COLUMN `min_score` INT NOT NULL DEFAULT 1,
    ADD COLUMN `max_score` INT NOT NULL DEFAULT 10,
    ADD CONSTRAINT `chk_review_criterion_range` CHECK (`min_score` >= 0 AND `max_score` > `min_score` AND `max_score` <= 100)');
PREPARE rc_min_ddl FROM @rc_min_ddl;
EXECUTE rc_min_ddl;
DEALLOCATE PREPARE rc_min_ddl;

ALTER TABLE `Review_Criterion`
    ALTER COLUMN `min_score` SET DEFAULT 1,
    ALTER COLUMN `max_score` SET DEFAULT 10;

-- 2. Per-criterion integer scores for submitted reviews
CREATE TABLE IF NOT EXISTS `Review_Criterion_Score`
(
    `review_id`    INT NOT NULL,
    `criterion_id` INT NOT NULL,
    `score`        INT NOT NULL,
    PRIMARY KEY (`review_id`, `criterion_id`),
    FOREIGN KEY (`review_id`) REFERENCES `Review` (`review_id`) ON DELETE CASCADE,
    FOREIGN KEY (`criterion_id`) REFERENCES `Review_Criterion` (`criterion_id`) ON DELETE CASCADE
);

-- 3. Per-criterion integer scores for saved review drafts
CREATE TABLE IF NOT EXISTS `ReviewDraft_Criterion_Score`
(
    `paper_id`     INT NOT NULL,
    `reviewer_id`  INT NOT NULL,
    `criterion_id` INT NOT NULL,
    `score`        INT NOT NULL,
    PRIMARY KEY (`paper_id`, `reviewer_id`, `criterion_id`),
    FOREIGN KEY (`paper_id`, `reviewer_id`) REFERENCES `ReviewDraft` (`paper_id`, `reviewer_id`) ON DELETE CASCADE,
    FOREIGN KEY (`criterion_id`) REFERENCES `Review_Criterion` (`criterion_id`) ON DELETE CASCADE
);

-- 4. Triggers enforcing criterion belongs to the paper's conference and score is within [min_score, max_score]
DROP TRIGGER IF EXISTS check_review_criterion_score_insert;
DROP TRIGGER IF EXISTS check_review_criterion_score_update;
DROP TRIGGER IF EXISTS check_draft_criterion_score_insert;
DROP TRIGGER IF EXISTS check_draft_criterion_score_update;

DELIMITER //

CREATE TRIGGER check_review_criterion_score_insert
    BEFORE INSERT
    ON `Review_Criterion_Score`
    FOR EACH ROW
BEGIN
    IF NOT EXISTS (SELECT 1
                   FROM `Review` r
                            JOIN `Paper` p ON p.paper_id = r.paper_id
                            JOIN `Track` t ON t.track_id = p.track_id
                            JOIN `Review_Criterion` rc ON rc.criterion_id = NEW.criterion_id
                   WHERE r.review_id = NEW.review_id
                     AND rc.conference_id = t.conference_id
                     AND NEW.score BETWEEN rc.min_score AND rc.max_score) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Criterion score is outside the conference criterion range or belongs to another conference.';
    END IF;
END//

CREATE TRIGGER check_review_criterion_score_update
    BEFORE UPDATE
    ON `Review_Criterion_Score`
    FOR EACH ROW
BEGIN
    IF NOT EXISTS (SELECT 1
                   FROM `Review` r
                            JOIN `Paper` p ON p.paper_id = r.paper_id
                            JOIN `Track` t ON t.track_id = p.track_id
                            JOIN `Review_Criterion` rc ON rc.criterion_id = NEW.criterion_id
                   WHERE r.review_id = NEW.review_id
                     AND rc.conference_id = t.conference_id
                     AND NEW.score BETWEEN rc.min_score AND rc.max_score) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Criterion score is outside the conference criterion range or belongs to another conference.';
    END IF;
END//

CREATE TRIGGER check_draft_criterion_score_insert
    BEFORE INSERT
    ON `ReviewDraft_Criterion_Score`
    FOR EACH ROW
BEGIN
    IF NOT EXISTS (SELECT 1
                   FROM `Paper` p
                            JOIN `Track` t ON t.track_id = p.track_id
                            JOIN `Review_Criterion` rc ON rc.criterion_id = NEW.criterion_id
                   WHERE p.paper_id = NEW.paper_id
                     AND rc.conference_id = t.conference_id
                     AND NEW.score BETWEEN rc.min_score AND rc.max_score) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Draft criterion score is outside the conference criterion range or belongs to another conference.';
    END IF;
END//

CREATE TRIGGER check_draft_criterion_score_update
    BEFORE UPDATE
    ON `ReviewDraft_Criterion_Score`
    FOR EACH ROW
BEGIN
    IF NOT EXISTS (SELECT 1
                   FROM `Paper` p
                            JOIN `Track` t ON t.track_id = p.track_id
                            JOIN `Review_Criterion` rc ON rc.criterion_id = NEW.criterion_id
                   WHERE p.paper_id = NEW.paper_id
                     AND rc.conference_id = t.conference_id
                     AND NEW.score BETWEEN rc.min_score AND rc.max_score) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Draft criterion score is outside the conference criterion range or belongs to another conference.';
    END IF;
END//

DELIMITER ;

-- 5. Backfill default 1-10 criteria for seeded conferences that do not yet have Review_Criterion rows
INSERT IGNORE INTO `Review_Criterion` (`conference_id`, `name`, `min_score`, `max_score`)
SELECT c.conference_id, def.name, 1, 10
FROM `Conference` c
         CROSS JOIN (SELECT 'Originality & Novelty' AS name
                     UNION ALL
                     SELECT 'Technical Quality & Rigor'
                     UNION ALL
                     SELECT 'Empirical Evaluation'
                     UNION ALL
                     SELECT 'Clarity & Style') def
WHERE NOT EXISTS (SELECT 1
                  FROM `Review_Criterion` existing
                  WHERE existing.conference_id = c.conference_id);

-- 6. Backfill Review_Criterion_Score for existing seeded Review rows on the 1-10 scale
INSERT IGNORE INTO `Review_Criterion_Score` (`review_id`, `criterion_id`, `score`)
SELECT r.review_id,
       rc.criterion_id,
       CASE
           WHEN r.originality_score IS NOT NULL THEN LEAST(10, r.originality_score * 2)
           ELSE LEAST(10, GREATEST(1, CEIL(r.score)))
       END
FROM `Review` r
         JOIN `Paper` p ON p.paper_id = r.paper_id
         JOIN `Track` t ON t.track_id = p.track_id
         JOIN `Review_Criterion` rc ON rc.conference_id = t.conference_id AND rc.name = 'Originality & Novelty'
WHERE r.score IS NOT NULL;

INSERT IGNORE INTO `Review_Criterion_Score` (`review_id`, `criterion_id`, `score`)
SELECT r.review_id,
       rc.criterion_id,
       CASE
           WHEN r.technical_quality_score IS NOT NULL THEN LEAST(10, r.technical_quality_score * 2)
           ELSE LEAST(10, GREATEST(1, ROUND(r.score)))
       END
FROM `Review` r
         JOIN `Paper` p ON p.paper_id = r.paper_id
         JOIN `Track` t ON t.track_id = p.track_id
         JOIN `Review_Criterion` rc ON rc.conference_id = t.conference_id AND rc.name = 'Technical Quality & Rigor'
WHERE r.score IS NOT NULL;

INSERT IGNORE INTO `Review_Criterion_Score` (`review_id`, `criterion_id`, `score`)
SELECT r.review_id,
       rc.criterion_id,
       CASE
           WHEN r.evaluation_score IS NOT NULL THEN LEAST(10, r.evaluation_score * 2)
           ELSE LEAST(10, GREATEST(1, FLOOR(r.score)))
       END
FROM `Review` r
         JOIN `Paper` p ON p.paper_id = r.paper_id
         JOIN `Track` t ON t.track_id = p.track_id
         JOIN `Review_Criterion` rc ON rc.conference_id = t.conference_id AND rc.name = 'Empirical Evaluation'
WHERE r.score IS NOT NULL;

INSERT IGNORE INTO `Review_Criterion_Score` (`review_id`, `criterion_id`, `score`)
SELECT r.review_id,
       rc.criterion_id,
       CASE
           WHEN r.clarity_score IS NOT NULL THEN LEAST(10, r.clarity_score * 2)
           ELSE LEAST(10, GREATEST(1, ROUND(r.score * 4) - CEIL(r.score) - ROUND(r.score) - FLOOR(r.score)))
       END
FROM `Review` r
         JOIN `Paper` p ON p.paper_id = r.paper_id
         JOIN `Track` t ON t.track_id = p.track_id
         JOIN `Review_Criterion` rc ON rc.conference_id = t.conference_id AND rc.name = 'Clarity & Style'
WHERE r.score IS NOT NULL;
