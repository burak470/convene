-- Local development only. Run once on a fresh database.
USE convene_db;
START TRANSACTION;

INSERT INTO `User` (first_name, last_name, email, password, is_admin, affiliation, title, address_country, address_city)
VALUES ('Alex', 'Chair', 'chair@example.test', '9b8ded235be113d04828e2076c1863b728f58c05351551f12602e6ec0eb44c5969204c422f6dd3fd62146554cd7592d2', FALSE, 'Bilkent', 'Dr.', 'TR', 'Ankara'),
       ('Riley', 'Reviewer', 'reviewer@example.test', '499fb12b93ce40034bbbac7cc34b3ba71abca36777c707153287218efe944f7cfe47ca35ad6b6520546cecd9559e4050', FALSE, 'Bilkent', 'Dr.', 'TR', 'Ankara'),
       ('Sam', 'Admin', 'admin@example.test', '723d546a9491a6bd5f0358c2af8d24cf6979233bb530d8372c4777918792d7e11d2b032b40fa205ba85f61a2ce3cc083', TRUE, 'Bilkent', 'Dr.', 'TR', 'Ankara');

SET @chair = (SELECT user_id FROM `User` WHERE email = 'chair@example.test');
SET @reviewer = (SELECT user_id FROM `User` WHERE email = 'reviewer@example.test');
SET @admin = (SELECT user_id FROM `User` WHERE email = 'admin@example.test');
INSERT INTO Author VALUES (@chair), (@reviewer);
INSERT INTO Chair VALUES (@chair);
INSERT INTO Reviewer VALUES (@reviewer);
INSERT INTO Admin VALUES (@admin);
INSERT INTO Conference (name, start_date, end_date, submission_deadline, review_deadline, chair_id)
VALUES ('Convene Demo', CURDATE() + INTERVAL 90 DAY, CURDATE() + INTERVAL 92 DAY,
        NOW() + INTERVAL 30 DAY, NOW() + INTERVAL 60 DAY, @chair);
SET @conference = LAST_INSERT_ID();
INSERT INTO Track (name, conference_id) VALUES ('Databases', @conference), ('Graphics', @conference);
INSERT INTO Serves_On VALUES (@reviewer, @conference);
COMMIT;
