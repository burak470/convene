import { apiClient, USE_MOCK } from "@/api/client";
import type { UserAccount } from "@/types/models";
import { initialMockUsers } from "@/pages/auth/CreateAccount";

export const adminApi = {
  async listUsers(): Promise<UserAccount[]> {
    if (USE_MOCK) {
      return initialMockUsers;
    }
    const { data } = await apiClient.get<UserAccount[]>("/admin/users");
    return data;
  },

  async deleteUser(userId: string): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.delete(`/admin/users/${encodeURIComponent(userId)}`);
  },

  async toggleAdminRole(userId: string, isAdmin: boolean): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.patch(`/admin/users/${encodeURIComponent(userId)}/admin`, {
      isAdmin,
    });
  },

  async getConferenceReport(conferenceId: number): Promise<unknown> {
    if (USE_MOCK) return null;
    const { data } = await apiClient.get(`/admin/reports/conferences/${conferenceId}`);
    return data;
  },

  async generateConferenceReport(conferenceId: number): Promise<unknown> {
    if (USE_MOCK) return null;
    const { data } = await apiClient.post(`/admin/reports/conferences/${conferenceId}`);
    return data;
  },
};
