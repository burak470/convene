package com.convene.paper;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class PaperDtos {

    private PaperDtos() {
    }

    /** Metadata part of the multipart submission; authorIds are in author order and include the submitter. */
    public record SubmitPaperRequest(
            @NotNull Integer trackId,
            @NotBlank @Size(max = 300) String title,
            @NotBlank String abstractText,
            @NotEmpty List<@NotBlank @Size(max = 120) String> keywords,
            @NotEmpty List<@NotNull Integer> authorIds
    ) {
    }

    public record RegisteredUser(
            int userId,
            String firstName,
            String lastName,
            String email,
            String affiliation
    ) {
    }

    public record PaperAuthor(
            int userId,
            String name,
            String email,
            String affiliation,
            int authorOrder
    ) {
    }

    /** One row of the AuthorPaperStatus view. */
    public record PaperStatusRow(
            int paperId,
            String title,
            String status,
            LocalDateTime submissionDate,
            LocalDate decisionDate,
            int conferenceId,
            String conferenceName,
            LocalDateTime submissionDeadline,
            int trackId,
            String trackName,
            int latestVersion,
            boolean canUploadRevision,
            boolean canUploadCameraReady,
            LocalDateTime cameraReadyDeadline,
            String abstractText,
            boolean cameraReadyUploaded,
            int visibleReviewCount
    ) {
    }

    public record PaperResponse(
            PaperStatusRow paper,
            List<String> keywords,
            List<PaperAuthor> authors
    ) {
    }

    public record PaperVersionResponse(
            int versionNo,
            LocalDateTime submittedAt,
            String revisionNote
    ) {
    }

    /** Decision banner of the review modal. */
    public record DecisionSummary(
            int paperId,
            String title,
            String conferenceName,
            String trackName,
            int latestVersion,
            String status,
            LocalDate decisionDate,
            BigDecimal compositeScore
    ) {
    }

    public record AnonymousCriterionScore(
            String name,
            int score,
            int minScore,
            int maxScore
    ) {
    }

    public record AnonymousReview(
            String reviewerLabel,
            Integer originalityScore,
            Integer technicalQualityScore,
            Integer evaluationScore,
            Integer clarityScore,
            String confidence,
            String recommendation,
            BigDecimal score,
            String comments,
            LocalDateTime submissionDate,
            List<AnonymousCriterionScore> criterionScores
    ) {
    }

    public record AuthorReviewsResponse(
            DecisionSummary decision,
            List<AnonymousReview> reviews
    ) {
    }
}
