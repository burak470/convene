package com.convene.decision;

import com.convene.core.ResourceNotFoundException;
import com.convene.decision.DecisionDtos.PaperDecisionSummaryResponse;
import com.convene.decision.DecisionRepository.PaperSummaryRow;
import com.convene.paper.PaperRepository;
import com.convene.review.ReviewDtos.ConferenceCriterionResponse;
import com.convene.review.ReviewDtos.ReviewDetailResponse;
import com.convene.review.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Service
public class DecisionService {

    private static final Set<String> ALLOWED_STATUSES = Set.of("Accepted", "Rejected", "Under Review");

    private final DecisionRepository decisionRepository;
    private final ReviewService reviewService;
    private final PaperRepository paperRepository;

    public DecisionService(
            DecisionRepository decisionRepository,
            ReviewService reviewService,
            PaperRepository paperRepository
    ) {
        this.decisionRepository = decisionRepository;
        this.reviewService = reviewService;
        this.paperRepository = paperRepository;
    }

    public List<PaperDecisionSummaryResponse> listConferencePapers(int conferenceId, Integer chairId) {
        if (chairId == null || !decisionRepository.isChairOfConference(chairId, conferenceId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the conference chair can view decisions.");
        }
        paperRepository.removeMissedCameraReadyPapersForConference(conferenceId);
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

        PaperSummaryRow current = decisionRepository.findPaperSummaryById(paperId, chairId)
                .orElseThrow(() -> new ResourceNotFoundException("Paper #" + paperId + " not found."));
        if (!decisionRepository.isChairOfConference(chairId, current.conferenceId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the conference chair can decide this paper.");
        }
        paperRepository.removeMissedCameraReadyPapersForConference(current.conferenceId());
        current = decisionRepository.findPaperSummaryById(paperId, chairId)
                .orElseThrow(() -> new ResourceNotFoundException("Paper #" + paperId + " not found."));
        if ("Removed".equalsIgnoreCase(current.status())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This paper missed the camera-ready deadline and has been removed from the program."
            );
        }
        if (current.isChairAuthor()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Chair cannot decide or reset their own paper; an administrator decides it."
            );
        }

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
