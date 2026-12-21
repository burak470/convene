import { apiClient, USE_MOCK } from "@/api/client";
import type {
  ConfSponsorshipApplication,
  ConfSponsorshipPackage,
  SponsorshipDecisionRequest,
} from "@/types/models";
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
import {
  defaultSponsorshipApplications,
  defaultSponsorshipPackages,
} from "@/data/mockData";

export const sponsorshipApi = {
  // --- Live Spring Boot DTO methods (authenticated via HTTP session cookie) ---

  async getBenefits(): Promise<BenefitDto[]> {
    if (USE_MOCK) return [];
    const { data } = await apiClient.get<BenefitDto[]>("/sponsorships/benefits");
    return data;
  },

  async getCatalogPackages(
    conferenceId?: number,
    chairOnly = false,
  ): Promise<PackageCatalogDto[]> {
    if (chairOnly && USE_MOCK) return [];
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
    if (USE_MOCK) return [];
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

  // --- Compatibility wrappers for ConferenceContext ---

  async listPackages(conferenceId?: number): Promise<ConfSponsorshipPackage[]> {
    if (USE_MOCK) {
      return defaultSponsorshipPackages;
    }
    const list = await this.getCatalogPackages(conferenceId, conferenceId !== undefined);
    return list.map((p) => ({
      id: String(p.packageId),
      conference: p.conferenceName,
      tier: p.packageType,
      minAmount: Number(p.packageCost),
      benefits: p.description || p.benefits || "",
      spots: p.spotsRemaining !== null ? p.approvedSponsors + p.spotsRemaining : 0,
      confirmed: p.approvedSponsors,
      hasAwardNamingRight: p.hasNamingRights,
    }));
  },

  async createPackage(pkg: ConfSponsorshipPackage): Promise<ConfSponsorshipPackage> {
    if (USE_MOCK) return pkg;
    const { data } = await apiClient.post<ConfSponsorshipPackage>("/sponsorships/packages", pkg);
    return data;
  },

  async listApplications(conferenceId?: number): Promise<ConfSponsorshipApplication[]> {
    if (USE_MOCK) {
      return defaultSponsorshipApplications;
    }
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

  async submitApplication(
    application: ConfSponsorshipApplication,
  ): Promise<ConfSponsorshipApplication> {
    if (USE_MOCK) return application;
    return application;
  },

  async decideApplication(
    sponsorshipId: number,
    payload: SponsorshipDecisionRequest,
  ): Promise<void> {
    if (USE_MOCK) return;
    await this.decideSponsorship(sponsorshipId, payload);
  },
};