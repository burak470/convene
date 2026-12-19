package com.convene.session;

import com.convene.session.SessionDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class SessionController {

    private final SessionService sessionService;

    public SessionController(SessionService sessionService) {
        this.sessionService = sessionService;
    }

    @GetMapping("/venues")
    public List<VenueResponse> listVenues() {
        return sessionService.listVenues();
    }

    @PostMapping("/venues")
    @ResponseStatus(HttpStatus.CREATED)
    public VenueResponse createVenue(@Valid @RequestBody CreateVenueRequest request) {
        return sessionService.createVenue(request);
    }

    @GetMapping("/conferences/{conferenceId}/sessions")
    public List<SessionResponse> listConferenceSessions(@PathVariable int conferenceId) {
        return sessionService.listConferenceSessions(conferenceId);
    }

    @PostMapping("/conferences/{conferenceId}/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    public SessionResponse createSession(
            @PathVariable int conferenceId,
            @Valid @RequestBody SessionUpsertRequest request
    ) {
        return sessionService.createSession(conferenceId, request);
    }

    @PutMapping("/sessions/{sessionId}")
    public SessionResponse updateSession(
            @PathVariable int sessionId,
            @Valid @RequestBody SessionUpsertRequest request
    ) {
        return sessionService.updateSession(sessionId, request);
    }

    @DeleteMapping("/sessions/{sessionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSession(@PathVariable int sessionId) {
        sessionService.deleteSession(sessionId);
    }

    @PatchMapping("/papers/{paperId}/session")
    public AssignPaperSessionResponse assignPaperToSession(
            @PathVariable int paperId,
            @RequestBody AssignPaperSessionRequest request
    ) {
        return sessionService.assignPaperToSession(paperId, request.sessionId());
    }
}
