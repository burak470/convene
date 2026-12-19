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
