import { apiClient } from "@/api/client";
import type { ConferenceSummaryDTO, CreateConferenceRequest } from "@/types/models";

export interface CommitteeInvitation {
  conferenceId: number;
  name: string;
  reviewDeadline: string | null;
  invitedAt: string;
  status?: string;
}

export interface DirectoryItem { id: number; name: string; affiliation?: string }

async function list(scope: string): Promise<ConferenceSummaryDTO[]> {
  return (await apiClient.get<ConferenceSummaryDTO[]>("/conferences/" + scope)).data;
}

export const conferenceApi = {
  async invitations() {
    return (await apiClient.get<CommitteeInvitation[]>("/conferences/invitations")).data;
  },
  async respond(conferenceId: number, decision: "Accepted" | "Declined") {
    await apiClient.patch("/conferences/" + conferenceId + "/invitation", { decision });
  },
  listSponsorable: () => list("sponsorable"),
  listChairConferences: () => list("chair"),
  listReviewerConferences: () => list("reviewer"),
  listOpenConferences: () => list("open"),
  async author(email: string) {
    return (await apiClient.get<{ user_id: number; name: string; email: string; affiliation: string }>(
      "/conferences/author", { params: { email } },
    )).data;
  },
  async reviewers() {
    return (await apiClient.get<DirectoryItem[]>("/conferences/reviewers")).data;
  },
  async areas() {
    return (await apiClient.get<DirectoryItem[]>("/conferences/areas")).data;
  },
  async createConference(payload: CreateConferenceRequest) {
    return (await apiClient.post<ConferenceSummaryDTO>("/conferences", payload)).data;
  },
};
