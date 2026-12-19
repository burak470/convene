USE convene_db;

CREATE TABLE IF NOT EXISTS PasswordReset (
    user_id INT PRIMARY KEY,
    token_hash BINARY(32) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES `User` (user_id) ON DELETE CASCADE
);
