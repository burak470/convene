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

export interface ConferenceCriterionDTO {
  criterionId: number;
  name: string;
  minScore: number;
  maxScore: number;
}

export interface CreateConferenceCriterionInput {
  name: string;
  minScore: number;
  maxScore: number;
}

export interface CriterionScoreInput {
  criterionId: number;
  score: number;
}

export interface CriterionScoreDTO {
  criterionId: number;
  name: string;
  minScore: number;
  maxScore: number;
  score: number;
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
  reviewCriteria: ConferenceCriterionDTO[];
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
  reviewCriteria: CreateConferenceCriterionInput[];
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
  reviewerId?: number;
  originalityScore?: number; // legacy 1..5
  technicalQualityScore?: number; // legacy 1..5
  evaluationScore?: number; // legacy 1..5
  clarityScore?: number; // legacy 1..5
  criterionScores?: CriterionScoreInput[];
  score?: number;
  confidence: string;
  recommendation: string;
  comments: string;
  confidentialComments?: string;
  attachmentBase64?: string;
  clearAttachment?: boolean;
}

export interface AssignedPaperReviewDTO {
  paperId: number;
  title: string;
  abstractText?: string;
  trackName: string;
  paperStatus: string;
  authors: string;
  institutions: string;
  reviewStatus: "Draft Saved" | "Pending Review" | "Completed";
  reviewId?: number | null;
  score?: number | null;
  originalityScore?: number | null;
  technicalQualityScore?: number | null;
  evaluationScore?: number | null;
  clarityScore?: number | null;
  confidence?: string | null;
  recommendation?: string | null;
  comments?: string | null;
  confidentialComments?: string | null;
  hasAttachment?: boolean;
  submissionDate?: string | null;
  draftSavedAt?: string | null;
  reviewDeadline?: string | null;
  criteria?: ConferenceCriterionDTO[];
  criterionScores?: CriterionScoreDTO[];
  /** Reviewers open only the latest version, and only after the submission deadline. */
  latestVersion?: number;
  submissionDeadline?: string | null;
  manuscriptAvailable?: boolean;
}

export interface DecisionRequest {
  status: "Accepted" | "Rejected" | "Under Review";
  chairId?: number;
}

export interface VenueDTO {
  venueId: number;
  roomName: string;
  capacity: number;
  building?: string | null;
}

export interface SessionPaperDTO {
  paperId: number;
  title: string;
  trackName: string;
  authors: string;
  avgScore?: number | null;
}

export interface SessionDTO {
  sessionId: number;
  title: string;
  trackName?: string | null;
  sessionChair?: string | null;
  startTime: string;
  endTime: string;
  conferenceId: number;
  venueId: number;
  roomName: string;
  building?: string | null;
  capacity: number;
  papers: SessionPaperDTO[];
  warnings?: ParallelAuthorWarningDTO[];
}

export interface CreateSessionRequest {
  title: string;
  trackName?: string;
  sessionChair?: string;
  startTime: string;
  endTime: string;
  venueId: number;
}

export interface ParallelAuthorWarningDTO {
  authorId: number;
  authorName: string;
  conflictingSessionId: number;
  conflictingSessionTitle: string;
}

export interface AssignPaperSessionResponse {
  paperId: number;
  sessionId: number | null;
  warnings: ParallelAuthorWarningDTO[];
}

export interface SponsorshipDecisionRequest {
  status: "Approved" | "Rejected";
  assignedTrackId?: number;
}

export interface AwardFundingDTO {
  sponsorshipId: number;
  sponsorName: string;
  packageType: string;
  fundedAmount: number;
}

export interface AwardDTO {
  awardId: number;
  name: string;
  awardDate?: string | null;
  description?: string | null;
  prizeAmount: number;
  conferenceId: number;
  paperId: number;
  paperTitle: string;
  trackId: number;
  trackName: string;
  authors: string;
  fundings: AwardFundingDTO[];
}

export interface ApprovedSponsorshipOptionDTO {
  sponsorshipId: number;
  sponsorId: number;
  sponsorName: string;
  packageType: string;
  offeredAmount: number;
  alreadyFundedAmount: number;
  remainingAmount: number;
  assignedTrackId?: number | null;
  hasNamingRights?: boolean;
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
