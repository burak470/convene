-- Local development only. This known demo credential must not be used in production.
-- Runs on fresh MySQL volumes; can also be rerun manually on existing volumes.
USE convene_db;
START TRANSACTION;

INSERT INTO `User` (first_name, last_name, email, password, is_admin, affiliation, address_country, address_city)
VALUES ('Enes', 'Ceran', 'enesceran@admin.com', 'f5aade10aae2e96157e2873574034fb706b5fc1b3a15aa2d933e08f1aa6af258beb726fccc407fc1571f8e6d7112e64b', TRUE, 'Bilkent', 'TR', 'Ankara')
ON DUPLICATE KEY UPDATE password = 'f5aade10aae2e96157e2873574034fb706b5fc1b3a15aa2d933e08f1aa6af258beb726fccc407fc1571f8e6d7112e64b', is_admin = TRUE;

INSERT INTO Admin (user_id)
SELECT user_id FROM `User` WHERE email = 'enesceran@admin.com'
ON DUPLICATE KEY UPDATE user_id = Admin.user_id;

COMMIT;
