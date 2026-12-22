package com.convene.session;

import com.convene.core.ResourceNotFoundException;
import com.convene.paper.PaperRepository;
import com.convene.session.SessionDtos.*;
import com.convene.session.SessionRepository.ConferenceDates;
import com.convene.session.SessionRepository.PaperConferenceInfo;
import com.convene.session.SessionRepository.SessionRow;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class SessionService {

    private final SessionRepository sessionRepository;
    private final PaperRepository paperRepository;

    public SessionService(SessionRepository sessionRepository, PaperRepository paperRepository) {
        this.sessionRepository = sessionRepository;
        this.paperRepository = paperRepository;
    }

    public List<VenueResponse> listVenues() {
        return sessionRepository.findAllVenues();
    }

    @Transactional
    public VenueResponse createVenue(CreateVenueRequest req) {
        int venueId = sessionRepository.insertVenue(
                req.roomName().trim(),
                req.capacity(),
                req.building() != null ? req.building().trim() : null
        );
        return sessionRepository.findVenueById(venueId)
                .orElseThrow(() -> new ResourceNotFoundException("Venue #" + venueId + " not found after insert."));
    }

    public List<SessionResponse> listConferenceSessions(int conferenceId) {
        paperRepository.removeMissedCameraReadyPapersForConference(conferenceId);
        return sessionRepository.findSessionsByConference(conferenceId).stream()
                .map(row -> toResponse(row, sessionRepository.findPapersBySessionId(row.sessionId())))
                .toList();
    }

    @Transactional
    public SessionResponse createSession(int conferenceId, int chairId, SessionUpsertRequest req) {
        requireConferenceChair(chairId, conferenceId);
        validateTimeRange(req);
        requireWithinConference(conferenceId, req);
        sessionRepository.findVenueById(req.venueId())
                .orElseThrow(() -> new ResourceNotFoundException("Venue #" + req.venueId() + " not found."));

        // MySQL trigger check_session_overlap_insert prevents venue double-booking
        int sessionId = sessionRepository.insertSession(
                conferenceId,
                req.title().trim(),
                req.trackName() != null && !req.trackName().isBlank() ? req.trackName().trim() : null,
                req.sessionChair() != null && !req.sessionChair().isBlank() ? req.sessionChair().trim() : null,
                req.startTime(),
                req.endTime(),
                req.venueId()
        );
        return getSessionOrThrow(sessionId);
    }

    @Transactional
    public SessionResponse updateSession(int sessionId, int chairId, SessionUpsertRequest req) {
        validateTimeRange(req);
        SessionRow current = sessionRepository.findSessionById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session #" + sessionId + " not found."));
        requireConferenceChair(chairId, current.conferenceId());
        requireWithinConference(current.conferenceId(), req);
        sessionRepository.findVenueById(req.venueId())
                .orElseThrow(() -> new ResourceNotFoundException("Venue #" + req.venueId() + " not found."));

        // MySQL trigger check_session_overlap_update prevents venue double-booking
        sessionRepository.updateSession(
                sessionId,
                req.title().trim(),
                req.trackName() != null && !req.trackName().isBlank() ? req.trackName().trim() : null,
                req.sessionChair() != null && !req.sessionChair().isBlank() ? req.sessionChair().trim() : null,
                req.startTime(),
                req.endTime(),
                req.venueId()
        );
        return getSessionOrThrow(sessionId);
    }

    @Transactional
    public void deleteSession(int sessionId, int chairId) {
        SessionRow current = sessionRepository.findSessionById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session #" + sessionId + " not found."));
        requireConferenceChair(chairId, current.conferenceId());
        sessionRepository.clearSessionPapers(sessionId);
        sessionRepository.deleteSession(sessionId);
    }

    @Transactional
    public AssignPaperSessionResponse assignPaperToSession(int paperId, int chairId, Integer sessionId) {
        paperRepository.removeMissedCameraReadyPapers();
        PaperConferenceInfo paper = sessionRepository.findPaperConferenceInfo(paperId)
                .orElseThrow(() -> new ResourceNotFoundException("Paper #" + paperId + " not found."));
        requireConferenceChair(chairId, paper.conferenceId());

        if (sessionId == null) {
            sessionRepository.updatePaperSession(paperId, null);
            return new AssignPaperSessionResponse(paperId, null, List.of());
        }

        if (!"Accepted".equalsIgnoreCase(paper.status())) {
            throw new IllegalStateException("Only Accepted papers can be assigned to a session.");
        }

        SessionRow session = sessionRepository.findSessionById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session #" + sessionId + " not found."));

        if (session.conferenceId() != paper.conferenceId()) {
            throw new IllegalArgumentException("Session #" + sessionId + " does not belong to the paper's conference.");
        }

        sessionRepository.updatePaperSession(paperId, sessionId);
        List<ParallelAuthorWarning> warnings = sessionRepository.findParallelAuthorConflicts(paperId, sessionId);
        return new AssignPaperSessionResponse(paperId, sessionId, warnings);
    }

    private void requireConferenceChair(int chairId, int conferenceId) {
        if (!sessionRepository.isChairOfConference(chairId, conferenceId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the conference chair can manage sessions.");
        }
    }

    private SessionResponse getSessionOrThrow(int sessionId) {
        SessionRow row = sessionRepository.findSessionById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session #" + sessionId + " not found."));
        return toResponse(row, sessionRepository.findPapersBySessionId(sessionId));
    }

    private void validateTimeRange(SessionUpsertRequest req) {
        if (!req.endTime().isAfter(req.startTime())) {
            throw new IllegalArgumentException("Session endTime must be strictly after startTime.");
        }
    }

    /** A session must take place on the conference's own days (the session triggers enforce this too). */
    private void requireWithinConference(int conferenceId, SessionUpsertRequest req) {
        ConferenceDates dates = sessionRepository.findConferenceDates(conferenceId)
                .orElseThrow(() -> new ResourceNotFoundException("Conference #" + conferenceId + " not found."));
        if (req.startTime().toLocalDate().isBefore(dates.startDate())
                || req.endTime().toLocalDate().isAfter(dates.endDate())) {
            throw new IllegalArgumentException("Session must take place within the conference dates ("
                    + dates.startDate() + " – " + dates.endDate() + ").");
        }
    }

    private SessionResponse toResponse(SessionRow row, List<SessionPaperResponse> papers) {
        List<ParallelAuthorWarning> warnings = papers.isEmpty()
                ? List.of()
                : sessionRepository.findParallelAuthorConflictsForSession(row.sessionId());
        return new SessionResponse(
                row.sessionId(),
                row.title(),
                row.trackName(),
                row.sessionChair(),
                row.startTime(),
                row.endTime(),
                row.conferenceId(),
                row.venueId(),
                row.roomName(),
                row.building(),
                row.capacity(),
                papers,
                warnings
        );
    }
}
