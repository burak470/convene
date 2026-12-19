import { apiClient, USE_MOCK } from "@/api/client";
import { assignmentMock } from "@/api/assignmentMock";
import type {
  AssignmentBoardDto,
  BidChoiceRequest,
  BiddingOverviewDto,
  CommitteeMemberDto,
  ConferenceRefDto,
  ReviewerCandidateDto,
  ReviewerWorkloadDto,
} from "@/types/assignment";

// The logged-in user is sent in the X-User-Id header, like the sponsorship module.
const userHeaders = () => ({
  "X-User-Id": localStorage.getItem("convene_user_id") || "1",
});

/**
 * The sidebar keeps conferences by display name ("SIGMOD 2026"), while the database uses ids.
 * Match the exact name first, then the acronym (first word), among the user's own conferences.
 */
export const resolveConference = (
  name: string,
  conferences: ConferenceRefDto[],
): ConferenceRefDto | null => {
  const lower = name.trim().toLowerCase();
  const exact = conferences.find((c) => c.name.toLowerCase() === lower);
  if (exact) return exact;
  const acronym = lower.split(/\s+/)[0];
  return conferences.find((c) => c.name.toLowerCase().split(/\s+/)[0] === acronym) ?? null;
};

export const assignmentApi = {
  // --- Reviewer: committee memberships, expertise, workload ---

  async listCommitteeConferences(): Promise<ConferenceRefDto[]> {
    if (USE_MOCK) return assignmentMock.listCommitteeConferences();
    const { data } = await apiClient.get<ConferenceRefDto[]>("/committee/conferences", {
      headers: userHeaders(),
    });
    return data;
  },

  async getExpertise(): Promise<string[]> {
    if (USE_MOCK) return assignmentMock.getExpertise();
    const { data } = await apiClient.get<string[]>("/committee/expertise", { headers: userHeaders() });
    return data;
  },

  async addExpertise(expertise: string): Promise<string[]> {
    if (USE_MOCK) return assignmentMock.addExpertise(expertise);
    const { data } = await apiClient.post<string[]>(
      "/committee/expertise",
      { expertise },
      { headers: userHeaders() },
    );
    return data;
  },

  async removeExpertise(expertise: string): Promise<string[]> {
    if (USE_MOCK) return assignmentMock.removeExpertise(expertise);
    const { data } = await apiClient.delete<string[]>("/committee/expertise", {
      params: { expertise },
      headers: userHeaders(),
    });
    return data;
  },

  async getWorkload(): Promise<ReviewerWorkloadDto> {
    if (USE_MOCK) return assignmentMock.getWorkload();
    const { data } = await apiClient.get<ReviewerWorkloadDto>("/committee/workload", {
      headers: userHeaders(),
    });
    return data;
  },

  // --- Reviewer: bidding & conflicts of interest ---

  async getBidding(conferenceId: number): Promise<BiddingOverviewDto> {
    if (USE_MOCK) return assignmentMock.getBidding(conferenceId);
    const { data } = await apiClient.get<BiddingOverviewDto>(`/conferences/${conferenceId}/bidding`, {
      headers: userHeaders(),
    });
    return data;
  },

  async saveBidding(conferenceId: number, choices: BidChoiceRequest[]): Promise<BiddingOverviewDto> {
    if (USE_MOCK) return assignmentMock.saveBidding(conferenceId, choices);
    const { data } = await apiClient.put<BiddingOverviewDto>(
      `/conferences/${conferenceId}/bidding`,
      { choices },
      { headers: userHeaders() },
    );
    return data;
  },

  // --- Chair: paper assignment ---

  async listChairConferences(): Promise<ConferenceRefDto[]> {
    if (USE_MOCK) return assignmentMock.listChairConferences();
    const { data } = await apiClient.get<ConferenceRefDto[]>("/assignment/conferences", {
      headers: userHeaders(),
    });
    return data;
  },

  async getAssignmentBoard(conferenceId: number): Promise<AssignmentBoardDto> {
    if (USE_MOCK) return assignmentMock.getAssignmentBoard(conferenceId);
    const { data } = await apiClient.get<AssignmentBoardDto>(`/conferences/${conferenceId}/assignment`, {
      headers: userHeaders(),
    });
    return data;
  },

  async listCandidates(paperId: number): Promise<ReviewerCandidateDto[]> {
    if (USE_MOCK) return assignmentMock.listCandidates(paperId);
    const { data } = await apiClient.get<ReviewerCandidateDto[]>(
      `/papers/${paperId}/assignment-candidates`,
      { headers: userHeaders() },
    );
    return data;
  },

  async assignReviewer(paperId: number, reviewerId: number): Promise<ReviewerCandidateDto[]> {
    if (USE_MOCK) return assignmentMock.assignReviewer(paperId, reviewerId);
    const { data } = await apiClient.post<ReviewerCandidateDto[]>(
      `/papers/${paperId}/assignments`,
      { reviewerId },
      { headers: userHeaders() },
    );
    return data;
  },

  async unassignReviewer(paperId: number, reviewerId: number): Promise<ReviewerCandidateDto[]> {
    if (USE_MOCK) return assignmentMock.unassignReviewer(paperId, reviewerId);
    const { data } = await apiClient.delete<ReviewerCandidateDto[]>(
      `/papers/${paperId}/assignments/${reviewerId}`,
      { headers: userHeaders() },
    );
    return data;
  },

  // --- Chair: program committee (Serves_On) ---

  async listCommittee(conferenceId: number): Promise<CommitteeMemberDto[]> {
    if (USE_MOCK) return assignmentMock.listCommittee(conferenceId);
    const { data } = await apiClient.get<CommitteeMemberDto[]>(`/conferences/${conferenceId}/committee`, {
      headers: userHeaders(),
    });
    return data;
  },

  async addCommitteeMember(conferenceId: number, email: string): Promise<CommitteeMemberDto[]> {
    if (USE_MOCK) return assignmentMock.addCommitteeMember(conferenceId, email);
    const { data } = await apiClient.post<CommitteeMemberDto[]>(
      `/conferences/${conferenceId}/committee`,
      { email },
      { headers: userHeaders() },
    );
    return data;
  },

  async removeCommitteeMember(conferenceId: number, reviewerId: number): Promise<CommitteeMemberDto[]> {
    if (USE_MOCK) return assignmentMock.removeCommitteeMember(conferenceId, reviewerId);
    const { data } = await apiClient.delete<CommitteeMemberDto[]>(
      `/conferences/${conferenceId}/committee/${reviewerId}`,
      { headers: userHeaders() },
    );
    return data;
  },
};
