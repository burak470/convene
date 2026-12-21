USE convene_db;

CREATE TRIGGER check_bid_eligibility
    BEFORE INSERT
    ON `Bids`
    FOR EACH ROW
    SET NEW.paper_id = CASE
                           WHEN EXISTS (SELECT 1
                                        FROM `Writes` w
                                        WHERE w.author_id = NEW.reviewer_id
                                          AND w.paper_id = NEW.paper_id) THEN NULL
                           WHEN NOT EXISTS (SELECT 1
                                            FROM `Paper` p
                                                     JOIN `Track` t ON t.track_id = p.track_id
                                                     JOIN `Serves_On` so ON so.conference_id = t.conference_id
                                                AND so.reviewer_id = NEW.reviewer_id
                                            WHERE p.paper_id = NEW.paper_id) THEN NULL
                           ELSE NEW.paper_id
        END;

CREATE TRIGGER check_assignment
    BEFORE INSERT
    ON `Assigned`
    FOR EACH ROW
    SET NEW.reviewer_id = CASE
                              WHEN EXISTS (SELECT 1
                                           FROM ReviewerConflicts rc
                                           WHERE rc.reviewer_id = NEW.reviewer_id
                                             AND rc.paper_id = NEW.paper_id) THEN NULL
                              WHEN (SELECT COUNT(*)
                                    FROM `Assigned` a
                                    WHERE a.reviewer_id = NEW.reviewer_id) >= 5 THEN NULL
                              ELSE NEW.reviewer_id
        END;

CREATE TRIGGER check_review_deadline
    BEFORE INSERT
    ON `Review`
    FOR EACH ROW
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

CREATE TRIGGER check_paper_submission
    BEFORE INSERT
    ON `Paper`
    FOR EACH ROW
    SET NEW.track_id = CASE
                           WHEN EXISTS (SELECT 1
                                        FROM `Track` t
                                                 JOIN `Conference` c ON c.conference_id = t.conference_id
                                        WHERE t.track_id = NEW.track_id
                                          AND NOW() > c.submission_deadline) THEN NULL
                           ELSE NEW.track_id
        END;

CREATE TRIGGER check_version_upload
    BEFORE INSERT
    ON `PaperVersion`
    FOR EACH ROW
    SET NEW.submitted_at = CASE
                               WHEN NEW.version_no = 1 THEN NEW.submitted_at
                               WHEN EXISTS (SELECT 1
                                            FROM `Paper` p
                                                     JOIN `Track` t ON t.track_id = p.track_id
                                                     JOIN `Conference` c ON c.conference_id = t.conference_id
                                            WHERE p.paper_id = NEW.paper_id
                                              AND (
                                                (p.status = 'Submitted' AND NEW.submitted_at <= c.submission_deadline)
                                                    OR p.status = 'Accepted')) THEN NEW.submitted_at
                               ELSE NULL
        END;

CREATE TRIGGER check_author_quota
    BEFORE INSERT
    ON `Writes`
    FOR EACH ROW
    SET NEW.author_id = CASE
                            WHEN (SELECT COUNT(*)
                                  FROM `Writes` w
                                           JOIN `Paper` p ON p.paper_id = w.paper_id
                                           JOIN `Track` t ON t.track_id = p.track_id
                                  WHERE w.author_id = NEW.author_id
                                    AND t.conference_id = (SELECT t2.conference_id
                                                           FROM `Paper` p2
                                                                    JOIN `Track` t2 ON t2.track_id = p2.track_id
                                                           WHERE p2.paper_id = NEW.paper_id)) >= 5 THEN NULL
                            ELSE NEW.author_id
        END;

CREATE TRIGGER check_sponsorship_application
    BEFORE INSERT
    ON `Sponsorship`
    FOR EACH ROW
    SET NEW.package_id = CASE
                             WHEN EXISTS (SELECT 1
                                          FROM `Sponsorship_Package` sp
                                                   JOIN `Conference` c ON c.conference_id = sp.conference_id
                                          WHERE sp.package_id = NEW.package_id
                                            AND (NEW.offered_amount < sp.package_cost
                                              OR c.end_date < CURDATE())) THEN NULL
                             ELSE NEW.package_id
        END;

