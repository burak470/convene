import { apiClient, resolveConferenceId, USE_MOCK } from "@/api/client";
import type {
  AssignedPaperReviewDTO,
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

  async listAssignedPapers(
    conference: number | string,
    reviewerId?: number,
  ): Promise<AssignedPaperReviewDTO[]> {
    if (USE_MOCK) return [];
    const conferenceId = resolveConferenceId(conference);
    const { data } = await apiClient.get<AssignedPaperReviewDTO[]>(
      `/conferences/${conferenceId}/reviewer/assignments`,
      reviewerId ? { params: { reviewerId } } : undefined,
    );
    return data;
  },

  async saveReviewDraft(payload: ReviewSubmissionRequest): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.put(`/papers/${payload.paperId}/reviews/draft`, payload);
  },

  async submitFinalReview(payload: ReviewSubmissionRequest): Promise<{ reviewId?: number } | null> {
    if (USE_MOCK) return null;
    const { data } = await apiClient.post<{ reviewId?: number }>(`/papers/${payload.paperId}/reviews`, payload);
    return data;
  },

  async downloadReviewAttachment(reviewId: number): Promise<void> {
    const { data } = await apiClient.get<Blob>(`/reviews/${reviewId}/attachment`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `review-${reviewId}.pdf`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  /** Saves the latest manuscript version (available to reviewers after the submission deadline). */
  async downloadManuscript(paperId: number, version: number): Promise<void> {
    const { data } = await apiClient.get<Blob>(`/papers/${paperId}/versions/${version}/file`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `paper-${paperId}-v${version}.pdf`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
