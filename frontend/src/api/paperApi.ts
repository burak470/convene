import { apiClient, USE_MOCK } from "@/api/client";
import type { AuthorManuscript, AuthorReviewData } from "@/types/models";
import { authorPaperReviewsData, initialAuthorManuscripts } from "@/data/mockData";

export const paperApi = {
  async listAuthorManuscripts(): Promise<AuthorManuscript[]> {
    if (USE_MOCK) {
      return initialAuthorManuscripts;
    }
    const { data } = await apiClient.get<AuthorManuscript[]>("/papers/mine");
    return data;
  },

  async submitPaper(manuscript: AuthorManuscript, file?: File): Promise<AuthorManuscript> {
    if (USE_MOCK) {
      return manuscript;
    }
    const formData = new FormData();
    formData.append(
      "metadata",
      new Blob([JSON.stringify(manuscript)], { type: "application/json" }),
    );
    if (file) {
      formData.append("file", file);
    }
    const { data } = await apiClient.post<AuthorManuscript>("/papers", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async uploadPaperVersion(
    paperId: string | number,
    file: File,
    revisionNote?: string,
  ): Promise<void> {
    if (USE_MOCK) return;
    const formData = new FormData();
    formData.append("file", file);
    if (revisionNote) {
      formData.append("revisionNote", revisionNote);
    }
    await apiClient.post(`/papers/${paperId}/versions`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  async getAuthorVisibleReviews(paperId: string | number): Promise<AuthorReviewData | null> {
    if (USE_MOCK) {
      return authorPaperReviewsData[String(paperId)] || null;
    }
    const { data } = await apiClient.get<AuthorReviewData>(`/papers/${paperId}/reviews`);
    return data;
  },
};
