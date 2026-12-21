USE convene_db;

CREATE TABLE ResearchArea (
    area_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    description TEXT
);

ALTER TABLE Conference
    ADD COLUMN area_id INT INVISIBLE,
    ADD COLUMN approval_status ENUM('Pending Approval','Approved','Rejected') NOT NULL DEFAULT 'Approved' INVISIBLE,
    ADD COLUMN requested_at DATETIME DEFAULT CURRENT_TIMESTAMP INVISIBLE,
    ADD FOREIGN KEY (area_id) REFERENCES ResearchArea(area_id);

-- Existing assignments have no known start time.
ALTER TABLE Assigned ADD COLUMN assigned_at DATETIME NULL DEFAULT NULL INVISIBLE;
ALTER TABLE Assigned MODIFY COLUMN assigned_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP INVISIBLE;

CREATE OR REPLACE VIEW OpenConferences AS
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
WHERE c.submission_deadline > NOW() AND c.approval_status = 'Approved';

CREATE TRIGGER require_published_conference BEFORE INSERT ON Paper
FOR EACH ROW
SET NEW.track_id = IF(EXISTS (
    SELECT 1 FROM Track t JOIN Conference c USING (conference_id)
    WHERE t.track_id = NEW.track_id AND c.approval_status = 'Approved'
), NEW.track_id, NULL);
