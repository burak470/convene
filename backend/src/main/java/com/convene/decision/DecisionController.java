package com.convene.decision;

import com.convene.core.RequestUserResolver;
import com.convene.decision.DecisionDtos.DecisionUpdateRequest;
import com.convene.decision.DecisionDtos.PaperDecisionSummaryResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DecisionController {

    private final DecisionService decisionService;
    private final RequestUserResolver userResolver;

    public DecisionController(DecisionService decisionService, RequestUserResolver userResolver) {
        this.decisionService = decisionService;
        this.userResolver = userResolver;
    }

    @GetMapping("/conferences/{conferenceId}/papers")
    public List<PaperDecisionSummaryResponse> listConferencePapers(
            @PathVariable int conferenceId,
            @RequestParam(required = false) Integer chairId,
            @RequestHeader(value = "X-User-Id", required = false) Integer headerUserId
    ) {
        Integer resolvedChair = chairId != null ? chairId : headerUserId;
        return decisionService.listConferencePapers(conferenceId, resolvedChair);
    }

    @PatchMapping("/papers/{paperId}/decision")
    public PaperDecisionSummaryResponse updatePaperDecision(
            @PathVariable int paperId,
            @RequestHeader(value = "X-User-Id", required = false) Integer headerUserId,
            @Valid @RequestBody DecisionUpdateRequest request
    ) {
        int resolvedChairId = userResolver.resolveUserId(request.chairId(), headerUserId, "Chair");
        return decisionService.updateDecision(paperId, resolvedChairId, request.status());
    }
}
