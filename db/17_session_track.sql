-- Persist the chair-selected track name on presentation sessions so empty sessions
-- keep their chosen track across reloads and paper assignments. Idempotent.

SET @has_track_name := (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'Session'
      AND column_name = 'track_name'
);

SET @ddl := IF(
    @has_track_name = 0,
    'ALTER TABLE `Session` ADD COLUMN `track_name` VARCHAR(150) NULL AFTER `title`',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Backfill any existing session from its first assigned paper's track if unset.
UPDATE `Session` s
SET s.track_name = (
    SELECT t.name
    FROM `Paper` p
             JOIN `Track` t ON t.track_id = p.track_id
    WHERE p.session_id = s.session_id
    ORDER BY p.paper_id ASC
    LIMIT 1
)
WHERE s.track_name IS NULL;

-- Seeded SIGMOD 2027 Session #3 ("Distributed Transactions & Cloud") starts empty.
UPDATE `Session`
SET `track_name` = 'Distributed Systems'
WHERE `session_id` = 3
  AND `track_name` IS NULL;
