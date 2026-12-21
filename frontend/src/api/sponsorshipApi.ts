import { apiClient } from "@/api/client";
import type { ConfSponsorshipApplication } from "@/types/models";
import type {
  BenefitDto,
  CreatePackageRequest,
  CreateSponsorshipRequest,
  PackageCatalogDto,
  SponsorPortfolioResponse,
  SponsorProfileDto,
  SponsorshipDecisionRequestDto,
  SponsorshipOverviewDto,
  TrackOptionDto,
} from "@/types/sponsorship";
export const sponsorshipApi = {
  // --- Live Spring Boot DTO methods (authenticated via HTTP session cookie) ---

  async getBenefits(): Promise<BenefitDto[]> {
    const { data } = await apiClient.get<BenefitDto[]>("/sponsorships/benefits");
    return data;
  },

  async getCatalogPackages(
    conferenceId?: number,
    chairOnly = false,
  ): Promise<PackageCatalogDto[]> {
    const { data } = await apiClient.get<PackageCatalogDto[]>("/sponsorships/packages", {
      params: {
        ...(conferenceId !== undefined ? { conferenceId } : {}),
        ...(chairOnly ? { chairOnly: true } : {}),
      },
    });
    return data;
  },

  async createPackageDto(payload: CreatePackageRequest): Promise<PackageCatalogDto> {
    const { data } = await apiClient.post<PackageCatalogDto>("/sponsorships/packages", payload);
    return data;
  },

  async getPackageTracks(packageId: number): Promise<TrackOptionDto[]> {
    const { data } = await apiClient.get<TrackOptionDto[]>(
      `/sponsorships/packages/${packageId}/tracks`,
    );
    return data;
  },

  async getChairApplications(conferenceId: number): Promise<SponsorshipOverviewDto[]> {
    const { data } = await apiClient.get<SponsorshipOverviewDto[]>("/sponsorships", {
      params: { conferenceId },
    });
    return data;
  },

  async submitGeneralOffer(conferenceId: number, offer: Omit<CreateSponsorshipRequest, "packageId">) {
    return (await apiClient.post<SponsorshipOverviewDto>(
      "/sponsorships/conferences/" + conferenceId + "/offers", offer,
    )).data;
  },

  async withdrawApplication(sponsorshipId: number): Promise<void> {
    await apiClient.delete("/sponsorships/mine/" + sponsorshipId);
  },

  async getMyPortfolio(): Promise<SponsorPortfolioResponse> {
    const { data } = await apiClient.get<SponsorPortfolioResponse>("/sponsorships/mine");
    return data;
  },

  async submitSponsorshipDto(
    payload: CreateSponsorshipRequest,
  ): Promise<SponsorshipOverviewDto> {
    const { data } = await apiClient.post<SponsorshipOverviewDto>("/sponsorships", payload);
    return data;
  },

  async getTrackOptions(sponsorshipId: number): Promise<TrackOptionDto[]> {
    const { data } = await apiClient.get<TrackOptionDto[]>(
      `/sponsorships/${sponsorshipId}/track-options`,
    );
    return data;
  },

  async decideSponsorship(
    sponsorshipId: number,
    payload: SponsorshipDecisionRequestDto,
  ): Promise<SponsorshipOverviewDto> {
    const { data } = await apiClient.patch<SponsorshipOverviewDto>(
      `/sponsorships/${sponsorshipId}/status`,
      payload,
    );
    return data;
  },

  async getSponsorProfile(): Promise<SponsorProfileDto> {
    const { data } = await apiClient.get<SponsorProfileDto>("/sponsors/me");
    return data;
  },

  async listApplications(conferenceId?: number): Promise<ConfSponsorshipApplication[]> {
    if (conferenceId === undefined) {
      return [];
    }
    const list = await this.getChairApplications(conferenceId);
    return list.map((a) => ({
      id: a.sponsorshipId,
      company: a.sponsorName,
      conference: a.conferenceName,
      tier: a.packageType,
      amountPaid: Number(a.offeredAmount),
      contact: a.contactEmail || "",
      status: a.status,
      date: a.contractDate,
      notes: a.notes || "",
      preferredTracks: a.preferredTracks,
      hasAwardNamingRight: a.hasNamingRights,
      awardNamingCitation: a.awardTitle || undefined,
      assignedTrack: a.assignedTrackName || undefined,
    }));
  },
};