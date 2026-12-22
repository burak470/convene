package com.convene.review;

import com.convene.core.ResourceNotFoundException;
import com.convene.review.ReviewDtos.AssignedPaperReviewResponse;
import com.convene.review.ReviewDtos.ConferenceCriterionResponse;
import com.convene.review.ReviewDtos.CriterionScoreResponse;
import com.convene.review.ReviewDtos.ReviewDetailResponse;
import com.convene.review.ReviewDtos.ReviewUpsertRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ReviewCriterionRepository criterionRepository;
    private final ReviewScoreCalculator scoreCalculator;

    public ReviewService(
            ReviewRepository reviewRepository,
            ReviewCriterionRepository criterionRepository,
            ReviewScoreCalculator scoreCalculator
    ) {
        this.reviewRepository = reviewRepository;
        this.criterionRepository = criterionRepository;
        this.scoreCalculator = scoreCalculator;
    }

    public List<AssignedPaperReviewResponse> listAssignedPapers(int conferenceId, int reviewerId) {
        List<ConferenceCriterionResponse> conferenceCriteria =
                criterionRepository.findCriteriaByConferenceId(conferenceId);

        return reviewRepository.findAssignedPapersWithReviewState(conferenceId, reviewerId).stream()
                .map(row -> {
                    List<CriterionScoreResponse> scores = row.reviewId() != null
                            ? criterionRepository.findReviewCriterionScores(row.reviewId())
                            : criterionRepository.findDraftCriterionScores(row.paperId(), reviewerId);
                    return row.withCriteria(conferenceCriteria, scores);
                })
                .toList();
    }

    @Transactional
    public void saveDraft(int paperId, int reviewerId, ReviewUpsertRequest req) {
        if (!reviewRepository.isAssigned(paperId, reviewerId)) {
            throw new IllegalArgumentException("Reviewer is not assigned to paper #" + paperId + ".");
        }
        if (reviewRepository.hasSubmittedReview(paperId, reviewerId)) {
            throw new IllegalStateException("Final review has already been submitted for paper #" + paperId + ".");
        }

        List<ConferenceCriterionResponse> criteria = criterionRepository.findCriteriaByPaperId(paperId);
        Map<Integer, Integer> validatedCriteria = scoreCalculator.validateForDraft(criteria, req.criterionScores());
        List<Integer> orderedValues = new ArrayList<>(validatedCriteria.values());

        Integer legOrig = req.originalityScore() != null
                ? req.originalityScore()
                : scoreCalculator.toLegacyFivePointScore(orderedValues.size() > 0 ? orderedValues.get(0) : null);
        Integer legTech = req.technicalQualityScore() != null
                ? req.technicalQualityScore()
                : scoreCalculator.toLegacyFivePointScore(orderedValues.size() > 1 ? orderedValues.get(1) : null);
        Integer legEval = req.evaluationScore() != null
                ? req.evaluationScore()
                : scoreCalculator.toLegacyFivePointScore(orderedValues.size() > 2 ? orderedValues.get(2) : null);
        Integer legClar = req.clarityScore() != null
                ? req.clarityScore()
                : scoreCalculator.toLegacyFivePointScore(orderedValues.size() > 3 ? orderedValues.get(3) : null);

        boolean clearAttachment = Boolean.TRUE.equals(req.clearAttachment());
        byte[] attachment = clearAttachment ? null : decodeAttachment(req.attachmentBase64());
        reviewRepository.upsertDraft(
                paperId,
                reviewerId,
                legOrig,
                legTech,
                legEval,
                legClar,
                trimToLength(req.confidence(), 30),
                trimToLength(req.recommendation(), 40),
                req.comments(),
                req.confidentialComments(),
                attachment,
                clearAttachment
        );

        if (!validatedCriteria.isEmpty()) {
            criterionRepository.replaceDraftCriterionScores(paperId, reviewerId, validatedCriteria);
        }
    }

    @Transactional
    public ReviewDetailResponse submitFinalReview(int paperId, int reviewerId, ReviewUpsertRequest req) {
        if (!reviewRepository.isAssigned(paperId, reviewerId)) {
            throw new IllegalArgumentException("Reviewer is not assigned to paper #" + paperId + ".");
        }
        if (reviewRepository.hasSubmittedReview(paperId, reviewerId)) {
            throw new IllegalStateException("Final review has already been submitted for paper #" + paperId + ".");
        }
        // Authors may change the manuscript until the submission deadline (also enforced by check_review_deadline).
        reviewRepository.findOpenSubmissionDeadline(paperId).ifPresent(deadline -> {
            throw new IllegalStateException("Reviews can be submitted only after the submission deadline ("
                    + deadline.toString().replace('T', ' ') + "), once the final manuscript is available.");
        });
        if (req.comments() == null || req.comments().isBlank()) {
            throw new IllegalArgumentException("Review comments for authors cannot be blank.");
        }

        List<ConferenceCriterionResponse> criteria = criterionRepository.findCriteriaByPaperId(paperId);
        Map<Integer, Integer> validatedCriteria;
        BigDecimal overallScore;
        Integer legOrig;
        Integer legTech;
        Integer legEval;
        Integer legClar;

        if (!criteria.isEmpty()) {
            validatedCriteria = scoreCalculator.validateForFinal(criteria, req.criterionScores());
            overallScore = scoreCalculator.computeOverallScore(validatedCriteria);
            List<Integer> orderedValues = criteria.stream()
                    .map(c -> validatedCriteria.get(c.criterionId()))
                    .toList();
            legOrig = scoreCalculator.toLegacyFivePointScore(orderedValues.size() > 0 ? orderedValues.get(0) : null);
            legTech = scoreCalculator.toLegacyFivePointScore(orderedValues.size() > 1 ? orderedValues.get(1) : null);
            legEval = scoreCalculator.toLegacyFivePointScore(orderedValues.size() > 2 ? orderedValues.get(2) : null);
            legClar = scoreCalculator.toLegacyFivePointScore(orderedValues.size() > 3 ? orderedValues.get(3) : null);
        } else {
            validatedCriteria = Map.of();
            if (req.originalityScore() == null || req.technicalQualityScore() == null
                    || req.evaluationScore() == null || req.clarityScore() == null) {
                throw new IllegalArgumentException("All four criteria scores (1..5) are required.");
            }
            legOrig = req.originalityScore();
            legTech = req.technicalQualityScore();
            legEval = req.evaluationScore();
            legClar = req.clarityScore();
            overallScore = req.score() != null
                    ? req.score().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.valueOf(legOrig + legTech + legEval + legClar)
                            .divide(BigDecimal.valueOf(4), 2, RoundingMode.HALF_UP);
        }

        boolean clearAttachment = Boolean.TRUE.equals(req.clearAttachment());
        byte[] attachment = clearAttachment ? null : decodeAttachment(req.attachmentBase64());
        if (attachment == null && !clearAttachment) {
            attachment = reviewRepository.findDraftAttachment(paperId, reviewerId).orElse(null);
        }

        // MySQL trigger check_review_deadline validates submission_date <= Conference.review_deadline
        int reviewId = reviewRepository.insertFinalReview(
                paperId,
                reviewerId,
                overallScore,
                legOrig,
                legTech,
                legEval,
                legClar,
                trimToLength(req.confidence(), 30),
                trimToLength(req.recommendation(), 40),
                req.comments().trim(),
                req.confidentialComments(),
                attachment,
                LocalDateTime.now(ZoneOffset.UTC)
        );

        if (!validatedCriteria.isEmpty()) {
            criterionRepository.insertReviewCriterionScores(reviewId, validatedCriteria);
        }

        reviewRepository.deleteDraft(paperId, reviewerId);

        return reviewRepository.findReviewById(reviewId)
                .map(r -> r.withCriterionScores(criterionRepository.findReviewCriterionScores(reviewId)))
                .orElseThrow(() -> new ResourceNotFoundException("Review #" + reviewId + " not found after insert."));
    }

    public boolean isAuthorOfPaper(int userId, int paperId) {
        return reviewRepository.isAuthorOfPaper(userId, paperId);
    }

    public boolean isChairOfPaperConference(int userId, int paperId) {
        return reviewRepository.isChairOfPaperConference(userId, paperId);
    }

    public boolean canAccessReviewAttachment(int userId, boolean isAdmin, int reviewId) {
        return reviewRepository.canAccessReviewAttachment(userId, isAdmin, reviewId);
    }

    public List<ReviewDetailResponse> listReviewsForPaper(int paperId) {
        return reviewRepository.findReviewsByPaperId(paperId).stream()
                .map(r -> r.withCriterionScores(criterionRepository.findReviewCriterionScores(r.reviewId())))
                .toList();
    }

    public List<ConferenceCriterionResponse> listConferenceCriteria(int conferenceId) {
        return criterionRepository.findCriteriaByConferenceId(conferenceId);
    }

    public byte[] getReviewAttachment(int reviewId) {
        return reviewRepository.findReviewAttachment(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("No attachment found for review #" + reviewId + "."));
    }

    private static final int MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;
    private static final byte[] PDF_MAGIC = {'%', 'P', 'D', 'F', '-'};

    private byte[] decodeAttachment(String base64) {
        if (base64 == null || base64.isBlank()) {
            return null;
        }
        String payload = base64.contains(",") ? base64.substring(base64.indexOf(',') + 1) : base64;
        byte[] decoded;
        try {
            decoded = Base64.getDecoder().decode(payload.trim());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid base64 attachment payload.");
        }
        if (decoded.length > MAX_ATTACHMENT_BYTES) {
            throw new IllegalArgumentException("Review attachment exceeds the 20 MB limit.");
        }
        if (decoded.length < PDF_MAGIC.length
                || decoded[0] != PDF_MAGIC[0]
                || decoded[1] != PDF_MAGIC[1]
                || decoded[2] != PDF_MAGIC[2]
                || decoded[3] != PDF_MAGIC[3]
                || decoded[4] != PDF_MAGIC[4]) {
            throw new IllegalArgumentException("Review attachment must be a valid PDF file.");
        }
        return decoded;
    }

    private String trimToLength(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength);
    }
}
