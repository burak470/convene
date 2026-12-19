import { apiClient, USE_MOCK } from "@/api/client";
import { authorPaperReviewsData } from "@/data/mockData";
import {
  initialOpenConferences,
  type CoAuthor,
  type OpenConference,
} from "@/pages/author/BrowseConferences";
import type { AuthorManuscript, AuthorReviewData, UserAccount } from "@/types/models";
import type {
  AuthorReviewsDTO,
  OpenConferenceDTO,
  PaperDTO,
  PaperVersionDTO,
  RegisteredUserDTO,
  SubmissionContextDTO,
} from "@/types/paper";

export interface SubmissionContext {
  submitter: CoAuthor;
  quotaUsed: number;
  quotaLimit: number;
}

const MOCK_SUBMITTER: CoAuthor = {
  id: "lead-author",
  name: "Arda Gül",
  email: "arda@bilkent.edu.tr",
  affiliation: "Bilkent University",
  isCorresponding: true,
};

/** Same limit as the check_author_quota trigger. */
const AUTHOR_QUOTA = 5;

const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };

// The API sends UTC date-times without a zone suffix.
const formatDate = (iso: string): string =>
  new Date(iso.includes("T") ? `${iso}Z` : iso).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "2-digit",
    year: "numeric",
  });

const seasonOf = (isoDate: string): string => {
  const [year, month] = isoDate.split("-").map(Number);
  if (month <= 2) return `Winter ${year}`;
  if (month <= 5) return `Spring ${year}`;
  if (month <= 8) return `Summer ${year}`;
  if (month <= 11) return `Fall ${year}`;
  return `Winter ${year + 1}`;
};

const toCoAuthor = (user: RegisteredUserDTO, isCorresponding = false): CoAuthor => ({
  id: String(user.userId),
  name: `${user.firstName} ${user.lastName}`,
  email: user.email,
  affiliation: user.affiliation ?? "",
  isCorresponding,
});

const toManuscript = ({ paper, keywords, authors }: PaperDTO): AuthorManuscript => ({
  id: String(paper.paperId),
  title: paper.title,
  conference: paper.conferenceName,
  track: paper.trackName,
  keywords: keywords.join(", "),
  abstract: paper.abstractText ?? "",
  authors: authors.map((a) => ({
    id: String(a.userId),
    name: a.name,
    email: a.email,
    affiliation: a.affiliation ?? "",
  })),
  status: paper.status as AuthorManuscript["status"],
  version: `v${paper.latestVersion}`,
  submittedAt: formatDate(paper.submissionDate),
  isDeadlinePassed: !paper.canUploadRevision,
  cameraReadyUploaded: paper.cameraReadyUploaded,
  reviewCount: paper.visibleReviewCount,
  versions: [],
});

const toOpenConference = ({ conference: c, quotaLimit, tracks }: OpenConferenceDTO): OpenConference => {
  const deadline = formatDate(c.submissionDeadline);
  return {
    id: String(c.conferenceId),
    acronym: c.conferenceName,
    name: c.conferenceName,
    city: c.locationCity ?? "",
    country: c.locationCountry ?? "",
    conferenceDates: `${formatDate(c.startDate)} – ${formatDate(c.endDate)}`,
    season: seasonOf(c.startDate),
    submissionDeadline: c.submissionDeadline,
    deadlineLabel: deadline,
    daysLeft: c.daysLeft,
    isOpen: true,
    maxSubmissionsPerAuthor: quotaLimit,
    submissionsUsed: c.quotaUsed,
    tracks: tracks.map((t) => ({
      id: t.trackId,
      name: t.name,
      description: t.description ?? "",
      deadlineNotice: `${deadline} (${c.daysLeft} days remaining)`,
    })),
  };
};

// Reviewers' texts are stored in one column as "Summary: / Strengths: / Weaknesses:" sections.
const splitComments = (comments: string) => {
  const section = (name: string) =>
    comments
      .match(new RegExp(`(?:^|\\n)${name}:\\n([\\s\\S]*?)(?=\\n\\n(?:Strengths|Weaknesses):\\n|$)`))?.[1]
      .trim() ?? "";
  const parts = {
    summary: section("Summary"),
    strengths: section("Strengths"),
    weaknesses: section("Weaknesses"),
  };
  return parts.summary || parts.strengths || parts.weaknesses
    ? parts
    : { summary: comments, strengths: "", weaknesses: "" };
};

const toReviewData = ({ decision, reviews }: AuthorReviewsDTO): AuthorReviewData => ({
  paperId: decision.paperId,
  title: decision.title,
  conference: decision.conferenceName,
  track: decision.trackName,
  version: `v${decision.latestVersion}`,
  decision: decision.status,
  avgScore: decision.compositeScore?.toString() ?? "–",
  reviews: reviews.map((r, i) => ({
    id: i + 1,
    anonymousReviewerLabel: r.reviewerLabel,
    recommendation: r.recommendation ?? "–",
    confidenceLevel: r.confidence ?? "–",
    scores: {
      originality: r.originalityScore ?? null,
      technicalRigor: r.technicalQualityScore ?? null,
      empiricalEvaluation: r.evaluationScore ?? null,
      clarity: r.clarityScore ?? null,
    },
    overallScore: r.score ?? null,
    ...splitComments(r.comments ?? ""),
  })),
});

