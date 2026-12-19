import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

// Defaults to mock mode so the React UI runs standalone before Spring Boot endpoints are built.
// Set VITE_USE_MOCK=false in frontend/.env to switch to live backend calls.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

const CONFERENCE_NAME_TO_ID: Record<string, number> = {
  "SIGMOD 2026": 1,
  "VLDB 2026": 2,
  "ICDE 2026": 3,
};

export function resolveConferenceId(conference: number | string): number {
  if (typeof conference === "number" && Number.isFinite(conference)) {
    return conference;
  }
  const parsed = Number(conference);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  return CONFERENCE_NAME_TO_ID[String(conference).trim()] ?? 1;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("convene_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const userId =
    localStorage.getItem("convene_user_id") || import.meta.env.VITE_DEFAULT_USER_ID;
  if (userId) {
    config.headers["X-User-Id"] = String(userId);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      "Unexpected API error";
    return Promise.reject(new Error(message));
  },
);
