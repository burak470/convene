package com.convene.core;

import com.convene.auth.AccessControl;
import org.springframework.stereotype.Component;

/**
 * Resolves the acting user ID from the authenticated HTTP session via AccessControl,
 * falling back to explicit request values or X-User-Id header when needed.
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
        if (explicitId != null && explicitId > 0) {
            return explicitId;
        }
        if (headerUserId != null && headerUserId > 0) {
            return headerUserId;
        }
        throw new IllegalArgumentException(roleLabel + " ID is required.");
    }
}
