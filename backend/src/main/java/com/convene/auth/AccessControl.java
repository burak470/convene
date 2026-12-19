package com.convene.auth;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.context.annotation.RequestScope;
import org.springframework.web.server.ResponseStatusException;
import static com.convene.auth.AuthModels.*;

@Component
@RequestScope
public class AccessControl {
    private final Session session;
    private final JdbcTemplate db;

    public AccessControl(AuthService auth, HttpServletRequest request, JdbcTemplate db) {
        this.session = auth.current(request);
        this.db = db;
    }

    public Session requireSession() {
        if (session == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in first.");
        return session;
    }

    public int requireRole(Role role) {
        User user = requireSession().user();
        if (user == null || !user.roles().contains(role)) throw forbidden();
        return user.user_id();
    }

    public int requireSponsor() {
        Sponsor sponsor = requireSession().sponsor();
        if (sponsor == null) throw forbidden();
        return sponsor.sponsor_id();
    }

    public int requireChair(int conferenceId) {
        return requireMembership(Role.Chair, conferenceId,
            "SELECT EXISTS(SELECT 1 FROM Conference WHERE chair_id = ? AND conference_id = ?)");
    }

    public int requireReviewer(int conferenceId) {
        return requireMembership(Role.Reviewer, conferenceId,
            "SELECT EXISTS(SELECT 1 FROM Serves_On WHERE reviewer_id = ? AND conference_id = ?)");
    }

    private int requireMembership(Role role, int conferenceId, String sql) {
        int id = requireRole(role);
        if (!Boolean.TRUE.equals(db.queryForObject(sql, Boolean.class, id, conferenceId))) throw forbidden();
        return id;
    }

    static ResponseStatusException forbidden() {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied.");
    }
}
