package com.convene.award;

import com.convene.award.AwardDtos.ApprovedSponsorshipOptionResponse;
import com.convene.award.AwardDtos.AwardResponse;
import com.convene.award.AwardDtos.CreateAwardRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class AwardController {

    private final AwardService awardService;

    public AwardController(AwardService awardService) {
        this.awardService = awardService;
    }

    @GetMapping("/conferences/{conferenceId}/awards")
    public List<AwardResponse> listConferenceAwards(@PathVariable int conferenceId) {
        return awardService.listConferenceAwards(conferenceId);
    }

    @GetMapping("/conferences/{conferenceId}/awards/sponsorships")
    public List<ApprovedSponsorshipOptionResponse> listApprovedSponsorships(@PathVariable int conferenceId) {
        return awardService.listApprovedSponsorships(conferenceId);
    }

    @PostMapping("/awards")
    @ResponseStatus(HttpStatus.CREATED)
    public AwardResponse createAward(@Valid @RequestBody CreateAwardRequest request) {
        return awardService.createAward(request);
    }

    @DeleteMapping("/awards/{awardId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAward(@PathVariable int awardId) {
        awardService.deleteAward(awardId);
    }
}
