// DTOs of the program committee, bidding, COI and reviewer assignment module.
// They mirror the Java records in backend/src/main/java/com/convene/assignment/dto.

export type BidChoice = "EAGER" | "WILLING" | "NOT_WILLING" | "CONFLICT";
export type ConflictType = "OWN_PAPER" | "DECLARED" | "COAUTHOR";

export interface ConferenceRefDto {
  conferenceId: number;
  name: string;
  locationCity?: string | null;
  locationCountry?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  submissionDeadline?: string | null;
  reviewDeadline?: string | null;
}

export interface ReviewerWorkloadDto {
  reviewerId: number;
  firstName: string;
  lastName: string;
  assignedCount: number;
  completedCount: number;
  pendingCount: number;
  workloadCap: number;
}

export interface BiddingSummaryDto {
  conferenceId: number;
  conferenceName: string;
  assignedCount: number;
  workloadCap: number;
  eagerCount: number;
  willingCount: number;
  notWillingCount: number;
  conflictCount: number;
}

export interface BiddingPaperDto {
  paperId: number;
  title: string;
  trackId: number;
  trackName: string;
  abstractText: string | null;
  authors: string | null;
  affiliations: string | null;
  currentChoice: BidChoice | null;
  conflictReason: string | null;
  autoConflictType: ConflictType | null;
  autoConflictReason: string | null;
  matchesExpertise: boolean;
}

export interface BiddingOverviewDto {
  summary: BiddingSummaryDto;
  expertise: string[];
  papers: BiddingPaperDto[];
}

export interface BidChoiceRequest {
  paperId: number;
  choice: BidChoice | "NONE";
  reason?: string;
}

export interface AssignmentStatsDto {
  totalSubmissions: number;
  fullyAssigned: number;
  pendingReviewers: number;
  requiredReviewers: number;
  /** Papers the chair wrote; an administrator assigns their reviewers, so they are not in the board. */
  adminHandled: number;
}

export interface TrackDto {
  trackId: number;
  name: string;
}

export interface AssignmentPaperDto {
  paperId: number;
  title: string;
  trackId: number;
  trackName: string;
  authors: string | null;
  assignedReviewers: number;
  requiredReviewers: number;
  assignedReviewerNames: string[];
}

export interface AssignmentBoardDto {
  conferenceId: number;
  conferenceName: string;
  stats: AssignmentStatsDto;
  tracks: TrackDto[];
  papers: AssignmentPaperDto[];
}

export interface ReviewerCandidateDto {
  reviewerId: number;
  title: string | null;
  firstName: string;
  lastName: string;
  affiliation: string | null;
  expertise: string | null;
  bidLevel: Exclude<BidChoice, "CONFLICT"> | null;
  assignedCount: number;
  workloadCap: number;
  assigned: boolean;
  reviewSubmitted: boolean;
  conflictType: ConflictType | null;
  conflictReason: string | null;
  suggested: boolean;
  suggestionPriority: number | null;
}

export interface CommitteeMemberDto {
  reviewerId: number;
  title: string | null;
  firstName: string;
  lastName: string;
  email: string;
  affiliation: string | null;
  expertise: string | null;
  assignedCount: number;
  completedCount: number;
  pendingCount: number;
  workloadCap: number;
  bidCount: number;
}

/** A PC invitation that is still pending or was declined; accepted ones become committee members. */
export interface CommitteeInvitationDto {
  reviewerId: number;
  firstName: string;
  lastName: string;
  email: string;
  affiliation: string | null;
  status: "Pending" | "Declined";
  invitedAt: string;
  respondedAt: string | null;
}

// --- Chair conflict of interest: papers written by their own conference chair (admin side) ---

export type ChairPaperDecision = "Accepted" | "Rejected" | "Under Review";

export interface ChairPaperDto {
  paperId: number;
  title: string;
  status: string;
  conferenceId: number;
  conferenceName: string;
  trackName: string;
  authors: string | null;
  chairName: string;
  assignedReviewers: number;
  completedReviews: number;
  requiredReviewers: number;
  avgScore: number | null;
  scoreDisagreement: number | null;
  decisionDate: string | null;
  decidedByAdmin: boolean;
}

export interface ChairPaperReviewDto {
  reviewId: number;
  reviewerId: number;
  reviewerName: string;
  reviewerAffiliation: string | null;
  score: number | null;
  confidence: string | null;
  recommendation: string | null;
  comments: string | null;
  confidentialComments: string | null;
  submissionDate: string;
  criterionScores: { criterionId: number; name: string; minScore: number; maxScore: number; score: number }[];
}
