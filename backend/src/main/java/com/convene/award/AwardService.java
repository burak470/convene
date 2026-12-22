package com.convene.award;

import com.convene.award.AwardDtos.*;
import com.convene.award.AwardRepository.AwardRow;
import com.convene.core.ResourceNotFoundException;
import com.convene.paper.PaperRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class AwardService {

    private final AwardRepository awardRepository;
    private final PaperRepository paperRepository;

    public AwardService(AwardRepository awardRepository, PaperRepository paperRepository) {
        this.awardRepository = awardRepository;
        this.paperRepository = paperRepository;
    }

    public List<AwardResponse> listConferenceAwards(int conferenceId, int chairId) {
        requireConferenceChair(chairId, conferenceId);
        paperRepository.removeMissedCameraReadyPapersForConference(conferenceId);
        return awardRepository.findAwardsByConference(conferenceId).stream()
                .map(row -> toResponse(row, awardRepository.findFundingsByAwardId(row.awardId())))
                .toList();
    }

    public List<ApprovedSponsorshipOptionResponse> listApprovedSponsorships(int conferenceId, int chairId) {
        requireConferenceChair(chairId, conferenceId);
        return awardRepository.findApprovedSponsorshipsForConference(conferenceId);
    }

    @Transactional
    public AwardResponse createAward(CreateAwardRequest req, int chairId) {
        requireConferenceChair(chairId, req.conferenceId());
        paperRepository.removeMissedCameraReadyPapersForConference(req.conferenceId());
        if (req.funding() != null && !req.funding().isEmpty()) {
            BigDecimal totalFunded = BigDecimal.ZERO;
            for (FundingAllocationRequest f : req.funding()) {
                BigDecimal remaining = awardRepository
                        .findApprovedSponsorshipRemaining(f.sponsorshipId(), req.conferenceId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Sponsorship #" + f.sponsorshipId() + " is not an Approved sponsorship for conference #" + req.conferenceId() + "."
                        ));
                if (f.fundedAmount().compareTo(remaining) > 0) {
                    throw new IllegalStateException(
                            "Funding amount " + f.fundedAmount() + " exceeds remaining budget (" + remaining + ") for sponsorship #" + f.sponsorshipId() + "."
                    );
                }
                totalFunded = totalFunded.add(f.fundedAmount());
            }
            if (totalFunded.compareTo(req.prizeAmount()) > 0) {
                throw new IllegalArgumentException(
                        "Total sponsor funding (" + totalFunded + ") cannot exceed award prize amount (" + req.prizeAmount() + ")."
                );
            }
        }

        // MySQL trigger check_award_per_track enforces:
        // 1) paper is Accepted and belongs to req.conferenceId()
        // 2) no other award already exists for a paper in the same track
        int awardId = awardRepository.insertAward(
                req.name().trim(),
                req.awardDate() != null ? req.awardDate() : LocalDate.now(),
                req.description(),
                req.prizeAmount(),
                req.conferenceId(),
                req.paperId()
        );

        if (req.funding() != null) {
            for (FundingAllocationRequest f : req.funding()) {
                awardRepository.insertFunding(f.sponsorshipId(), awardId, f.fundedAmount());
            }
        }

        AwardRow created = awardRepository.findAwardById(awardId)
                .orElseThrow(() -> new ResourceNotFoundException("Award #" + awardId + " not found after insert."));
        return toResponse(created, awardRepository.findFundingsByAwardId(awardId));
    }

    @Transactional
    public void deleteAward(int awardId, int chairId) {
        int conferenceId = awardRepository.findConferenceIdByAwardId(awardId)
                .orElseThrow(() -> new ResourceNotFoundException("Award #" + awardId + " not found."));
        requireConferenceChair(chairId, conferenceId);
        int deleted = awardRepository.deleteAward(awardId);
        if (deleted == 0) {
            throw new ResourceNotFoundException("Award #" + awardId + " not found.");
        }
    }

    private void requireConferenceChair(int chairId, int conferenceId) {
        if (!awardRepository.isChairOfConference(chairId, conferenceId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the conference chair can manage awards.");
        }
    }

    private AwardResponse toResponse(AwardRow row, List<AwardFundingResponse> fundings) {
        return new AwardResponse(
                row.awardId(),
                row.name(),
                row.awardDate(),
                row.description(),
                row.prizeAmount(),
                row.conferenceId(),
                row.paperId(),
                row.paperTitle(),
                row.trackId(),
                row.trackName(),
                row.authors(),
                fundings
        );
    }
}
