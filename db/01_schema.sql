USE convene_db;

CREATE TABLE IF NOT EXISTS `User` (
                                      `user_id` INT NOT NULL AUTO_INCREMENT,
                                      `first_name` VARCHAR(80) NOT NULL,
    `last_name` VARCHAR(80) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `is_admin` BOOLEAN NOT NULL DEFAULT FALSE,
    `affiliation` VARCHAR(200),
    `title` VARCHAR(100),
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `address_country` VARCHAR(100),
    `address_city` VARCHAR(100),
    `address_zip_code` VARCHAR(20),
    PRIMARY KEY (`user_id`),
    UNIQUE (`email`)
    );

CREATE TABLE IF NOT EXISTS `UserPhoneNumber` (
                                                 `user_id` INT NOT NULL,
                                                 `phone_number` VARCHAR(30) NOT NULL,
    PRIMARY KEY (`user_id`, `phone_number`),
    FOREIGN KEY (`user_id`) REFERENCES `User` (`user_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Author` (
                                        `user_id` INT NOT NULL,
                                        PRIMARY KEY (`user_id`),
    FOREIGN KEY (`user_id`) REFERENCES `User` (`user_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Reviewer` (
                                          `user_id` INT NOT NULL,
                                          PRIMARY KEY (`user_id`),
    FOREIGN KEY (`user_id`) REFERENCES `User` (`user_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `ReviewerExpertise` (
                                                   `reviewer_id` INT NOT NULL,
                                                   `expertise` VARCHAR(120) NOT NULL,
    PRIMARY KEY (`reviewer_id`, `expertise`),
    FOREIGN KEY (`reviewer_id`) REFERENCES `Reviewer` (`user_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Chair` (
                                       `user_id` INT NOT NULL,
                                       PRIMARY KEY (`user_id`),
    FOREIGN KEY (`user_id`) REFERENCES `User` (`user_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Admin` (
                                       `user_id` INT NOT NULL,
                                       PRIMARY KEY (`user_id`),
    FOREIGN KEY (`user_id`) REFERENCES `User` (`user_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Conference` (
                                            `conference_id` INT NOT NULL AUTO_INCREMENT,
                                            `name` VARCHAR(200) NOT NULL,
    `location_city` VARCHAR(100),
    `location_country` VARCHAR(100),
    `start_date` DATE NOT NULL,
    `end_date` DATE NOT NULL,
    `submission_deadline` DATETIME NOT NULL,
    `review_deadline` DATETIME,
    `registration_deadline` DATETIME,
    `attendee_count` INT NOT NULL DEFAULT 0,
    `chair_id` INT NOT NULL,
    PRIMARY KEY (`conference_id`),
    FOREIGN KEY (`chair_id`) REFERENCES `Chair` (`user_id`) ON DELETE RESTRICT,
    CHECK (`attendee_count` >= 0),
    CHECK (`end_date` >= `start_date`)
    );

CREATE TABLE IF NOT EXISTS `Track` (
                                       `track_id` INT NOT NULL AUTO_INCREMENT,
                                       `name` VARCHAR(150) NOT NULL,
    `description` TEXT,
    `conference_id` INT NOT NULL,
    PRIMARY KEY (`track_id`),
    FOREIGN KEY (`conference_id`) REFERENCES `Conference` (`conference_id`) ON DELETE RESTRICT
    );

CREATE TABLE IF NOT EXISTS `Venue` (
                                       `venue_id` INT NOT NULL AUTO_INCREMENT,
                                       `room_name` VARCHAR(100) NOT NULL,
    `capacity` INT NOT NULL,
    `building` VARCHAR(120),
    PRIMARY KEY (`venue_id`),
    CHECK (`capacity` >= 0)
    );

CREATE TABLE IF NOT EXISTS `Session` (
                                         `session_id` INT NOT NULL AUTO_INCREMENT,
                                         `title` VARCHAR(200) NOT NULL,
    `start_time` DATETIME NOT NULL,
    `end_time` DATETIME NOT NULL,
    `conference_id` INT NOT NULL,
    `venue_id` INT NOT NULL,
    PRIMARY KEY (`session_id`),
    FOREIGN KEY (`conference_id`) REFERENCES `Conference` (`conference_id`) ON DELETE RESTRICT,
    FOREIGN KEY (`venue_id`) REFERENCES `Venue` (`venue_id`) ON DELETE RESTRICT,
    CHECK (`end_time` > `start_time`)
    );

CREATE TABLE IF NOT EXISTS `Paper` (
                                       `paper_id` INT NOT NULL AUTO_INCREMENT,
                                       `title` VARCHAR(300) NOT NULL,
    `abstract` TEXT,
    `submission_date` DATETIME NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `track_id` INT NOT NULL,
    `session_id` INT,
    `decision_chair_id` INT NOT NULL,
    `decision_date` DATE,
    PRIMARY KEY (`paper_id`),
    FOREIGN KEY (`track_id`) REFERENCES `Track` (`track_id`) ON DELETE RESTRICT,
    FOREIGN KEY (`session_id`) REFERENCES `Session` (`session_id`) ON DELETE RESTRICT,
    FOREIGN KEY (`decision_chair_id`) REFERENCES `Chair` (`user_id`) ON DELETE RESTRICT
    );

CREATE TABLE IF NOT EXISTS `PaperKeyword` (
                                              `paper_id` INT NOT NULL,
                                              `keyword` VARCHAR(120) NOT NULL,
    PRIMARY KEY (`paper_id`, `keyword`),
    FOREIGN KEY (`paper_id`) REFERENCES `Paper` (`paper_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `PaperVersion` (
                                              `paper_id` INT NOT NULL,
                                              `version_no` INT NOT NULL,
                                              `file` LONGBLOB NOT NULL,
                                              `submitted_at` DATETIME NOT NULL,
                                              `revision_note` TEXT,
                                              PRIMARY KEY (`paper_id`, `version_no`),
    FOREIGN KEY (`paper_id`) REFERENCES `Paper` (`paper_id`) ON DELETE CASCADE,
    CHECK (`version_no` >= 1)
    );

CREATE TABLE IF NOT EXISTS `Writes` (
                                        `author_id` INT NOT NULL,
                                        `paper_id` INT NOT NULL,
                                        `author_order` INT NOT NULL DEFAULT 1,
                                        PRIMARY KEY (`author_id`, `paper_id`),
    FOREIGN KEY (`author_id`) REFERENCES `Author` (`user_id`) ON DELETE CASCADE,
    FOREIGN KEY (`paper_id`) REFERENCES `Paper` (`paper_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Bids` (
                                      `reviewer_id` INT NOT NULL,
                                      `paper_id` INT NOT NULL,
                                      `preference` SMALLINT NOT NULL,
                                      PRIMARY KEY (`reviewer_id`, `paper_id`),
    FOREIGN KEY (`reviewer_id`) REFERENCES `Reviewer` (`user_id`) ON DELETE CASCADE,
    FOREIGN KEY (`paper_id`) REFERENCES `Paper` (`paper_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `DeclaresConflict` (
                                                  `reviewer_id` INT NOT NULL,
                                                  `paper_id` INT NOT NULL,
                                                  `reason` TEXT,
                                                  PRIMARY KEY (`reviewer_id`, `paper_id`),
    FOREIGN KEY (`reviewer_id`) REFERENCES `Reviewer` (`user_id`) ON DELETE CASCADE,
    FOREIGN KEY (`paper_id`) REFERENCES `Paper` (`paper_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Serves_On` (
                                           `reviewer_id` INT NOT NULL,
                                           `conference_id` INT NOT NULL,
                                           PRIMARY KEY (`reviewer_id`, `conference_id`),
    FOREIGN KEY (`reviewer_id`) REFERENCES `Reviewer` (`user_id`) ON DELETE CASCADE,
    FOREIGN KEY (`conference_id`) REFERENCES `Conference` (`conference_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Assigned` (
                                          `paper_id` INT NOT NULL,
                                          `reviewer_id` INT NOT NULL,
                                          `chair_id` INT NOT NULL,
                                          PRIMARY KEY (`paper_id`, `reviewer_id`),
    FOREIGN KEY (`paper_id`) REFERENCES `Paper` (`paper_id`) ON DELETE CASCADE,
    FOREIGN KEY (`reviewer_id`) REFERENCES `Reviewer` (`user_id`) ON DELETE RESTRICT,
    FOREIGN KEY (`chair_id`) REFERENCES `Chair` (`user_id`) ON DELETE RESTRICT
    );

CREATE TABLE IF NOT EXISTS `Review` (
                                        `review_id` INT NOT NULL AUTO_INCREMENT,
                                        `comments` TEXT,
                                        `score` DECIMAL(5,2),
    `submission_date` DATETIME NOT NULL,
    `paper_id` INT NOT NULL,
    `reviewer_id` INT NOT NULL,
    `originality_score` TINYINT,
    `technical_quality_score` TINYINT,
    `evaluation_score` TINYINT,
    `clarity_score` TINYINT,
    `confidence` VARCHAR(30),
    `recommendation` VARCHAR(40),
    `confidential_comments` TEXT,
    `attachment` LONGBLOB,
    PRIMARY KEY (`review_id`),
    UNIQUE (`paper_id`, `reviewer_id`),
    FOREIGN KEY (`paper_id`, `reviewer_id`) REFERENCES `Assigned` (`paper_id`, `reviewer_id`) ON DELETE RESTRICT,
    CHECK (`originality_score` BETWEEN 1 AND 5),
    CHECK (`technical_quality_score` BETWEEN 1 AND 5),
    CHECK (`evaluation_score` BETWEEN 1 AND 5),
    CHECK (`clarity_score` BETWEEN 1 AND 5)
    );

CREATE TABLE IF NOT EXISTS `ReviewDraft` (
                                             `paper_id` INT NOT NULL,
                                             `reviewer_id` INT NOT NULL,
                                             `originality_score` INT,
                                             `technical_quality_score` INT,
                                             `evaluation_score` INT,
                                             `clarity_score` INT,
                                             `confidence` VARCHAR(30),
    `recommendation` VARCHAR(40),
    `comments` TEXT,
    `confidential_comments` TEXT,
    `attachment` LONGBLOB,
    `saved_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`paper_id`, `reviewer_id`),
    FOREIGN KEY (`paper_id`, `reviewer_id`) REFERENCES `Assigned` (`paper_id`, `reviewer_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Sponsor` (
                                         `sponsor_id` INT NOT NULL AUTO_INCREMENT,
                                         `status` VARCHAR(30) NOT NULL,
    `name` VARCHAR(200) NOT NULL,
    `organization_type` VARCHAR(100),
    `logo` VARCHAR(1024),
    `password` VARCHAR(255) NOT NULL,
    PRIMARY KEY (`sponsor_id`)
    );

CREATE TABLE IF NOT EXISTS `SponsorPhoneNumber` (
                                                    `sponsor_id` INT NOT NULL,
                                                    `phone_number` VARCHAR(30) NOT NULL,
    PRIMARY KEY (`sponsor_id`, `phone_number`),
    FOREIGN KEY (`sponsor_id`) REFERENCES `Sponsor` (`sponsor_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `SponsorEmail` (
                                              `sponsor_id` INT NOT NULL,
                                              `email` VARCHAR(254) NOT NULL,
    PRIMARY KEY (`sponsor_id`, `email`),
    FOREIGN KEY (`sponsor_id`) REFERENCES `Sponsor` (`sponsor_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Sponsorship_Package` (
                                                     `package_id` INT NOT NULL AUTO_INCREMENT,
                                                     `description` TEXT,
                                                     `package_type` VARCHAR(50) NOT NULL,
    `package_cost` DECIMAL(12,2) NOT NULL,
    `conference_id` INT NOT NULL,
    PRIMARY KEY (`package_id`),
    FOREIGN KEY (`conference_id`) REFERENCES `Conference` (`conference_id`) ON DELETE RESTRICT,
    CHECK (`package_cost` >= 0)
    );

CREATE TABLE IF NOT EXISTS `Benefit` (
                                         `benefit_id` INT NOT NULL AUTO_INCREMENT,
                                         `name` VARCHAR(120) NOT NULL,
    `description` TEXT,
    `category` VARCHAR(80),
    PRIMARY KEY (`benefit_id`)
    );

CREATE TABLE IF NOT EXISTS `Sponsorship` (
                                             `sponsorship_id` INT NOT NULL AUTO_INCREMENT,
                                             `contract_date` DATE NOT NULL,
                                             `status` VARCHAR(30) NOT NULL,
    `sponsor_id` INT NOT NULL,
    `package_id` INT NOT NULL,
    `offered_amount` DECIMAL(12,2) NOT NULL,
    `contact_name` VARCHAR(160),
    `contact_email` VARCHAR(254),
    `notes` TEXT,
    `assigned_track_id` INT,
    PRIMARY KEY (`sponsorship_id`),
    FOREIGN KEY (`sponsor_id`) REFERENCES `Sponsor` (`sponsor_id`) ON DELETE RESTRICT,
    FOREIGN KEY (`package_id`) REFERENCES `Sponsorship_Package` (`package_id`) ON DELETE RESTRICT,
    FOREIGN KEY (`assigned_track_id`) REFERENCES `Track` (`track_id`) ON DELETE SET NULL,
    CHECK (`offered_amount` >= 0)
    );

CREATE TABLE IF NOT EXISTS `Includes` (
                                          `package_id` INT NOT NULL,
                                          `benefit_id` INT NOT NULL,
                                          PRIMARY KEY (`package_id`, `benefit_id`),
    FOREIGN KEY (`package_id`) REFERENCES `Sponsorship_Package` (`package_id`) ON DELETE CASCADE,
    FOREIGN KEY (`benefit_id`) REFERENCES `Benefit` (`benefit_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `SponsorshipPreferredTrack` (
                                                           `sponsorship_id` INT NOT NULL,
                                                           `track_id` INT NOT NULL,
                                                           PRIMARY KEY (`sponsorship_id`, `track_id`),
    FOREIGN KEY (`sponsorship_id`) REFERENCES `Sponsorship` (`sponsorship_id`) ON DELETE CASCADE,
    FOREIGN KEY (`track_id`) REFERENCES `Track` (`track_id`) ON DELETE CASCADE
    );

CREATE TABLE IF NOT EXISTS `Award` (
                                       `award_id` INT NOT NULL AUTO_INCREMENT,
                                       `name` VARCHAR(160) NOT NULL,
    `award_date` DATE,
    `description` TEXT,
    `prize_amount` DECIMAL(12,2) NOT NULL,
    `conference_id` INT NOT NULL,
    `paper_id` INT NOT NULL,
    PRIMARY KEY (`award_id`),
    FOREIGN KEY (`conference_id`) REFERENCES `Conference` (`conference_id`) ON DELETE RESTRICT,
    FOREIGN KEY (`paper_id`) REFERENCES `Paper` (`paper_id`) ON DELETE RESTRICT,
    CHECK (`prize_amount` >= 0)
    );

CREATE TABLE IF NOT EXISTS `Funds` (
                                       `sponsorship_id` INT NOT NULL,
                                       `award_id` INT NOT NULL,
                                       `funded_amount` DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (`sponsorship_id`, `award_id`),
    FOREIGN KEY (`sponsorship_id`) REFERENCES `Sponsorship` (`sponsorship_id`) ON DELETE CASCADE,
    FOREIGN KEY (`award_id`) REFERENCES `Award` (`award_id`) ON DELETE CASCADE,
    CHECK (`funded_amount` >= 0)
    );

CREATE TABLE IF NOT EXISTS `Report` (
                                        `report_id` INT NOT NULL AUTO_INCREMENT,
                                        `generated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                        `admin_id` INT,
                                        `conference_id` INT NOT NULL,
                                        PRIMARY KEY (`report_id`),
    UNIQUE (`conference_id`),
    FOREIGN KEY (`admin_id`) REFERENCES `Admin` (`user_id`) ON DELETE RESTRICT,
    FOREIGN KEY (`conference_id`) REFERENCES `Conference` (`conference_id`) ON DELETE RESTRICT
    );