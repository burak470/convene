package com.convene.decision;

import com.convene.core.ResourceNotFoundException;
import com.convene.decision.DecisionDtos.PaperDecisionSummaryResponse;
import com.convene.decision.DecisionRepository.PaperSummaryRow;
import com.convene.review.ReviewDtos.ConferenceCriterionResponse;
import com.convene.review.ReviewDtos.ReviewDetailResponse;
import com.convene.review.ReviewService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Service
public class DecisionService {

    private static final Set<String> ALLOWED_STATUSES = Set.of("Accepted", "Rejected", "Under Review");

    private final DecisionRepository decisionRepository;
    private final ReviewService reviewService;

    public DecisionService(DecisionRepository decisionRepository, ReviewService reviewService) {
        this.decisionRepository = decisionRepository;
        this.reviewService = reviewService;
    }

    public List<PaperDecisionSummaryResponse> listConferencePapers(int conferenceId, Integer chairId) {
        List<ConferenceCriterionResponse> criteria = reviewService.listConferenceCriteria(conferenceId);
        List<PaperSummaryRow> summaries = decisionRepository.findConferencePaperSummaries(conferenceId, chairId);
        return summaries.stream()
                .map(row -> toResponse(row, criteria, reviewService.listReviewsForPaper(row.paperId())))
                .toList();
    }

    @Transactional
    public PaperDecisionSummaryResponse updateDecision(int paperId, int chairId, String status) {
        if (!ALLOWED_STATUSES.contains(status)) {
            throw new IllegalArgumentException(
                    "Invalid decision status '" + status + "'. Allowed values: Accepted, Rejected, Under Review."
            );
        }

        decisionRepository.findPaperSummaryById(paperId, chairId)
                .orElseThrow(() -> new ResourceNotFoundException("Paper #" + paperId + " not found."));

        LocalDate decisionDate = "Under Review".equals(status) ? null : LocalDate.now();
        // MySQL trigger check_paper_decision enforces:
        // 1) chair cannot decide on their own paper (Writes)
        // 2) all assigned reviewers must complete their reviews before Accepted/Rejected
        decisionRepository.updatePaperDecision(paperId, status, chairId, decisionDate);

        PaperSummaryRow updated = decisionRepository.findPaperSummaryById(paperId, chairId)
                .orElseThrow(() -> new ResourceNotFoundException("Paper #" + paperId + " not found."));
        List<ConferenceCriterionResponse> criteria = reviewService.listConferenceCriteria(updated.conferenceId());
        return toResponse(updated, criteria, reviewService.listReviewsForPaper(paperId));
    }

    private PaperDecisionSummaryResponse toResponse(
            PaperSummaryRow row,
            List<ConferenceCriterionResponse> criteria,
            List<ReviewDetailResponse> reviews
    ) {
        // The chair's own paper is handled by an administrator (14_chair_coi_admin.sql): its reviews,
        // reviewer names and scores stay hidden from the chair.
        boolean hidden = row.isChairAuthor();
        return new PaperDecisionSummaryResponse(
                row.paperId(),
                row.title(),
                row.status(),
                row.trackId(),
                row.trackName(),
                row.conferenceId(),
                row.sessionId(),
                row.authors(),
                row.isChairAuthor(),
                row.completedReviewCount(),
                row.assignedReviewerCount(),
                hidden ? null : row.avgScore(),
                hidden ? null : row.scoreDisagreement(),
                row.decisionChairId(),
                row.decisionDate(),
                criteria,
                hidden ? List.of() : reviews,
                // who still owes a review; hidden from a chair-author like the reviews themselves
                hidden ? List.of() : decisionRepository.findPendingReviewers(row.paperId())
        );
    }
}
