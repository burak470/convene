import { apiClient, USE_MOCK } from "@/api/client";
import type { ConferenceSummaryDTO, CreateConferenceRequest } from "@/types/models";

const MOCK_CONFERENCE_NAMES = ["SIGMOD 2026", "VLDB 2026", "ICDE 2026"];

export const conferenceApi = {
  async listChairConferences(): Promise<string[]> {
    if (USE_MOCK) {
      return MOCK_CONFERENCE_NAMES;
    }
    const { data } = await apiClient.get<ConferenceSummaryDTO[]>("/conferences/chair");
    return data.map((c) => c.name);
  },

  async listReviewerConferences(): Promise<string[]> {
    if (USE_MOCK) {
      return MOCK_CONFERENCE_NAMES;
    }
    const { data } = await apiClient.get<ConferenceSummaryDTO[]>("/conferences/reviewer");
    return data.map((c) => c.name);
  },

  async listOpenConferences(): Promise<ConferenceSummaryDTO[]> {
    if (USE_MOCK) {
      return [];
    }
    const { data } = await apiClient.get<ConferenceSummaryDTO[]>("/conferences/open");
    return data;
  },

  async createConference(payload: CreateConferenceRequest): Promise<ConferenceSummaryDTO | null> {
    if (USE_MOCK) {
      return null;
    }
    const { data } = await apiClient.post<ConferenceSummaryDTO>("/conferences", payload);
    return data;
  },
};
