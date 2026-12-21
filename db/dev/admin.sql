-- Local development only. Leave any existing account untouched.
USE convene_db;
START TRANSACTION;

INSERT INTO `User` (first_name, last_name, email, password, is_admin, affiliation, title, address_country, address_city)
SELECT 'Sam', 'Admin', 'admin@example.test', '723d546a9491a6bd5f0358c2af8d24cf6979233bb530d8372c4777918792d7e11d2b032b40fa205ba85f61a2ce3cc083', TRUE, 'Bilkent', 'Dr.', 'TR', 'Ankara'
WHERE NOT EXISTS (SELECT 1 FROM `User` WHERE email = 'admin@example.test');

SET @new_admin = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO Admin (user_id) SELECT @new_admin WHERE @new_admin IS NOT NULL;
COMMIT;
