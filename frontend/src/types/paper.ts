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
