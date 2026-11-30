import { apiClient, USE_MOCK } from "@/api/client";
import type {
  CreateAwardRequest,
  DecisionRequest,
  PaperDecideItem,
} from "@/types/models";
import { defaultChairPapers } from "@/pages/chair/AcceptanceDecisions";

export const chairApi = {
  async listConferencePapers(conferenceId: number | string): Promise<PaperDecideItem[]> {
    if (USE_MOCK) {
      return defaultChairPapers;
    }
    const { data } = await apiClient.get<PaperDecideItem[]>(
      `/conferences/${encodeURIComponent(String(conferenceId))}/papers`,
    );
    return data;
  },

  async getReviewerSuggestions(conferenceId: number): Promise<unknown[]> {
    if (USE_MOCK) return [];
    const { data } = await apiClient.get<unknown[]>(
      `/conferences/${conferenceId}/reviewer-suggestions`,
    );
    return data;
  },

  async assignReviewer(paperId: number, reviewerId: number): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.post(`/papers/${paperId}/assignments`, { reviewerId });
  },

  async removeReviewerAssignment(paperId: number, reviewerId: number): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.delete(`/papers/${paperId}/assignments/${reviewerId}`);
  },

  async updatePaperDecision(paperId: number, payload: DecisionRequest): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.patch(`/papers/${paperId}/decision`, payload);
  },

  async listSessions(conferenceId: number): Promise<unknown[]> {
    if (USE_MOCK) return [];
    const { data } = await apiClient.get<unknown[]>(`/conferences/${conferenceId}/sessions`);
    return data;
  },

  async assignPaperToSession(paperId: number, sessionId: number | null): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.patch(`/papers/${paperId}/session`, { sessionId });
  },

  async createAward(payload: CreateAwardRequest): Promise<unknown> {
    if (USE_MOCK) return null;
    const { data } = await apiClient.post("/awards", payload);
    return data;
  },
};
