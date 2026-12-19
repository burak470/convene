package com.convene.core;

import org.springframework.stereotype.Component;

/**
 * Resolves the acting user ID from either an explicit request value or the X-User-Id header.
 * Once Person 1 integrates full authentication/JWT, this helper can be updated in one place.
 */
@Component
public class RequestUserResolver {

    public int resolveUserId(Integer explicitId, Integer headerUserId, String roleLabel) {
        if (explicitId != null && explicitId > 0) {
            return explicitId;
        }
        if (headerUserId != null && headerUserId > 0) {
            return headerUserId;
        }
        throw new IllegalArgumentException(roleLabel + " ID is required (provide X-User-Id header or user ID field).");
    }
}
