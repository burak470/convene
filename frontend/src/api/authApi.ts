import { apiClient } from "@/api/client";
import type {
  AuthLoginRequest,
  Registration,
  AuthSessionResponse,
  SponsorAccount,
  SponsorRegistration,
  UserAccount,
} from "@/types/models";
export const authApi = {
  async login(payload: AuthLoginRequest): Promise<AuthSessionResponse> {
    const { data } = await apiClient.post<AuthSessionResponse>("/auth/login", payload);
    return data;
  },

  async registerAcademic(user: Registration): Promise<UserAccount> {
    const { data } = await apiClient.post<UserAccount>("/auth/register", user);
    return data;
  },

  async registerSponsor(sponsor: SponsorRegistration): Promise<SponsorAccount> {
    const { data } = await apiClient.post<SponsorAccount>("/auth/register/sponsor", sponsor);
    return data;
  },

  async requestPasswordReset(email: string): Promise<void> {
    await apiClient.post("/auth/forgot-password", { email });
  },

  async resetPassword(token: string, password: string): Promise<void> {
    await apiClient.post("/auth/reset-password", { token, password });
  },

  async logout(): Promise<void> {
    await apiClient.post("/auth/logout");
  },

  async getCurrentSession(): Promise<AuthSessionResponse | null> {
    const { data } = await apiClient.get<AuthSessionResponse | "">("/auth/me");
    return data || null;
  },
};
