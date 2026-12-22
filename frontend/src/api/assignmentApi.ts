import { apiClient, USE_MOCK } from "@/api/client";
import { assignmentMock } from "@/api/assignmentMock";
import type {
  AssignmentBoardDto,
  BidChoiceRequest,
  BiddingOverviewDto,
  CommitteeInvitationDto,
  CommitteeMemberDto,
  ConferenceRefDto,
  ReviewerCandidateDto,
  ReviewerWorkloadDto,
} from "@/types/assignment";

// The backend reads the acting user from the session cookie that apiClient sends (withCredentials).

/**
 * The sidebar keeps conferences by display name ("SIGMOD 2026"), while the database uses ids.
 * Match the exact name first, then the acronym (first word), among the user's own conferences.
 */
export const resolveConference = (
  name: string,
  conferences: ConferenceRefDto[],
): ConferenceRefDto | null => {
  const idMatch = name.match(/#(\d+)$/);
  if (idMatch) {
    const id = Number(idMatch[1]);
    const byId = conferences.find((c) => c.conferenceId === id);
    if (byId) return byId;
  }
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
    const { data } = await apiClient.get<ConferenceRefDto[]>("/committee/conferences");
    return data;
  },

  async getExpertise(): Promise<string[]> {
    if (USE_MOCK) return assignmentMock.getExpertise();
    const { data } = await apiClient.get<string[]>("/committee/expertise");
    return data;
  },

  async addExpertise(expertise: string): Promise<string[]> {
    if (USE_MOCK) return assignmentMock.addExpertise(expertise);
    const { data } = await apiClient.post<string[]>(
      "/committee/expertise",
      { expertise },
    );
    return data;
  },

  async removeExpertise(expertise: string): Promise<string[]> {
    if (USE_MOCK) return assignmentMock.removeExpertise(expertise);
    const { data } = await apiClient.delete<string[]>("/committee/expertise", {
      params: { expertise },
    });
    return data;
  },

  async getWorkload(): Promise<ReviewerWorkloadDto> {
    if (USE_MOCK) return assignmentMock.getWorkload();
    const { data } = await apiClient.get<ReviewerWorkloadDto>("/committee/workload");
    return data;
  },

  // --- Reviewer: bidding & conflicts of interest ---

  async getBidding(conferenceId: number): Promise<BiddingOverviewDto> {
    if (USE_MOCK) return assignmentMock.getBidding(conferenceId);
    const { data } = await apiClient.get<BiddingOverviewDto>(`/conferences/${conferenceId}/bidding`);
    return data;
  },

  async saveBidding(conferenceId: number, choices: BidChoiceRequest[]): Promise<BiddingOverviewDto> {
    if (USE_MOCK) return assignmentMock.saveBidding(conferenceId, choices);
    const { data } = await apiClient.put<BiddingOverviewDto>(
      `/conferences/${conferenceId}/bidding`,
      { choices },
    );
    return data;
  },

  // --- Chair: paper assignment ---

  async listChairConferences(): Promise<ConferenceRefDto[]> {
    if (USE_MOCK) return assignmentMock.listChairConferences();
    const { data } = await apiClient.get<ConferenceRefDto[]>("/assignment/conferences");
    return data;
  },

  async getAssignmentBoard(conferenceId: number): Promise<AssignmentBoardDto> {
    if (USE_MOCK) return assignmentMock.getAssignmentBoard(conferenceId);
    const { data } = await apiClient.get<AssignmentBoardDto>(`/conferences/${conferenceId}/assignment`);
    return data;
  },

  async listCandidates(paperId: number): Promise<ReviewerCandidateDto[]> {
    if (USE_MOCK) return assignmentMock.listCandidates(paperId);
    const { data } = await apiClient.get<ReviewerCandidateDto[]>(
      `/papers/${paperId}/assignment-candidates`,
    );
    return data;
  },

  async assignReviewer(paperId: number, reviewerId: number): Promise<ReviewerCandidateDto[]> {
    if (USE_MOCK) return assignmentMock.assignReviewer(paperId, reviewerId);
    const { data } = await apiClient.post<ReviewerCandidateDto[]>(
      `/papers/${paperId}/assignments`,
      { reviewerId },
    );
    return data;
  },

  async unassignReviewer(paperId: number, reviewerId: number): Promise<ReviewerCandidateDto[]> {
    if (USE_MOCK) return assignmentMock.unassignReviewer(paperId, reviewerId);
    const { data } = await apiClient.delete<ReviewerCandidateDto[]>(
      `/papers/${paperId}/assignments/${reviewerId}`,
    );
    return data;
  },

  // --- Chair: program committee (Serves_On) ---

  async listCommittee(conferenceId: number): Promise<CommitteeMemberDto[]> {
    if (USE_MOCK) return assignmentMock.listCommittee(conferenceId);
    const { data } = await apiClient.get<CommitteeMemberDto[]>(`/conferences/${conferenceId}/committee`);
    return data;
  },

  // An invited user joins the committee only after accepting on their Invitations page.
  async listCommitteeInvitations(conferenceId: number): Promise<CommitteeInvitationDto[]> {
    if (USE_MOCK) return assignmentMock.listCommitteeInvitations(conferenceId);
    const { data } = await apiClient.get<CommitteeInvitationDto[]>(
      `/conferences/${conferenceId}/committee/invitations`,
    );
    return data;
  },

  async inviteCommitteeMember(conferenceId: number, email: string): Promise<CommitteeInvitationDto[]> {
    if (USE_MOCK) return assignmentMock.inviteCommitteeMember(conferenceId, email);
    const { data } = await apiClient.post<CommitteeInvitationDto[]>(
      `/conferences/${conferenceId}/committee/invitations`,
      { email },
    );
    return data;
  },

  async withdrawCommitteeInvitation(conferenceId: number, reviewerId: number): Promise<CommitteeInvitationDto[]> {
    if (USE_MOCK) return assignmentMock.withdrawCommitteeInvitation(conferenceId, reviewerId);
    const { data } = await apiClient.delete<CommitteeInvitationDto[]>(
      `/conferences/${conferenceId}/committee/invitations/${reviewerId}`,
    );
    return data;
  },

  async removeCommitteeMember(conferenceId: number, reviewerId: number): Promise<CommitteeMemberDto[]> {
    if (USE_MOCK) return assignmentMock.removeCommitteeMember(conferenceId, reviewerId);
    const { data } = await apiClient.delete<CommitteeMemberDto[]>(
      `/conferences/${conferenceId}/committee/${reviewerId}`,
    );
    return data;
  },
};
