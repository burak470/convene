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
  RegisterSponsorRequest,
  SponsorAuthResponse,
  SponsorLoginRequest,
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

const chairHeaders = () => ({
  "X-User-Id": localStorage.getItem("convene_user_id") || "1",
});

export const sponsorshipApi = {
  // --- Live Spring Boot DTO methods (Role 5) ---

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
      headers: chairOnly ? chairHeaders() : undefined,
    });
    return data;
  },

  async createPackageDto(payload: CreatePackageRequest): Promise<PackageCatalogDto> {
    const { data } = await apiClient.post<PackageCatalogDto>(
        "/sponsorships/packages",
        payload,
        { headers: chairHeaders() },
    );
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
      headers: chairHeaders(),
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
    const { data } = await apiClient.post<SponsorshipOverviewDto>(
        "/sponsorships",
        payload,
    );
    return data;
  },

  async getTrackOptions(sponsorshipId: number): Promise<TrackOptionDto[]> {
    const { data } = await apiClient.get<TrackOptionDto[]>(
        `/sponsorships/${sponsorshipId}/track-options`,
        { headers: chairHeaders() },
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
        { headers: chairHeaders() },
    );
    return data;
  },

  // --- Sponsor Auth endpoints ---

  async registerSponsor(payload: RegisterSponsorRequest): Promise<SponsorAuthResponse> {
    const { data } = await apiClient.post<SponsorAuthResponse>("/sponsors/register", payload);
    localStorage.setItem("convene_sponsor_id", String(data.sponsor.sponsorId));
    localStorage.setItem("convene_sponsor_name", data.sponsor.name);
    return data;
  },

  async loginSponsor(payload: SponsorLoginRequest): Promise<SponsorAuthResponse> {
    const { data } = await apiClient.post<SponsorAuthResponse>("/sponsors/login", payload);
    localStorage.setItem("convene_sponsor_id", String(data.sponsor.sponsorId));
    localStorage.setItem("convene_sponsor_name", data.sponsor.name);
    return data;
  },

  async getSponsorProfile(): Promise<SponsorProfileDto> {
    const { data } = await apiClient.get<SponsorProfileDto>("/sponsors/me");
    return data;
  },

  // --- Legacy compatibility wrappers for ConferenceContext ---

  async listPackages(conferenceId?: number): Promise<ConfSponsorshipPackage[]> {
    if (USE_MOCK) {
      return defaultSponsorshipPackages;
    }
    const list = await this.getCatalogPackages(conferenceId);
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
    const { data } = await apiClient.post<ConfSponsorshipPackage>("/sponsorships/packages", pkg, {
      headers: chairHeaders(),
    });
    return data;
  },

  async listApplications(conferenceId = 1): Promise<ConfSponsorshipApplication[]> {
    if (USE_MOCK) {
      return defaultSponsorshipApplications;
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