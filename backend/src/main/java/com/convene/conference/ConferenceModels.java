package com.convene.conference;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.*;

public final class ConferenceModels {
    private ConferenceModels() {}

    public record NewTrack(@NotBlank @Size(max=150) String name, @Size(max=10000) String description) {}

    public record NewCriterion(
            @NotBlank @Size(max = 150) String name,
            @Min(0) @Max(99) int minScore,
            @Min(1) @Max(100) int maxScore
    ) {
        @JsonCreator(mode = JsonCreator.Mode.PROPERTIES)
        public static NewCriterion of(
                @JsonProperty("name") String name,
                @JsonProperty("minScore") Integer minScore,
                @JsonProperty("maxScore") Integer maxScore
        ) {
            int min = minScore != null ? minScore : 1;
            int max = maxScore != null ? maxScore : 5;
            return new NewCriterion(name, min, max);
        }

        @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
        public static NewCriterion fromName(String name) {
            return new NewCriterion(name, 1, 5);
        }

        public void validateRange() {
            if (minScore < 0 || maxScore > 100 || maxScore <= minScore) {
                throw new IllegalArgumentException(
                        "Invalid score range for criterion '" + name + "': minScore must be >= 0 and less than maxScore (<= 100)."
                );
            }
        }
    }

    public record Create(@NotBlank @Size(max=200) String name,
                         @Size(max=100) String locationCity, @Size(max=100) String locationCountry,
                         @NotNull LocalDate startDate, @NotNull LocalDate endDate,
                         @NotNull LocalDateTime submissionDeadline,
                         @NotNull LocalDateTime reviewDeadline, LocalDateTime registrationDeadline,
                         @NotNull LocalDateTime cameraReadyDeadline,
                         @Positive int maxSubmissionsPerAuthor, @Positive int maxPapersPerReviewer,
                         @NotEmpty List<@NotNull @Valid NewCriterion> reviewCriteria,
                         Integer areaId, @NotEmpty List<@NotNull @Valid NewTrack> tracks,
                         List<@NotNull @Positive Integer> reviewerIds) {
        void validateSchedule() {
            var start = startDate.atStartOfDay();
            if (endDate.isBefore(startDate)) {
                throw new IllegalArgumentException("The end date cannot be before the start date.");
            }
            if (!submissionDeadline.isAfter(LocalDateTime.now(ZoneOffset.UTC))) {
                throw new IllegalArgumentException("The submission deadline must be in the future (UTC).");
            }
            if (!reviewDeadline.isAfter(submissionDeadline)) {
                throw new IllegalArgumentException("The review deadline must be after the submission deadline.");
            }
            if (!cameraReadyDeadline.isAfter(reviewDeadline)) {
                throw new IllegalArgumentException("The camera-ready deadline must be after the review deadline.");
            }
            if (!cameraReadyDeadline.isBefore(start)) {
                throw new IllegalArgumentException("The camera-ready deadline must be before the start date.");
            }
            if (registrationDeadline != null && (registrationDeadline.isBefore(submissionDeadline) || registrationDeadline.isAfter(start))) {
                throw new IllegalArgumentException(
                        "The registration deadline must be between the submission deadline and the start date.");
            }
            if (reviewerIds != null && new HashSet<>(reviewerIds).size() != reviewerIds.size()) {
                throw new IllegalArgumentException("Invite each reviewer only once.");
            }
            var criteria = new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
            for (var criterion : reviewCriteria) {
                criterion.validateRange();
                if (!criteria.add(criterion.name().strip())) {
                    throw new IllegalArgumentException("Review criteria must be unique.");
                }
            }
            var names = new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
            for (var track : tracks) {
                if (!names.add(track.name().strip())) throw new IllegalArgumentException("Track names must be unique.");
            }
        }
    }
    public record Criterion(int criterionId, String name, int minScore, int maxScore) {}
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
