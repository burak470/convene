USE convene_db;

-- Keep positional inserts and pre-migration conferences compatible.
SET @settings_ddl = IF(EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE()
      AND table_name = 'Conference' AND column_name = 'camera_ready_deadline'
), 'SELECT 1', 'ALTER TABLE Conference
    ADD COLUMN camera_ready_deadline DATETIME NULL INVISIBLE,
    ADD COLUMN max_submissions_per_author INT NOT NULL DEFAULT 5 INVISIBLE,
    ADD COLUMN max_papers_per_reviewer INT NOT NULL DEFAULT 5 INVISIBLE,
    ADD CHECK (max_submissions_per_author > 0 AND max_papers_per_reviewer > 0),
    ADD CHECK (camera_ready_deadline IS NULL OR
        (camera_ready_deadline > submission_deadline AND
         (review_deadline IS NULL OR camera_ready_deadline > review_deadline) AND
         camera_ready_deadline < start_date))');
PREPARE settings_ddl FROM @settings_ddl;
EXECUTE settings_ddl;
DEALLOCATE PREPARE settings_ddl;

CREATE TABLE IF NOT EXISTS Review_Criterion (
    criterion_id INT AUTO_INCREMENT PRIMARY KEY,
    conference_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    UNIQUE (conference_id, name),
    FOREIGN KEY (conference_id) REFERENCES Conference(conference_id) ON DELETE CASCADE
);

-- Existing Serves_On rows remain accepted members without a new invitation.
CREATE TABLE IF NOT EXISTS PC_Invitation (
    conference_id INT NOT NULL,
    reviewer_id INT NOT NULL,
    status ENUM('Pending','Accepted','Declined') NOT NULL DEFAULT 'Pending',
    invited_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at DATETIME,
    PRIMARY KEY (conference_id, reviewer_id),
    FOREIGN KEY (conference_id) REFERENCES Conference(conference_id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES Reviewer(user_id) ON DELETE CASCADE
);

DROP TRIGGER IF EXISTS check_author_quota;
CREATE TRIGGER check_author_quota BEFORE INSERT ON `Writes` FOR EACH ROW
SET NEW.author_id = IF(EXISTS (
    SELECT 1 FROM Paper p JOIN Track t USING (track_id) JOIN Conference c USING (conference_id)
    WHERE p.paper_id = NEW.paper_id AND c.max_submissions_per_author <= (
        SELECT COUNT(*) FROM `Writes` w JOIN Paper other_p USING (paper_id) JOIN Track other_t USING (track_id)
        WHERE w.author_id = NEW.author_id AND other_t.conference_id = c.conference_id
    )
), NULL, NEW.author_id);

DROP TRIGGER IF EXISTS check_assignment;
CREATE TRIGGER check_assignment BEFORE INSERT ON Assigned FOR EACH ROW
SET NEW.reviewer_id = IF(EXISTS (
    SELECT 1 FROM ReviewerConflicts rc WHERE rc.reviewer_id = NEW.reviewer_id AND rc.paper_id = NEW.paper_id
) OR EXISTS (
    SELECT 1 FROM Paper p JOIN Track t USING (track_id) JOIN Conference c USING (conference_id)
    WHERE p.paper_id = NEW.paper_id AND c.max_papers_per_reviewer <= (
        SELECT COUNT(*) FROM Assigned a JOIN Paper other_p USING (paper_id) JOIN Track other_t USING (track_id)
        WHERE a.reviewer_id = NEW.reviewer_id AND other_t.conference_id = c.conference_id
    )
), NULL, NEW.reviewer_id);

DROP TRIGGER IF EXISTS check_version_upload;
CREATE TRIGGER check_version_upload BEFORE INSERT ON PaperVersion FOR EACH ROW
SET NEW.submitted_at = IF(NEW.version_no = 1 OR EXISTS (
    SELECT 1 FROM Paper p JOIN Track t USING (track_id) JOIN Conference c USING (conference_id)
    WHERE p.paper_id = NEW.paper_id AND (
        (p.status = 'Submitted' AND NEW.submitted_at <= c.submission_deadline)
        OR (p.status = 'Accepted' AND (c.camera_ready_deadline IS NULL
            OR NEW.submitted_at <= c.camera_ready_deadline))
    )
), NEW.submitted_at, NULL);

CREATE OR REPLACE VIEW AuthorPaperStatus AS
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
       c.camera_ready_deadline,
       (p.status = 'Accepted' AND (c.camera_ready_deadline IS NULL
           OR NOW() <= c.camera_ready_deadline)) AS can_upload_camera_ready
FROM `Writes` w
         JOIN `Paper` p ON p.paper_id = w.paper_id
         JOIN `Track` t ON t.track_id = p.track_id
         JOIN `Conference` c ON c.conference_id = t.conference_id;
