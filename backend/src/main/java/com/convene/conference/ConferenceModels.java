package com.convene.conference;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.*;

public final class ConferenceModels {
    private ConferenceModels() {}

    public record NewTrack(@NotBlank @Size(max=150) String name, @Size(max=10000) String description) {}
    public record Create(@NotBlank @Size(max=200) String name,
                         @Size(max=100) String locationCity, @Size(max=100) String locationCountry,
                         @NotNull LocalDate startDate, @NotNull LocalDate endDate,
                         @NotNull LocalDateTime submissionDeadline,
                         @NotNull LocalDateTime reviewDeadline, LocalDateTime registrationDeadline,
                         @NotNull LocalDateTime cameraReadyDeadline,
                         @Positive int maxSubmissionsPerAuthor, @Positive int maxPapersPerReviewer,
                         @NotEmpty List<@NotBlank @Size(max=150) String> reviewCriteria,
                         Integer areaId, @NotEmpty List<@NotNull @Valid NewTrack> tracks,
                         List<@NotNull @Positive Integer> reviewerIds) {
        void validateSchedule() {
            var start = startDate.atStartOfDay();
            if (!submissionDeadline.isAfter(LocalDateTime.now(ZoneOffset.UTC)) || endDate.isBefore(startDate) || !submissionDeadline.isBefore(start)
                    || !reviewDeadline.isAfter(submissionDeadline) || !cameraReadyDeadline.isAfter(reviewDeadline)
                    || !cameraReadyDeadline.isBefore(start)
                    || registrationDeadline != null && (registrationDeadline.isBefore(submissionDeadline) || registrationDeadline.isAfter(start))) {
                throw new IllegalArgumentException("Check conference dates and deadline order.");
            }
            if (reviewerIds != null && new HashSet<>(reviewerIds).size() != reviewerIds.size()) {
                throw new IllegalArgumentException("Invite each reviewer only once.");
            }
            var criteria = new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
            for (var criterion : reviewCriteria) {
                if (!criteria.add(criterion.strip())) throw new IllegalArgumentException("Review criteria must be unique.");
            }
            var names = new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
            for (var track : tracks) {
                if (!names.add(track.name().strip())) throw new IllegalArgumentException("Track names must be unique.");
            }
        }
    }
    public record Criterion(int criterionId, String name) {}
    public enum Decision { Accepted, Declined }
    public record InvitationResponse(@NotNull Decision decision) {}
    public record Invitation(int conferenceId, String name, LocalDateTime reviewDeadline, LocalDateTime invitedAt) {}
    public record Track(int trackId, String name, String description, int submissions) {}
    public record Summary(int conferenceId, String name, String locationCity, String locationCountry,
                          LocalDate startDate, LocalDate endDate, LocalDateTime submissionDeadline,
                          LocalDateTime reviewDeadline, LocalDateTime registrationDeadline,
                          int attendeeCount, int chairId, String chairName, String affiliation,
                          String status, String researchArea, LocalDateTime requestedAt,
                          int submissionCount, int daysLeft, List<Track> tracks,
                          LocalDateTime cameraReadyDeadline, int maxSubmissionsPerAuthor,
                          int maxPapersPerReviewer, List<Criterion> reviewCriteria) {}
}
