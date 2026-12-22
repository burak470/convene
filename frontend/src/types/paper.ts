// DTOs of the Author / Paper module, matching com.convene.paper.PaperDtos

export interface PaperDTO {
  paper: {
    paperId: number;
    title: string;
    status: string;
    submissionDate: string;
    conferenceId: number;
    conferenceName: string;
    trackId: number;
    trackName: string;
    latestVersion: number;
    canUploadRevision: boolean;
    abstractText?: string | null;
    cameraReadyUploaded: boolean;
    canUploadCameraReady: boolean;
    cameraReadyDeadline?: string | null;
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
    status: "Accepted" | "Rejected" | "Removed";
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
    criterionScores?: {
      name: string;
      score: number;
      minScore: number;
      maxScore: number;
    }[];
  }[];
}
