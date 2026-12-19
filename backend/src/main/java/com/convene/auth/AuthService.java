package com.convene.auth;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import java.util.HashSet;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static com.convene.auth.AuthModels.*;

@Service
class AuthService {
    private final AuthRepository accounts;
    private final PasswordEncoder passwords;

    AuthService(AuthRepository accounts, PasswordEncoder passwords) {
        this.accounts = accounts;
        this.passwords = passwords;
    }

    @Transactional
    public User register(Registration input) {
        var phones = new HashSet<String>();
        for (String number : input.phone_numbers()) {
            if (!phones.add(number.strip())) throw new IllegalArgumentException("Duplicate phone number.");
        }
        int id = accounts.insertAcademic(input, passwords.encode(input.password()));
        return accounts.user(id);
    }

    Session login(Login input, HttpServletRequest request) {
        var credentials = accounts.credentials(input.email(), input.accountType())
            .filter(c -> passwords.matches(input.password(), c.hash()))
            .orElseThrow(AuthService::invalidLogin);
        var identity = new Identity(input.accountType(), credentials);
        var result = accounts.resolve(identity);
        if (result == null) throw invalidLogin();
        logout(request);
        request.getSession(true).setAttribute(Identity.class.getName(), identity);
        return result;
    }

    Session current(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session == null || !(session.getAttribute(Identity.class.getName()) instanceof Identity id)) return null;
        var result = accounts.resolve(id);
        if (result == null) session.invalidate();
        return result;
    }

    void logout(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) session.invalidate();
    }

    private static ResponseStatusException invalidLogin() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials or account type.");
    }
}
