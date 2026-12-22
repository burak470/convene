import { apiClient, resolveConferenceId, USE_MOCK } from "@/api/client";
import type {
  ApprovedSponsorshipOptionDTO,
  AssignPaperSessionResponse,
  AwardDTO,
  ConferenceCriterionDTO,
  CreateAwardRequest,
  CreateSessionRequest,
  CriterionScoreDTO,
  DecisionRequest,
  PaperDecideItem,
  SessionDTO,
  VenueDTO,
} from "@/types/models";
import { defaultChairPapers } from "@/pages/chair/AcceptanceDecisions";

interface BackendReviewDetailDTO {
  reviewId: number;
  paperId: number;
  reviewerId: number;
  reviewerName: string;
  reviewerAffiliation?: string;
  score: number | null;
  originalityScore?: number | null;
  technicalQualityScore?: number | null;
  evaluationScore?: number | null;
  clarityScore?: number | null;
  confidence?: string | null;
  recommendation?: string | null;
  comments?: string | null;
  confidentialComments?: string | null;
  criterionScores?: CriterionScoreDTO[];
}

interface BackendPaperDecisionDTO {
  paperId: number;
  title: string;
  status: string;
  trackId: number;
  trackName: string;
  conferenceId: number;
  sessionId?: number | null;
  authors: string;
  isChairAuthor: boolean;
  completedReviewCount: number;
  assignedReviewerCount: number;
  avgScore: number | null;
  scoreDisagreement: number | null;
  criteria?: ConferenceCriterionDTO[];
  reviews: BackendReviewDetailDTO[];
  pendingReviewers?: { reviewerId: number; name: string; affiliation?: string | null; email?: string | null }[];
}

function unpackReviewComments(comments?: string | null) {
  if (!comments) return { summary: "", strengths: "", weaknesses: "" };
  const sumMatch = comments.match(/Summary:\n([\s\S]*?)(?=\n\n(?:Strengths|Weaknesses):|$)/);
  const strMatch = comments.match(/Strengths:\n([\s\S]*?)(?=\n\nWeaknesses:|$)/);
  const wkMatch = comments.match(/Weaknesses:\n([\s\S]*)$/);
  if (!sumMatch && !strMatch && !wkMatch) {
    return { summary: comments, strengths: "", weaknesses: "" };
  }
  return {
    summary: sumMatch ? sumMatch[1].trim() : "",
    strengths: strMatch ? strMatch[1].trim() : "",
    weaknesses: wkMatch ? wkMatch[1].trim() : "",
  };
}

function mapPaperStatusToDecision(status: string): "Accept" | "Reject" | "Pending" | "Removed" {
  if (status === "Accepted") return "Accept";
  if (status === "Rejected") return "Reject";
  if (status === "Removed") return "Removed";
  return "Pending";
}

function mapBackendPaperToDecideItem(dto: BackendPaperDecisionDTO): PaperDecideItem {
  return {
    id: dto.paperId,
    title: dto.title,
    track: dto.trackName,
    authors: dto.authors || "Unknown Authors",
    avgScore: dto.avgScore != null ? Number(dto.avgScore).toFixed(2) : "—",
    decision: mapPaperStatusToDecision(dto.status),
    requiredReviews: dto.assignedReviewerCount || 0,
    isChairAuthor: dto.isChairAuthor,
    criteria: dto.criteria || [],
    pendingReviewers: dto.pendingReviewers || [],
    reviews: (dto.reviews || []).map((r) => {
      const parsed = unpackReviewComments(r.comments);
      return {
        reviewer: r.reviewerName,
        inst: r.reviewerAffiliation || "Program Committee",
        score: r.score != null ? Number(r.score) : 0,
        recommendation: r.recommendation || "Reviewed",
        confidence: r.confidence || undefined,
        summary: parsed.summary || r.comments || "",
        strengths: parsed.strengths || "—",
        weaknesses: parsed.weaknesses || "—",
        confidentialComments: r.confidentialComments || undefined,
        criterionScores: r.criterionScores || [],
        rubric: {
          novelty: r.originalityScore ?? 0,
          rigor: r.technicalQualityScore ?? 0,
          evaluation: r.evaluationScore ?? 0,
          clarity: r.clarityScore ?? 0,
        },
      };
    }),
  };
}

