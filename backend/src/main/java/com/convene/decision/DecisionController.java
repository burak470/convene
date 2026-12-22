package com.convene.decision;

import com.convene.auth.AccessControl;
import com.convene.auth.AuthModels.Role;
import com.convene.decision.DecisionDtos.DecisionUpdateRequest;
import com.convene.decision.DecisionDtos.PaperDecisionSummaryResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DecisionController {

    private final DecisionService decisionService;
    private final AccessControl access;

    public DecisionController(DecisionService decisionService, AccessControl access) {
        this.decisionService = decisionService;
        this.access = access;
    }

    @GetMapping("/conferences/{conferenceId}/papers")
    public List<PaperDecisionSummaryResponse> listConferencePapers(@PathVariable int conferenceId) {
        int chairId = access.requireRole(Role.Chair);
        return decisionService.listConferencePapers(conferenceId, chairId);
    }

    @PatchMapping("/papers/{paperId}/decision")
    public PaperDecisionSummaryResponse updatePaperDecision(
            @PathVariable int paperId,
            @Valid @RequestBody DecisionUpdateRequest request
    ) {
        int chairId = access.requireRole(Role.Chair);
        return decisionService.updateDecision(paperId, chairId, request.status());
    }
}
