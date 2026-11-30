import { apiClient, USE_MOCK } from "@/api/client";
import type {
  AuthLoginRequest,
  AuthSessionResponse,
  SponsorAccount,
  UserAccount,
} from "@/types/models";
import { initialMockUsers } from "@/pages/auth/CreateAccount";
import { initialMockSponsors } from "@/pages/auth/CreateSponsor";

export const authApi = {
  async login(payload: AuthLoginRequest): Promise<AuthSessionResponse> {
    if (USE_MOCK) {
      if (payload.accountType === "sponsor") {
        const sponsor =
          initialMockSponsors.find((s) => s.email.includes(payload.email)) ||
          initialMockSponsors[0];
        return { accountType: "sponsor", sponsor };
      }
      const user =
        initialMockUsers.find((u) => u.email === payload.email) || initialMockUsers[0];
      return { accountType: payload.accountType, user };
    }
    const { data } = await apiClient.post<AuthSessionResponse>("/auth/login", payload);
    return data;
  },

  async registerAcademic(user: UserAccount): Promise<UserAccount> {
    if (USE_MOCK) {
      return user;
    }
    const { data } = await apiClient.post<UserAccount>("/auth/register", user);
    return data;
  },

  async registerSponsor(sponsor: SponsorAccount): Promise<SponsorAccount> {
    if (USE_MOCK) {
      return sponsor;
    }
    const { data } = await apiClient.post<SponsorAccount>("/auth/register/sponsor", sponsor);
    return data;
  },

  async requestPasswordReset(email: string): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.post("/auth/forgot-password", { email });
  },

  async logout(): Promise<void> {
    localStorage.removeItem("convene_token");
    if (USE_MOCK) return;
    await apiClient.post("/auth/logout");
  },

  async getCurrentSession(): Promise<AuthSessionResponse | null> {
    if (USE_MOCK) return null;
    const { data } = await apiClient.get<AuthSessionResponse>("/auth/me");
    return data;
  },
};
