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
                         LocalDateTime reviewDeadline, LocalDateTime registrationDeadline,
                         Integer areaId, @NotEmpty List<@NotNull @Valid NewTrack> tracks,
                         List<@NotNull @Positive Integer> reviewerIds) {
        void validateSchedule() {
            var start = startDate.atStartOfDay();
            if (!submissionDeadline.isAfter(LocalDateTime.now(ZoneOffset.UTC)) || endDate.isBefore(startDate) || !submissionDeadline.isBefore(start)
                    || reviewDeadline != null && (!reviewDeadline.isAfter(submissionDeadline) || !reviewDeadline.isBefore(start))
                    || registrationDeadline != null && (registrationDeadline.isBefore(submissionDeadline) || registrationDeadline.isAfter(start))) {
                throw new IllegalArgumentException("Check conference dates and deadline order.");
            }
            var names = new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
            for (var track : tracks) {
                if (!names.add(track.name().strip())) throw new IllegalArgumentException("Track names must be unique.");
            }
        }
    }
    public record Track(int trackId, String name, String description, int submissions) {}
    public record Summary(int conferenceId, String name, String locationCity, String locationCountry,
                          LocalDate startDate, LocalDate endDate, LocalDateTime submissionDeadline,
                          LocalDateTime reviewDeadline, LocalDateTime registrationDeadline,
                          int attendeeCount, int chairId, String chairName, String affiliation,
                          String status, String researchArea, LocalDateTime requestedAt,
                          int submissionCount, int daysLeft, List<Track> tracks) {}
}
