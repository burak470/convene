import { apiClient } from "@/api/client";
import type { UserAccount, ConferenceSummaryDTO, ConferenceReport, CreateConferenceRequest } from "@/types/models";
import type { ResearchArea } from "@/pages/admin/AdminResearchAreas";

export const adminApi = {
  async listUsers(): Promise<UserAccount[]> {
    const { data } = await apiClient.get<UserAccount[]>("/admin/users");
    return data;
  },

  async deleteUser(userId: number): Promise<void> {
    await apiClient.delete(`/admin/users/${encodeURIComponent(userId)}`);
  },

  async grantRole(id: number, role: "Reviewer" | "Chair") {
    await apiClient.put("/admin/users/" + id + "/roles/" + role);
  },

  async toggleAdminRole(userId: number, isAdmin: boolean): Promise<void> {
    await apiClient.patch(`/admin/users/${encodeURIComponent(userId)}/admin`, {
      isAdmin,
    });
  },

  async conferences(): Promise<ConferenceSummaryDTO[]> {
    return (await apiClient.get<ConferenceSummaryDTO[]>("/admin/conferences")).data;
  },
  async createConference(chairId: number, conference: CreateConferenceRequest) {
    return (await apiClient.post<ConferenceSummaryDTO>("/admin/conferences", { chairId, conference })).data;
  },
  async deleteConference(id: number) {
    await apiClient.delete("/admin/conferences/" + id);
  },
  async decide(id: string, status: "Approved" | "Rejected") {
    await apiClient.patch("/admin/conferences/" + id, { status });
  },
  async areas() {
    return (await apiClient.get<ResearchArea[]>("/admin/areas")).data;
  },
  async createArea(name: string, description: string) {
    await apiClient.post("/admin/areas", { name, description });
  },
  async deleteArea(id: string) {
    await apiClient.delete("/admin/areas/" + encodeURIComponent(id));
  },
  async getConferenceReport(id?: number) {
    return (await apiClient.get<ConferenceReport>("/admin/reports/conferences" + (id ? "/" + id : ""))).data;
  },
  async generateConferenceReport(id: number) {
    return (await apiClient.post<ConferenceReport>("/admin/reports/conferences/" + id)).data;
  },
};
