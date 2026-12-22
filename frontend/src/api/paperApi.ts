import { apiClient, USE_PAPER_MOCK } from "@/api/client";
import { authorPaperReviewsData, initialAuthorManuscripts } from "@/data/mockData";
import type { AuthorManuscript, AuthorReviewData } from "@/types/models";
import type { AuthorReviewsDTO, PaperDTO, PaperVersionDTO } from "@/types/paper";

const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };

// The API sends UTC date-times without a zone suffix.
const formatDate = (iso: string): string =>
  new Date(iso.includes("T") ? `${iso}Z` : iso).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "2-digit",
    year: "numeric",
  });

const toManuscript = ({ paper, keywords, authors }: PaperDTO): AuthorManuscript => ({
  id: String(paper.paperId),
  title: paper.title,
  conferenceId: paper.conferenceId,
  trackId: paper.trackId,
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
  canUploadCameraReady: paper.canUploadCameraReady,
  cameraReadyDeadline: paper.cameraReadyDeadline?.replace("T", " ").slice(0, 16),
  reviewCount: paper.visibleReviewCount,
  versions: [],
});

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
    criterionScores: r.criterionScores ?? [],
    overallScore: r.score ?? null,
    ...splitComments(r.comments ?? ""),
  })),
});

export const paperApi = {
  async listAuthorManuscripts(): Promise<AuthorManuscript[]> {
    if (USE_PAPER_MOCK) {
      return initialAuthorManuscripts;
    }
    const { data } = await apiClient.get<PaperDTO[]>("/papers/mine");
    return data.map(toManuscript);
  },

  async submitPaper(manuscript: AuthorManuscript, file?: File): Promise<AuthorManuscript> {
    if (USE_PAPER_MOCK) {
      return manuscript;
    }
    if (!file) {
      throw new Error("Please choose the manuscript PDF.");
    }
    const metadata = {
      trackId: manuscript.trackId,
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
    if (USE_PAPER_MOCK) {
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
    if (USE_PAPER_MOCK) {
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
    if (USE_PAPER_MOCK) {
      return authorPaperReviewsData[paper.title];
    }
    const { data } = await apiClient.get<AuthorReviewsDTO>(`/papers/${paper.id}/reviews`);
    return {
      ...toReviewData(data),
      cameraReadyUploaded: paper.cameraReadyUploaded,
      cameraReadyDeadline: paper.cameraReadyDeadline && paper.cameraReadyDeadline + " UTC",
    };
  },
};