export const paperApi = {
  async listOpenConferences(manuscripts: AuthorManuscript[]): Promise<OpenConference[]> {
    if (USE_MOCK) {
      return initialOpenConferences.map((c) => ({
        ...c,
        maxSubmissionsPerAuthor: AUTHOR_QUOTA,
        submissionsUsed: manuscripts.filter(
          (m) =>
            m.conference === c.acronym && m.authors.some((a) => a.email === MOCK_SUBMITTER.email),
        ).length,
      }));
    }
    const { data } = await apiClient.get<OpenConferenceDTO[]>("/papers/open-conferences");
    return data.map(toOpenConference);
  },

  /** Submitter and quota shown in the submission modal. */
  async getSubmissionContext(
    conference: OpenConference,
    trackId: number | undefined,
  ): Promise<SubmissionContext> {
    if (USE_MOCK) {
      return {
        submitter: MOCK_SUBMITTER,
        quotaUsed: conference.submissionsUsed ?? 0,
        quotaLimit: conference.maxSubmissionsPerAuthor,
      };
    }
    const { data } = await apiClient.get<SubmissionContextDTO>("/papers/submission-context", {
      params: { trackId },
    });
    return {
      submitter: toCoAuthor(data.submitter, true),
      quotaUsed: data.quotaUsed,
      quotaLimit: data.quotaLimit,
    };
  },

  /** Rejects when nobody is registered with this e-mail address. */
  async findCoAuthor(email: string, mockUsers: UserAccount[]): Promise<CoAuthor> {
    if (USE_MOCK) {
      const user = mockUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!user) throw new Error(`No registered user has the e-mail address ${email}.`);
      return {
        id: user.user_id,
        name: `${user.name.first_name} ${user.name.last_name}`,
        email: user.email,
        affiliation: user.affiliation,
        isCorresponding: false,
      };
    }
    const { data } = await apiClient.get<RegisteredUserDTO>("/papers/co-authors", {
      params: { email },
    });
    return toCoAuthor(data);
  },

  async listAuthorManuscripts(): Promise<AuthorManuscript[]> {
    const { data } = await apiClient.get<PaperDTO[]>("/papers/mine");
    return data.map(toManuscript);
  },

  async submitPaper(
    manuscript: AuthorManuscript,
    trackId: number | undefined,
    file: File,
  ): Promise<AuthorManuscript> {
    if (USE_MOCK) {
      return manuscript;
    }
    const metadata = {
      trackId,
      title: manuscript.title,
      abstractText: manuscript.abstract,
      keywords: manuscript.keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      authorIds: manuscript.authors.map((a) => Number(a.id)),
    };
    const formData = new FormData();
    formData.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
    formData.append("file", file);
    const { data } = await apiClient.post<PaperDTO>("/papers", formData, MULTIPART);
    return toManuscript(data);
  },

  async uploadPaperVersion(
    paper: AuthorManuscript,
    file: File,
    revisionNote: string,
  ): Promise<AuthorManuscript> {
    if (USE_MOCK) {
      const version = `v${(parseInt(paper.version.replace("v", "")) || 1) + 1}`;
      const isCameraReady = paper.status === "Accepted";
      const note = revisionNote || (isCameraReady ? "Camera-ready version" : "Revision");
      return {
        ...paper,
        version,
        fileName: file.name,
        cameraReadyUploaded: isCameraReady,
        versions: [{ version, date: "Just now", note, fileName: file.name }, ...paper.versions],
      };
    }
    const formData = new FormData();
    formData.append("file", file);
    if (revisionNote) {
      formData.append("revisionNote", revisionNote);
    }
    const { data } = await apiClient.post<PaperDTO>(
      `/papers/${paper.id}/versions`,
      formData,
      MULTIPART,
    );
    return toManuscript(data);
  },

  async listVersions(paper: AuthorManuscript): Promise<AuthorManuscript["versions"]> {
    if (USE_MOCK) {
      return paper.versions;
    }
    const { data } = await apiClient.get<PaperVersionDTO[]>(`/papers/${paper.id}/versions`);
    return data.map((v) => ({
      version: `v${v.versionNo}`,
      date: formatDate(v.submittedAt),
      note: v.revisionNote ?? (v.versionNo === 1 ? "Initial manuscript submission" : "Revision"),
    }));
  },

  /** Saves a stored PDF to the user's computer; version is the label shown in the UI, e.g. "v2". */
  async downloadVersion(paper: AuthorManuscript, version: string): Promise<void> {
    const { data } = await apiClient.get<Blob>(
      `/papers/${paper.id}/versions/${version.replace("v", "")}/file`,
      { responseType: "blob" },
    );
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `paper-${paper.id}-${version}.pdf`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  async getAuthorVisibleReviews(paper: AuthorManuscript): Promise<AuthorReviewData> {
    if (USE_MOCK) {
      return authorPaperReviewsData[paper.title];
    }
    const { data } = await apiClient.get<AuthorReviewsDTO>(`/papers/${paper.id}/reviews`);
    return toReviewData(data);
  },
};
