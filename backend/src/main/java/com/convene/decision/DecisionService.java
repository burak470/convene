package com.convene.decision;

import com.convene.core.ResourceNotFoundException;
import com.convene.decision.DecisionDtos.PaperDecisionSummaryResponse;
import com.convene.decision.DecisionRepository.PaperSummaryRow;
import com.convene.review.ReviewDtos.ReviewDetailResponse;
import com.convene.review.ReviewRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Service
public class DecisionService {

    private static final Set<String> ALLOWED_STATUSES = Set.of("Accepted", "Rejected", "Under Review");

    private final DecisionRepository decisionRepository;
    private final ReviewRepository reviewRepository;

    public DecisionService(DecisionRepository decisionRepository, ReviewRepository reviewRepository) {
        this.decisionRepository = decisionRepository;
        this.reviewRepository = reviewRepository;
    }

    public List<PaperDecisionSummaryResponse> listConferencePapers(int conferenceId, Integer chairId) {
        List<PaperSummaryRow> summaries = decisionRepository.findConferencePaperSummaries(conferenceId, chairId);
        return summaries.stream()
                .map(row -> toResponse(row, reviewRepository.findReviewsByPaperId(row.paperId())))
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
        return toResponse(updated, reviewRepository.findReviewsByPaperId(paperId));
    }

    private PaperDecisionSummaryResponse toResponse(PaperSummaryRow row, List<ReviewDetailResponse> reviews) {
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
                row.avgScore(),
                row.scoreDisagreement(),
                row.decisionChairId(),
                row.decisionDate(),
                reviews
        );
    }
}
