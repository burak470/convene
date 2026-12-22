package com.convene.award;

import com.convene.auth.AccessControl;
import com.convene.auth.AuthModels.Role;
import com.convene.award.AwardDtos.ApprovedSponsorshipOptionResponse;
import com.convene.award.AwardDtos.AwardResponse;
import com.convene.award.AwardDtos.CreateAwardRequest;
import com.convene.core.RequestUserResolver;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class AwardController {

    private final AwardService awardService;
    private final AccessControl access;
    private final RequestUserResolver userResolver;

    public AwardController(AwardService awardService, AccessControl access, RequestUserResolver userResolver) {
        this.awardService = awardService;
        this.access = access;
        this.userResolver = userResolver;
    }

    @GetMapping("/conferences/{conferenceId}/awards")
    public List<AwardResponse> listConferenceAwards(@PathVariable int conferenceId) {
        access.requireRole(Role.Chair);
        int chairId = userResolver.resolveUserId(null, null, "Chair");
        return awardService.listConferenceAwards(conferenceId, chairId);
    }

    @GetMapping("/conferences/{conferenceId}/awards/sponsorships")
    public List<ApprovedSponsorshipOptionResponse> listApprovedSponsorships(@PathVariable int conferenceId) {
        access.requireRole(Role.Chair);
        int chairId = userResolver.resolveUserId(null, null, "Chair");
        return awardService.listApprovedSponsorships(conferenceId, chairId);
    }

    @PostMapping("/awards")
    @ResponseStatus(HttpStatus.CREATED)
    public AwardResponse createAward(@Valid @RequestBody CreateAwardRequest request) {
        access.requireRole(Role.Chair);
        int chairId = userResolver.resolveUserId(null, null, "Chair");
        return awardService.createAward(request, chairId);
    }

    @DeleteMapping("/awards/{awardId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAward(@PathVariable int awardId) {
        access.requireRole(Role.Chair);
        int chairId = userResolver.resolveUserId(null, null, "Chair");
        awardService.deleteAward(awardId, chairId);
    }
}
