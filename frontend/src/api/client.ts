import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

// Only unmerged Chair / Reviewer features use the legacy mock switch.
export const USE_PAPER_MOCK = import.meta.env.VITE_USE_PAPER_MOCK === "true";
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

const CONFERENCE_NAME_TO_ID: Record<string, number> = {
  "SIGMOD 2026": 1,
  "SIGMOD 2027": 1,
  "VLDB 2026": 2,
  "VLDB 2027": 2,
  "ICDE 2026": 3,
};

export function resolveConferenceId(conference: number | string): number {
  if (typeof conference === "number" && Number.isFinite(conference)) {
    return conference;
  }
  const text = String(conference).trim();
  const parsed = Number(text);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  const hashMatch = text.match(/#(\d+)$/);
  if (hashMatch) {
    return Number(hashMatch[1]);
  }
  return CONFERENCE_NAME_TO_ID[text] ?? 1;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "X-Requested-With": "XMLHttpRequest",
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.startsWith("/auth/")) {
      window.dispatchEvent(new Event("convene:expired"));
    }
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      "Unexpected API error";
    return Promise.reject(new Error(message));
  },
);
