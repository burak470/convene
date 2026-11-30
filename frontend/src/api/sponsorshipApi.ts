import { apiClient, USE_MOCK } from "@/api/client";
import type {
  ConfSponsorshipApplication,
  ConfSponsorshipPackage,
  SponsorshipDecisionRequest,
} from "@/types/models";
import {
  defaultSponsorshipApplications,
  defaultSponsorshipPackages,
} from "@/data/mockData";

export const sponsorshipApi = {
  async listPackages(conferenceId?: number): Promise<ConfSponsorshipPackage[]> {
    if (USE_MOCK) {
      return defaultSponsorshipPackages;
    }
    const { data } = await apiClient.get<ConfSponsorshipPackage[]>("/sponsorships/packages", {
      params: conferenceId ? { conferenceId } : undefined,
    });
    return data;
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
    const { data } = await apiClient.get<ConfSponsorshipApplication[]>("/sponsorships", {
      params: conferenceId ? { conferenceId } : undefined,
    });
    return data;
  },

  async submitApplication(
    application: ConfSponsorshipApplication,
  ): Promise<ConfSponsorshipApplication> {
    if (USE_MOCK) return application;
    const { data } = await apiClient.post<ConfSponsorshipApplication>(
      "/sponsorships",
      application,
    );
    return data;
  },

  async decideApplication(
    sponsorshipId: number,
    payload: SponsorshipDecisionRequest,
  ): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.patch(`/sponsorships/${sponsorshipId}/status`, payload);
  },
};
