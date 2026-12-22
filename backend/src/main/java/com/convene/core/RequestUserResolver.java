package com.convene.core;

import com.convene.auth.AccessControl;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Resolves the acting user ID strictly from the authenticated HTTP session via AccessControl.
 */
@Component
public class RequestUserResolver {

    private final AccessControl access;

    public RequestUserResolver(AccessControl access) {
        this.access = access;
    }

    public int resolveUserId(Integer explicitId, Integer headerUserId, String roleLabel) {
        var session = access.requireSession();
        if (session.user() != null) {
            return session.user().user_id();
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, roleLabel + " access requires an academic account.");
    }
}
