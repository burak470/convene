package com.convene.session;

import com.convene.auth.AccessControl;
import com.convene.auth.AuthModels.Role;
import com.convene.session.SessionDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class SessionController {

    private final SessionService sessionService;
    private final AccessControl access;

    public SessionController(SessionService sessionService, AccessControl access) {
        this.sessionService = sessionService;
        this.access = access;
    }

    @GetMapping("/venues")
    public List<VenueResponse> listVenues() {
        access.requireSession();
        return sessionService.listVenues();
    }

    @PostMapping("/venues")
    @ResponseStatus(HttpStatus.CREATED)
    public VenueResponse createVenue(@Valid @RequestBody CreateVenueRequest request) {
        access.requireRole(Role.Chair);
        return sessionService.createVenue(request);
    }

    @GetMapping("/conferences/{conferenceId}/sessions")
    public List<SessionResponse> listConferenceSessions(@PathVariable int conferenceId) {
        access.requireSession();
        return sessionService.listConferenceSessions(conferenceId);
    }

    @PostMapping("/conferences/{conferenceId}/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    public SessionResponse createSession(
            @PathVariable int conferenceId,
            @Valid @RequestBody SessionUpsertRequest request
    ) {
        int chairId = access.requireRole(Role.Chair);
        return sessionService.createSession(conferenceId, chairId, request);
    }

    @PutMapping("/sessions/{sessionId}")
    public SessionResponse updateSession(
            @PathVariable int sessionId,
            @Valid @RequestBody SessionUpsertRequest request
    ) {
        int chairId = access.requireRole(Role.Chair);
        return sessionService.updateSession(sessionId, chairId, request);
    }

    @DeleteMapping("/sessions/{sessionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSession(@PathVariable int sessionId) {
        int chairId = access.requireRole(Role.Chair);
        sessionService.deleteSession(sessionId, chairId);
    }

    @PatchMapping("/papers/{paperId}/session")
    public AssignPaperSessionResponse assignPaperToSession(
            @PathVariable int paperId,
            @RequestBody AssignPaperSessionRequest request
    ) {
        int chairId = access.requireRole(Role.Chair);
        return sessionService.assignPaperToSession(paperId, chairId, request.sessionId());
    }
}