export const chairApi = {
  async listConferencePapers(conference: number | string): Promise<PaperDecideItem[]> {
    if (USE_MOCK) {
      return defaultChairPapers;
    }
    const conferenceId = resolveConferenceId(conference);
    const { data } = await apiClient.get<BackendPaperDecisionDTO[]>(
      `/conferences/${conferenceId}/papers`,
    );
    return data.map(mapBackendPaperToDecideItem);
  },

  async getReviewerSuggestions(conference: number | string): Promise<unknown[]> {
    if (USE_MOCK) return [];
    const conferenceId = resolveConferenceId(conference);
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

  async updatePaperDecision(paperId: number, payload: DecisionRequest): Promise<PaperDecideItem | null> {
    if (USE_MOCK) return null;
    const { data } = await apiClient.patch<BackendPaperDecisionDTO>(
      `/papers/${paperId}/decision`,
      payload,
    );
    return mapBackendPaperToDecideItem(data);
  },

  async listVenues(): Promise<VenueDTO[]> {
    if (USE_MOCK) return [];
    const { data } = await apiClient.get<VenueDTO[]>("/venues");
    return data;
  },

  async createVenue(payload: { roomName: string; capacity: number; building?: string }): Promise<VenueDTO | null> {
    if (USE_MOCK) return null;
    const { data } = await apiClient.post<VenueDTO>("/venues", payload);
    return data;
  },

  async listSessions(conference: number | string): Promise<SessionDTO[]> {
    if (USE_MOCK) return [];
    const conferenceId = resolveConferenceId(conference);
    const { data } = await apiClient.get<SessionDTO[]>(`/conferences/${conferenceId}/sessions`);
    return data;
  },

  async createSession(
    conference: number | string,
    payload: CreateSessionRequest,
  ): Promise<SessionDTO | null> {
    if (USE_MOCK) return null;
    const conferenceId = resolveConferenceId(conference);
    const { data } = await apiClient.post<SessionDTO>(
      `/conferences/${conferenceId}/sessions`,
      payload,
    );
    return data;
  },

  async updateSession(
    sessionId: number,
    payload: CreateSessionRequest,
  ): Promise<SessionDTO | null> {
    if (USE_MOCK) return null;
    const { data } = await apiClient.put<SessionDTO>(`/sessions/${sessionId}`, payload);
    return data;
  },

  async deleteSession(sessionId: number): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.delete(`/sessions/${sessionId}`);
  },

  async assignPaperToSession(
    paperId: number,
    sessionId: number | null,
  ): Promise<AssignPaperSessionResponse> {
    if (USE_MOCK) {
      return { paperId, sessionId, warnings: [] };
    }
    const { data } = await apiClient.patch<AssignPaperSessionResponse>(
      `/papers/${paperId}/session`,
      { sessionId },
    );
    return data;
  },

  async listAwards(conference: number | string): Promise<AwardDTO[]> {
    if (USE_MOCK) return [];
    const conferenceId = resolveConferenceId(conference);
    const { data } = await apiClient.get<AwardDTO[]>(`/conferences/${conferenceId}/awards`);
    return data;
  },

  async listApprovedSponsorshipsForAwards(
    conference: number | string,
  ): Promise<ApprovedSponsorshipOptionDTO[]> {
    if (USE_MOCK) return [];
    const conferenceId = resolveConferenceId(conference);
    const { data } = await apiClient.get<ApprovedSponsorshipOptionDTO[]>(
      `/conferences/${conferenceId}/awards/sponsorships`,
    );
    return data;
  },

  async createAward(payload: CreateAwardRequest): Promise<AwardDTO | null> {
    if (USE_MOCK) return null;
    const { data } = await apiClient.post<AwardDTO>("/awards", payload);
    return data;
  },

  async deleteAward(awardId: number): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.delete(`/awards/${awardId}`);
  },
};
