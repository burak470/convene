USE convene_db;

-- Conflict of interest of the conference chair (requirement 2c: "Chair accepts or rejects papers,
-- except their own"). A conference has one chair, so a paper the chair wrote is handed to an
-- administrator: the administrator assigns its reviewers and makes its decision, and the chair
-- does neither. Safe to run again on an existing database.

-- Who acted in place of the chair. Both columns are INVISIBLE so positional inserts keep working.
SET @coi_ddl = IF(EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE()
      AND table_name = 'Paper' AND column_name = 'decided_by_admin_id'
), 'SELECT 1', 'ALTER TABLE `Paper`
    ADD COLUMN `decided_by_admin_id` INT NULL INVISIBLE,
    ADD CONSTRAINT `fk_paper_decided_by_admin` FOREIGN KEY (`decided_by_admin_id`)
        REFERENCES `User` (`user_id`) ON DELETE SET NULL');
PREPARE coi_ddl FROM @coi_ddl;
EXECUTE coi_ddl;
DEALLOCATE PREPARE coi_ddl;

SET @coi_ddl = IF(EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE()
      AND table_name = 'Assigned' AND column_name = 'assigned_by_admin_id'
), 'SELECT 1', 'ALTER TABLE `Assigned`
    ADD COLUMN `assigned_by_admin_id` INT NULL INVISIBLE,
    ADD CONSTRAINT `fk_assigned_by_admin` FOREIGN KEY (`assigned_by_admin_id`)
        REFERENCES `User` (`user_id`) ON DELETE SET NULL');
PREPARE coi_ddl FROM @coi_ddl;
EXECUTE coi_ddl;
DEALLOCATE PREPARE coi_ddl;

-- Papers with the chair of their own conference among the authors.
CREATE OR REPLACE VIEW ChairAuthoredPapers AS
SELECT p.paper_id,
       p.title,
       p.status,
       t.track_id,
       t.name AS track_name,
       c.conference_id,
       c.name AS conference_name,
       c.chair_id
FROM `Paper` p
         JOIN `Track` t ON t.track_id = p.track_id
         JOIN `Conference` c ON c.conference_id = t.conference_id
WHERE EXISTS (SELECT 1
              FROM `Writes` w
              WHERE w.paper_id = p.paper_id
                AND w.author_id = c.chair_id);

-- Same rules as 10_conference_settings.sql (conflicts of interest, per-conference workload), plus:
-- the chair cannot assign reviewers to a paper they wrote, and an assignment made in their place
-- must come from an administrator who is not an author of the paper.
DROP TRIGGER IF EXISTS check_assignment;
CREATE TRIGGER check_assignment BEFORE INSERT ON `Assigned` FOR EACH ROW
SET NEW.reviewer_id = IF(EXISTS (
    SELECT 1 FROM ReviewerConflicts rc WHERE rc.reviewer_id = NEW.reviewer_id AND rc.paper_id = NEW.paper_id
) OR EXISTS (
    SELECT 1 FROM `Paper` p JOIN `Track` t USING (track_id) JOIN `Conference` c USING (conference_id)
    WHERE p.paper_id = NEW.paper_id AND c.max_papers_per_reviewer <= (
        SELECT COUNT(*) FROM `Assigned` a JOIN `Paper` other_p USING (paper_id) JOIN `Track` other_t USING (track_id)
        WHERE a.reviewer_id = NEW.reviewer_id AND other_t.conference_id = c.conference_id
    )
) OR (NEW.assigned_by_admin_id IS NULL AND EXISTS (
    SELECT 1 FROM `Writes` w WHERE w.paper_id = NEW.paper_id AND w.author_id = NEW.chair_id
)) OR (NEW.assigned_by_admin_id IS NOT NULL AND (
    NOT EXISTS (SELECT 1 FROM `User` u WHERE u.user_id = NEW.assigned_by_admin_id AND u.is_admin)
    OR EXISTS (SELECT 1 FROM `Writes` w WHERE w.paper_id = NEW.paper_id AND w.author_id = NEW.assigned_by_admin_id)
)), NULL, NEW.reviewer_id);

-- Decisions: the chair still cannot decide their own paper; an administrator may decide only
-- such a paper, and not one they wrote. All assigned reviews must be in, as before.
DROP TRIGGER IF EXISTS check_paper_decision;
DELIMITER //
CREATE TRIGGER check_paper_decision
    BEFORE UPDATE
    ON `Paper`
    FOR EACH ROW
BEGIN
    DECLARE v_assigned_count INT DEFAULT 0;
    DECLARE v_review_count INT DEFAULT 0;

    IF NEW.status IN ('Accepted', 'Rejected') AND NEW.status <> OLD.status THEN
        IF NEW.decided_by_admin_id IS NULL THEN
            IF EXISTS (SELECT 1
                       FROM `Writes` w
                       WHERE w.paper_id = NEW.paper_id
                         AND w.author_id = NEW.decision_chair_id) THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Chair cannot make a decision on their own paper; an administrator decides it.';
            END IF;
        ELSE
            IF NOT EXISTS (SELECT 1 FROM `User` u WHERE u.user_id = NEW.decided_by_admin_id AND u.is_admin) THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Only an administrator can decide in place of the chair.';
            END IF;
            IF EXISTS (SELECT 1
                       FROM `Writes` w
                       WHERE w.paper_id = NEW.paper_id
                         AND w.author_id = NEW.decided_by_admin_id) THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'An administrator cannot make a decision on their own paper.';
            END IF;
            IF NOT EXISTS (SELECT 1 FROM ChairAuthoredPapers cap WHERE cap.paper_id = NEW.paper_id) THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'An administrator decides only papers written by the conference chair.';
            END IF;
        END IF;

        SELECT COUNT(*) INTO v_assigned_count FROM `Assigned` WHERE paper_id = NEW.paper_id;
        SELECT COUNT(*) INTO v_review_count FROM `Review` WHERE paper_id = NEW.paper_id;

        IF v_assigned_count = 0 OR v_review_count < v_assigned_count THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'All assigned reviewers must complete their reviews before a decision can be made.';
        END IF;
    END IF;
END//
DELIMITER ;
