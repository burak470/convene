package com.convene.auth;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;
import java.sql.Statement;
import java.util.*;
import static com.convene.auth.AuthModels.*;

@Repository
public class AuthRepository {
    private final JdbcTemplate db;

    AuthRepository(JdbcTemplate db) {
        this.db = db;
    }

    int insertAcademic(Registration input, String hash) {
        var key = new GeneratedKeyHolder();
        db.update(connection -> {
            var statement = connection.prepareStatement("""
                INSERT INTO `User` (first_name, last_name, email, password, affiliation, title,
                                    address_country, address_city, address_zip_code)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, Statement.RETURN_GENERATED_KEYS);
            statement.setString(1, input.name().first_name().strip());
            statement.setString(2, input.name().last_name().strip());
            statement.setString(3, input.email().toLowerCase(Locale.ROOT));
            statement.setString(4, hash);
            statement.setString(5, input.affiliation().strip());
            statement.setString(6, input.title());
            statement.setString(7, input.address().country().strip());
            statement.setString(8, input.address().city().strip());
            statement.setString(9, input.address().zip_code());
            return statement;
        }, key);
        int id = Objects.requireNonNull(key.getKey()).intValue();
        for (String phone : input.phone_numbers()) {
            db.update("INSERT INTO UserPhoneNumber (user_id, phone_number) VALUES (?, ?)", id, phone.strip());
        }
        db.update("INSERT INTO Author (user_id) VALUES (?)", id);
        return id;
    }

    boolean sponsorEmailTaken(String email) {
        return !db.queryForList("SELECT sponsor_id FROM SponsorEmail WHERE email = ? FOR UPDATE",
            Integer.class, email).isEmpty();
    }

    Sponsor insertSponsor(String name, String type, String hash, List<String> emails, List<String> phones) {
        var key = new GeneratedKeyHolder();
        db.update(connection -> {
            var statement = connection.prepareStatement("""
                INSERT INTO Sponsor (name, organization_type, password, status) VALUES (?, ?, ?, 'Active')
                """, Statement.RETURN_GENERATED_KEYS);
            statement.setString(1, name);
            statement.setString(2, type);
            statement.setString(3, hash);
            return statement;
        }, key);
        int id = Objects.requireNonNull(key.getKey()).intValue();
        for (String email : emails) {
            db.update("INSERT INTO SponsorEmail (sponsor_id, email) VALUES (?, ?)", id, email);
        }
        for (String phone : phones) {
            db.update("INSERT INTO SponsorPhoneNumber (sponsor_id, phone_number) VALUES (?, ?)", id, phone);
        }
        return new Sponsor(id, name);
    }

    Optional<Credentials> credentials(String email, AccountType type) {
        String sql = type == AccountType.sponsor ? """
            SELECT s.sponsor_id, s.password FROM Sponsor s
            JOIN SponsorEmail e ON e.sponsor_id = s.sponsor_id WHERE e.email = ?
            """ : "SELECT user_id, password FROM `User` WHERE email = ?";
        var matches = db.query(sql, (rs, row) -> new Credentials(rs.getInt(1), rs.getString(2)), email);
        return matches.size() == 1 ? Optional.of(matches.getFirst()) : Optional.empty();
    }

    User user(int id) {
        return users(id, null).stream().findFirst().orElse(null);
    }

    public List<User> directory() {
        return users(null, null);
    }

    private List<User> users(Integer filter, AccountType type) {
        String where = filter == null ? "" : " WHERE user_id = ?";
        Object[] args = filter == null ? new Object[0] : new Object[]{filter};
        var phones = new HashMap<Integer, List<String>>();
        db.query("SELECT user_id, phone_number FROM UserPhoneNumber" + where + " ORDER BY phone_number", rs -> {
            phones.computeIfAbsent(rs.getInt(1), key -> new ArrayList<>()).add(rs.getString(2));
        }, args);
        return db.query("""
            SELECT u.user_id, u.first_name, u.last_name, u.email, u.is_admin, u.affiliation, u.title, u.created_at,
                   u.address_country, u.address_city, u.address_zip_code,
                   a.user_id AS author, r.user_id AS reviewer, c.user_id AS chair, d.user_id AS admin
            FROM `User` u
            LEFT JOIN Author a USING (user_id)
            LEFT JOIN Reviewer r USING (user_id)
            LEFT JOIN Chair c USING (user_id)
            LEFT JOIN Admin d USING (user_id)
            """ + where + " ORDER BY u.user_id", (rs, row) -> {
                int id = rs.getInt("user_id");
                var roles = EnumSet.noneOf(Role.class);
                for (Role role : Role.values()) {
                    if (rs.getObject(role.name()) != null) roles.add(role);
                }
                if (!rs.getBoolean("is_admin")) roles.remove(Role.Admin);
                if (type == AccountType.admin) roles.retainAll(Set.of(Role.Admin));
                if (type == AccountType.academic) roles.remove(Role.Admin);
                var name = new Name(rs.getString("first_name"), rs.getString("last_name"));
                var address = new Address(rs.getString("address_country"), rs.getString("address_city"),
                                          rs.getString("address_zip_code"));
                return new User(id, name, rs.getString("email"), roles.contains(Role.Admin), phones.getOrDefault(id, List.of()),
                    rs.getString("affiliation"), rs.getString("title"),
                    rs.getObject("created_at", java.time.LocalDateTime.class), address, Collections.unmodifiableSet(roles));
            }, args);
    }

    Session resolve(Identity identity) {
        var credentials = identity.credentials();
        int id = credentials.id();
        if (identity.type() == AccountType.sponsor) {
            return db.query("SELECT name FROM Sponsor WHERE sponsor_id = ? AND BINARY password = ?",
                (rs, row) -> new Session(AccountType.sponsor, null, new Sponsor(id, rs.getString(1))),
                id, credentials.hash()).stream().findFirst().orElse(null);
        }
        if (!Boolean.TRUE.equals(db.queryForObject(
                "SELECT EXISTS(SELECT 1 FROM `User` WHERE user_id = ? AND BINARY password = ?)",
                Boolean.class, id, credentials.hash()))) return null;
        return users(id, identity.type()).stream()
            .filter(user -> !user.roles().isEmpty())
            .map(user -> new Session(identity.type(), user, null))
            .findFirst().orElse(null);
    }
}
