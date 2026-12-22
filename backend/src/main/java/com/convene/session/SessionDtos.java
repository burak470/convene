package com.convene.session;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class SessionDtos {

    private SessionDtos() {
    }

    public record CreateVenueRequest(
            @NotBlank String roomName,
            @Min(0) int capacity,
            String building
    ) {
    }

    public record VenueResponse(
            int venueId,
            String roomName,
            int capacity,
            String building
    ) {
    }

    public record SessionUpsertRequest(
            @NotBlank String title,
            String trackName,
            String sessionChair,
            @NotNull LocalDateTime startTime,
            @NotNull LocalDateTime endTime,
            @NotNull Integer venueId
    ) {
    }

    public record SessionPaperResponse(
            int paperId,
            String title,
            String trackName,
            String authors,
            BigDecimal avgScore
    ) {
    }

    public record SessionResponse(
            int sessionId,
            String title,
            String trackName,
            String sessionChair,
            LocalDateTime startTime,
            LocalDateTime endTime,
            int conferenceId,
            int venueId,
            String roomName,
            String building,
            int capacity,
            List<SessionPaperResponse> papers,
            List<ParallelAuthorWarning> warnings
    ) {
    }

    public record AssignPaperSessionRequest(
            Integer sessionId
    ) {
    }

    public record ParallelAuthorWarning(
            int authorId,
            String authorName,
            int conflictingSessionId,
            String conflictingSessionTitle
    ) {
    }

    public record AssignPaperSessionResponse(
            int paperId,
            Integer sessionId,
            List<ParallelAuthorWarning> warnings
    ) {
    }
}
