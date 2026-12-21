package com.convene.auth;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.security.SecureRandom;
import java.util.HexFormat;

@Service
class PasswordResetService {
    private final JdbcTemplate db;
    private final PasswordEncoder passwords;
    private final ObjectProvider<MailSender> mail;
    private final String frontend;
    private final String from;

    PasswordResetService(JdbcTemplate db, PasswordEncoder passwords, ObjectProvider<MailSender> mail,
                         @Value("${convene.frontend-url}") String frontend,
                         @Value("${convene.mail-from:}") String from) {
        this.db = db;
        this.passwords = passwords;
        this.mail = mail;
        this.frontend = frontend;
        this.from = from;
    }

    @Transactional
    public void send(String email) {
        var sender = mail.getIfAvailable();
        if (sender == null || from.isBlank()) throw unavailable();
        var users = db.query("SELECT user_id, email FROM `User` WHERE email = ?",
            (rs, row) -> new Recipient(rs.getInt("user_id"), rs.getString("email")), email);
        if (users.isEmpty()) return;
        var recipient = users.getFirst();
        var bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        String token = HexFormat.of().formatHex(bytes);
        db.update("""
            INSERT INTO PasswordReset (user_id, token_hash, expires_at)
            VALUES (?, UNHEX(SHA2(?, 256)), NOW() + INTERVAL 15 MINUTE)
            ON DUPLICATE KEY UPDATE token_hash = UNHEX(SHA2(?, 256)), expires_at = NOW() + INTERVAL 15 MINUTE
            """, recipient.id(), token, token);
        var message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(recipient.email());
        message.setSubject("Reset your Convene password");
        message.setText("This link expires in 15 minutes.\n" + frontend + "/login#reset=" + token);
        try {
            sender.send(message);
        } catch (MailException error) {
            throw unavailable();
        }
    }

    @Transactional
    public void reset(String token, String password) {
        var ids = db.queryForList("""
            SELECT user_id FROM PasswordReset
            WHERE token_hash = UNHEX(SHA2(?, 256)) AND expires_at > NOW() FOR UPDATE
            """, Integer.class, token);
        if (ids.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or expired link.");
        db.update("UPDATE `User` SET password = ? WHERE user_id = ?", passwords.encode(password), ids.getFirst());
        db.update("DELETE FROM PasswordReset WHERE user_id = ?", ids.getFirst());
    }

    private record Recipient(int id, String email) {}

    private static ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Password recovery is unavailable.");
    }
}
