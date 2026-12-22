-- A final review can be submitted only after the paper's submission deadline: until then the authors may
-- still upload new versions and reviewers cannot open the manuscript (they get only its latest version).
-- Replaces check_review_deadline from 03_triggers.sql; its review-deadline rule is kept unchanged
-- (submission_date becomes NULL after the review deadline). Idempotent.

DROP TRIGGER IF EXISTS check_review_deadline;

DELIMITER //

CREATE TRIGGER check_review_deadline
    BEFORE INSERT
    ON `Review`
    FOR EACH ROW
BEGIN
    IF EXISTS (SELECT 1
               FROM `Paper` p
                        JOIN `Track` t ON t.track_id = p.track_id
                        JOIN `Conference` c ON c.conference_id = t.conference_id
               WHERE p.paper_id = NEW.paper_id
                 AND NEW.submission_date <= c.submission_deadline) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Reviews can be submitted only after the submission deadline.';
    END IF;
    SET NEW.submission_date = CASE
                                  WHEN EXISTS (SELECT 1
                                               FROM `Paper` p
                                                        JOIN `Track` t ON t.track_id = p.track_id
                                                        JOIN `Conference` c ON c.conference_id = t.conference_id
                                               WHERE p.paper_id = NEW.paper_id
                                                 AND c.review_deadline IS NOT NULL
                                                 AND NEW.submission_date > c.review_deadline) THEN NULL
                                  ELSE NEW.submission_date
        END;
END//

DELIMITER ;
