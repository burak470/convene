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

export type { UserAccount } from "@/pages/auth/CreateAccount";
export type { SponsorAccount } from "@/pages/auth/CreateSponsor";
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
  token?: string;
  accountType: "academic" | "sponsor" | "admin";
  user?: import("@/pages/auth/CreateAccount").UserAccount;
  sponsor?: import("@/pages/auth/CreateSponsor").SponsorAccount;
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
  attendeeCount: number;
  chairId: number;
  topicTags?: string;
  submissionCount?: number;
}

export interface CreateConferenceRequest {
  name: string;
  locationCity?: string;
  locationCountry?: string;
  startDate: string;
  endDate: string;
  submissionDeadline: string;
  reviewDeadline?: string;
  registrationDeadline?: string;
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
  originalityScore: number; // 1..5
  technicalQualityScore: number; // 1..5
  evaluationScore: number; // 1..5
  clarityScore: number; // 1..5
  score?: number;
  confidence: string;
  recommendation: string;
  comments: string;
  confidentialComments?: string;
  attachmentBase64?: string;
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
  sessionChair?: string | null;
  startTime: string;
  endTime: string;
  conferenceId: number;
  venueId: number;
  roomName: string;
  building?: string | null;
  capacity: number;
  papers: SessionPaperDTO[];
}

export interface CreateSessionRequest {
  title: string;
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
