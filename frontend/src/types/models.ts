// Centralized domain models and API DTOs for Convene
// UI components and API services should import shared types from here
// rather than cross-importing between page files.

export type {
  Role,
  LoginMode,
  Screen,
  ConfSponsorshipPackage,
  ConfSponsorshipApplication,
} from "@/types/app";

import type { Role } from "@/types/app";

export interface UserAccount {
  user_id: number;
  roles: Role[];
  name: {
    first_name: string;
    last_name: string;
  };
  email: string;
  is_admin: boolean;
  phone_numbers: string[]; // Multivalued attribute: {phone_numbers}
  affiliation: string;
  title: string;
  created_at: string;
  address: {
    country: string;
    city: string;
    zip_code: string;
  };
}

export type Registration = Omit<UserAccount, "user_id" | "roles" | "is_admin" | "created_at"> & {
  password: string;
};

export interface SponsorRegistration {
  name: string;
  organization_type: string;
  phone_number: string[];
  email: string[];
  password: string;
}

export interface SponsorAccount {
  sponsor_id: number;
  name: string;
}

export type { AuthorManuscript } from "@/pages/author/BrowseConferences";
export type { AuthorReviewData } from "@/pages/author/AuthorReviewModal";
export type { PaperDecideItem } from "@/pages/chair/AcceptanceDecisions";

// --- Spring Boot Backend Aligned Request/Response DTOs ---

export interface AuthLoginRequest {
  email: string;
  password: string;
  accountType: "academic" | "sponsor" | "admin";
}

export interface AuthSessionResponse {
  accountType: "academic" | "sponsor" | "admin";
  user?: UserAccount | null;
  sponsor?: SponsorAccount | null;
}

export interface ConferenceSummaryDTO {
  conferenceId: number;
  name: string;
  locationCity?: string;
  locationCountry?: string;
  startDate: string;
  endDate: string;
  submissionDeadline: string;
  reviewDeadline?: string;
  registrationDeadline?: string;
  maxSubmissionsPerAuthor: number;
  maxPapersPerReviewer: number;
  cameraReadyDeadline?: string | null;
  reviewCriteria: { criterionId: number; name: string }[];
  attendeeCount: number;
  chairId: number;
  chairName: string;
  affiliation?: string;
  status: "Pending Approval" | "Approved" | "Rejected";
  requestedAt: string;
  researchArea?: string;
  daysLeft: number;
  tracks: { trackId: number; name: string; description?: string; submissions: number }[];
  submissionCount?: number;
}

export interface CreateConferenceRequest {
  name: string;
  locationCity?: string;
  locationCountry?: string;
  startDate: string;
  endDate: string;
  submissionDeadline: string;
  reviewDeadline: string;
  registrationDeadline?: string;
  maxSubmissionsPerAuthor: number;
  maxPapersPerReviewer: number;
  cameraReadyDeadline: string;
  reviewCriteria: string[];
  areaId?: number;
  reviewerIds?: number[];
  tracks: { name: string; description?: string }[];
}

export interface BidRequest {
  paperId: number;
  preference: 0 | 1 | 2; // 0 = No bid / remove, 1 = Willing, 2 = Eager
}

export interface ConflictDeclarationRequest {
  paperId: number;
  reason: string;
}

export interface ReviewSubmissionRequest {
  paperId: number;
  originalityScore: number; // 1..5
  technicalQualityScore: number; // 1..5
  evaluationScore: number; // 1..5
  clarityScore: number; // 1..5
  confidence: string;
  recommendation: string;
  comments: string;
  confidentialComments?: string;
}

export interface DecisionRequest {
  status: "Accepted" | "Rejected" | "Under Review";
}

export interface SponsorshipDecisionRequest {
  status: "Approved" | "Rejected";
  assignedTrackId?: number;
}

export interface CreateAwardRequest {
  conferenceId: number;
  paperId: number;
  name: string;
  awardDate?: string;
  description?: string;
  prizeAmount: number;
  funding?: { sponsorshipId: number; fundedAmount: number }[];
}

export interface ConferenceReport {
  tracks: { id: number; track: string; conference: string; submissions: number; accepted: number }[];
  reviewers: { id: number; name: string; inst: string; assigned: number; completed: number; timed: number; avgDays: number | null }[];
  authors: { id: number; name: string; inst: string; submissions: number; accepted: number; venues: string }[];
  generation?: { reportId: number; generatedAt: string; adminId: number };
}
