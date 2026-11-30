import { apiClient, USE_MOCK } from "@/api/client";
import type {
  BidRequest,
  ConflictDeclarationRequest,
  ReviewSubmissionRequest,
} from "@/types/models";

export const reviewerApi = {
  async submitBid(payload: BidRequest): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.put(`/papers/${payload.paperId}/bids`, {
      preference: payload.preference,
    });
  },

  async declareConflict(payload: ConflictDeclarationRequest): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.post(`/papers/${payload.paperId}/conflicts`, {
      reason: payload.reason,
    });
  },

  async removeConflict(paperId: number): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.delete(`/papers/${paperId}/conflicts`);
  },

  async listAssignedPapers(conferenceId: number): Promise<unknown[]> {
    if (USE_MOCK) return [];
    const { data } = await apiClient.get<unknown[]>(
      `/conferences/${conferenceId}/reviewer/assignments`,
    );
    return data;
  },

  async saveReviewDraft(payload: ReviewSubmissionRequest): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.put(`/papers/${payload.paperId}/reviews/draft`, payload);
  },

  async submitFinalReview(payload: ReviewSubmissionRequest): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.post(`/papers/${payload.paperId}/reviews`, payload);
  },
};
