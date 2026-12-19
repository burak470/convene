// DTOs of the Author / Paper module, matching com.convene.paper.PaperDtos

export interface RegisteredUserDTO {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  affiliation?: string | null;
}

export interface PaperDTO {
  paper: {
    paperId: number;
    title: string;
    status: string;
    submissionDate: string;
    conferenceName: string;
    trackName: string;
    latestVersion: number;
    canUploadRevision: boolean;
    abstractText?: string | null;
    cameraReadyUploaded: boolean;
    visibleReviewCount: number;
  };
  keywords: string[];
  authors: {
    userId: number;
    name: string;
    email: string;
    affiliation?: string | null;
  }[];
}

export interface OpenConferenceDTO {
  conference: {
    conferenceId: number;
    conferenceName: string;
    locationCity?: string | null;
    locationCountry?: string | null;
    startDate: string;
    endDate: string;
    submissionDeadline: string;
    daysLeft: number;
    quotaUsed: number;
  };
  quotaLimit: number;
  tracks: { trackId: number; name: string; description?: string | null }[];
}

export interface SubmissionContextDTO {
  quotaUsed: number;
  quotaLimit: number;
  submitter: RegisteredUserDTO;
}

export interface PaperVersionDTO {
  versionNo: number;
  submittedAt: string;
  revisionNote?: string | null;
}

export interface AuthorReviewsDTO {
  decision: {
    paperId: number;
    title: string;
    conferenceName: string;
    trackName: string;
    latestVersion: number;
    status: "Accepted" | "Rejected";
    compositeScore?: number | null;
  };
  reviews: {
    reviewerLabel: string;
    originalityScore?: number | null;
    technicalQualityScore?: number | null;
    evaluationScore?: number | null;
    clarityScore?: number | null;
    confidence?: string | null;
    recommendation?: string | null;
    score?: number | null;
    comments?: string | null;
  }[];
}