CREATE TRIGGER check_sponsorship_approval
    BEFORE UPDATE
    ON `Sponsorship`
    FOR EACH ROW
    SET NEW.status = CASE
                         WHEN NEW.status <> 'Approved' THEN NEW.status
                         WHEN NEW.assigned_track_id IS NULL THEN NULL
                         WHEN NOT EXISTS (SELECT 1
                                          FROM `Track` t
                                                   JOIN `Sponsorship_Package` sp ON sp.conference_id = t.conference_id
                                          WHERE t.track_id = NEW.assigned_track_id
                                            AND sp.package_id = NEW.package_id) THEN NULL
                         WHEN EXISTS (SELECT 1
                                      FROM `Includes` i
                                               JOIN `Benefit` b ON b.benefit_id = i.benefit_id
                                      WHERE i.package_id = NEW.package_id
                                        AND b.category = 'Naming Rights')
                             AND EXISTS (SELECT 1
                                         FROM `Sponsorship` s
                                                  JOIN `Includes` i ON i.package_id = s.package_id
                                                  JOIN `Benefit` b ON b.benefit_id = i.benefit_id
                                         WHERE s.sponsorship_id <> NEW.sponsorship_id
                                           AND s.assigned_track_id = NEW.assigned_track_id
                                           AND s.status = 'Approved'
                                           AND b.category = 'Naming Rights') THEN NULL
                         ELSE NEW.status
        END;

CREATE TRIGGER check_award_per_track
    BEFORE INSERT
    ON `Award`
    FOR EACH ROW
    SET NEW.paper_id = CASE
                           WHEN NOT EXISTS (SELECT 1
                                            FROM `Paper` p
                                                     JOIN `Track` t ON t.track_id = p.track_id
                                            WHERE p.paper_id = NEW.paper_id
                                              AND t.conference_id = NEW.conference_id
                                              AND p.status = 'Accepted') THEN NULL
                           WHEN EXISTS (SELECT 1
                                        FROM `Award` a
                                                 JOIN `Paper` p ON p.paper_id = a.paper_id
                                        WHERE p.track_id = (SELECT p2.track_id
                                                            FROM `Paper` p2
                                                            WHERE p2.paper_id = NEW.paper_id)) THEN NULL
                           ELSE NEW.paper_id
        END;

DELIMITER //

CREATE TRIGGER check_paper_decision
    BEFORE UPDATE
    ON `Paper`
    FOR EACH ROW
BEGIN
    DECLARE v_assigned_count INT DEFAULT 0;
    DECLARE v_review_count INT DEFAULT 0;

    IF NEW.status IN ('Accepted', 'Rejected') AND NEW.status <> OLD.status THEN
        IF EXISTS (SELECT 1
                   FROM `Writes` w
                   WHERE w.paper_id = NEW.paper_id
                     AND w.author_id = NEW.decision_chair_id) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Chair cannot make a decision on their own paper.';
        END IF;

        SELECT COUNT(*) INTO v_assigned_count FROM `Assigned` WHERE paper_id = NEW.paper_id;
        SELECT COUNT(*) INTO v_review_count FROM `Review` WHERE paper_id = NEW.paper_id;

        IF v_assigned_count = 0 OR v_review_count < v_assigned_count THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'All assigned reviewers must complete their reviews before a decision can be made.';
        END IF;
    END IF;
END//

CREATE TRIGGER check_session_overlap_insert
    BEFORE INSERT
    ON `Session`
    FOR EACH ROW
BEGIN
    IF EXISTS (SELECT 1
               FROM `Session` s
               WHERE s.venue_id = NEW.venue_id
                 AND NEW.start_time < s.end_time
                 AND NEW.end_time > s.start_time) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Venue is already booked for an overlapping time slot.';
    END IF;
END//

CREATE TRIGGER check_session_overlap_update
    BEFORE UPDATE
    ON `Session`
    FOR EACH ROW
BEGIN
    IF EXISTS (SELECT 1
               FROM `Session` s
               WHERE s.venue_id = NEW.venue_id
                 AND s.session_id <> NEW.session_id
                 AND NEW.start_time < s.end_time
                 AND NEW.end_time > s.start_time) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Venue is already booked for an overlapping time slot.';
    END IF;
END//

DELIMITER ;
