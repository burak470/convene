-- A session must take place on its conference's own days (start_date .. end_date).
-- Replaces the session triggers from 03_triggers.sql: the venue double-booking rule is kept
-- unchanged and the date rule is added. Idempotent, so it can be applied to an existing database.

DROP TRIGGER IF EXISTS check_session_overlap_insert;
DROP TRIGGER IF EXISTS check_session_overlap_update;

DELIMITER //

CREATE TRIGGER check_session_overlap_insert
    BEFORE INSERT
    ON `Session`
    FOR EACH ROW
BEGIN
    IF NOT EXISTS (SELECT 1
                   FROM `Conference` c
                   WHERE c.conference_id = NEW.conference_id
                     AND DATE(NEW.start_time) >= c.start_date
                     AND DATE(NEW.end_time) <= c.end_date) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Session must take place within the conference dates.';
    END IF;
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
    IF NOT EXISTS (SELECT 1
                   FROM `Conference` c
                   WHERE c.conference_id = NEW.conference_id
                     AND DATE(NEW.start_time) >= c.start_date
                     AND DATE(NEW.end_time) <= c.end_date) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Session must take place within the conference dates.';
    END IF;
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
