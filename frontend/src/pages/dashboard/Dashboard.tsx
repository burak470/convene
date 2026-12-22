import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Role } from "@/types/app";
import { MetricCard, HorizontalBar } from "@/components/ui";
import { USE_MOCK, USE_PAPER_MOCK } from "@/api/client";
import { paperApi } from "@/api/paperApi";
import { reviewerApi } from "@/api/reviewerApi";
import type { AssignedPaperReviewDTO } from "@/types/models";
import { PdfFileInput } from "@/components/PdfFileInput";
import type { AuthorManuscript } from "@/pages/author/BrowseConferences";
import AuthorReviewModal, { type AuthorReviewData } from "@/pages/author/AuthorReviewModal";
import { initialAuthorManuscripts, authorPaperReviewsData } from "@/data/mockData";

export interface DashProps {
  role?: Role;
  conference?: string;
  onNavigate?: (screenId: string) => void;
  manuscripts?: AuthorManuscript[];
  manuscriptsError?: string | null;
  onUploadVersion?: (
    paper: AuthorManuscript,
    file: File,
    revisionNote: string,
  ) => Promise<AuthorManuscript>;
}

export function Dash({
  role = "Chair",
  conference,
  onNavigate,
  manuscripts,
  manuscriptsError,
  onUploadVersion,
}: DashProps) {
  const r = role || "Chair";
  const navigate = useNavigate();
  const confName = conference || (r === "Reviewer" ? "VLDB 2026" : "SIGMOD 2026");
  const [selectedFeedbackPaper, setSelectedFeedbackPaper] = useState<{
    paper: AuthorManuscript;
    reviews: AuthorReviewData;
  } | null>(null);

  // Author in-place modals state
  const [revisionModalPaper, setRevisionModalPaper] = useState<AuthorManuscript | null>(null);
  const [historyModalPaper, setHistoryModalPaper] = useState<AuthorManuscript | null>(null);
  const [cameraReadyModalPaper, setCameraReadyModalPaper] = useState<AuthorManuscript | null>(null);
  const [revisionSummaryNote, setRevisionSummaryNote] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [versionHistory, setVersionHistory] = useState<AuthorManuscript["versions"]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [cameraReadyAgreement, setCameraReadyAgreement] = useState(true);
  const [dashToast, setDashToast] = useState<{ msg: string; isError: boolean } | null>(null);

  // Live reviewer dashboard state
  const [reviewerPapers, setReviewerPapers] = useState<AssignedPaperReviewDTO[]>([]);
  const [reviewerLoading, setReviewerLoading] = useState(false);

  useEffect(() => {
    if (r !== "Reviewer" || USE_MOCK || !conference) return;
    let cancelled = false;
    setReviewerLoading(true);
    reviewerApi
      .listAssignedPapers(conference)
      .then((rows) => {
        if (!cancelled) setReviewerPapers(rows);
      })
      .catch(() => {
        if (!cancelled) setReviewerPapers([]);
      })
      .finally(() => {
        if (!cancelled) setReviewerLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [r, conference]);

  const showDashToast = (msg: string, isError = false) => {
    setDashToast({ msg, isError });
    setTimeout(() => setDashToast(null), 3500);
  };

  const authorPapersList = manuscripts || initialAuthorManuscripts;

  const openRevisionModal = async (paper: AuthorManuscript) => {
    setUploadFile(null);
    setUploadError(null);
    setRevisionSummaryNote("");
    setVersionHistory([]);
    setLoadingVersions(true);
    setRevisionModalPaper(paper);
    try {
      setVersionHistory(await paperApi.listVersions(paper));
    } catch (error) {
      setUploadError((error as Error).message);
    } finally {
      setLoadingVersions(false);
    }
  };

  const openHistoryModal = async (paper: AuthorManuscript) => {
    setUploadError(null);
    setVersionHistory([]);
    setLoadingVersions(true);
    setHistoryModalPaper(paper);
    try {
      setVersionHistory(await paperApi.listVersions(paper));
    } catch (error) {
      setUploadError((error as Error).message);
    } finally {
      setLoadingVersions(false);
    }
  };

  const openCameraReadyModal = (paper: AuthorManuscript) => {
    setUploadFile(null);
    setUploadError(null);
    setCameraReadyModalPaper(paper);
  };

  /** Both modals store the next PaperVersion; the server decides which kind is allowed. */
  const handleUpload = async (paper: AuthorManuscript, note: string) => {
    if (!uploadFile || !onUploadVersion || uploading) return;
    setUploading(true);
    setUploadError(null);
    try {
      const updated = await onUploadVersion(paper, uploadFile, note);
      setRevisionModalPaper(null);
      setCameraReadyModalPaper(null);
      showDashToast(`${updated.version} of "${paper.title}" uploaded. All previous versions are kept.`);
    } catch (error) {
      setUploadError((error as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleViewReviews = async (paper: AuthorManuscript) => {
    try {
      setSelectedFeedbackPaper({ paper, reviews: await paperApi.getAuthorVisibleReviews(paper) });
    } catch (error) {
      showDashToast((error as Error).message, true);
    }
  };

  const handleDownload = (paper: AuthorManuscript, version: string) => {
    paperApi
      .downloadVersion(paper, version)
      .catch(() => showDashToast(`${version} could not be downloaded.`, true));
  };

  return (
    <div className="space-y-6">
      {/* ========================================================= */}
      {/* 1. CHAIR DASHBOARD VIEW                                   */}
      {/* ========================================================= */}
      {r === "Chair" && (
        <div className="space-y-6">
          {/* Minimal Conference Context Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-white/10 text-xs">
            <span className="text-[#86868b]">
              Submissions, review pipeline, and operations for <strong className="text-[#f2e7d5]">{confName}</strong>.
            </span>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg border border-white/10 bg-white/5 text-[#fcd386] font-mono">
                {confName}
              </span>
              <span className="text-[#86868b]">
                {confName === "ICDE 2026"
                  ? "May 18–22, 2026"
                  : confName === "VLDB 2026"
                  ? "Aug 31–Sept 04, 2026"
                  : "June 21–26, 2026"}
              </span>
            </div>
          </div>

          {/* 4 Key Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Total Submissions"
              value="184"
              subtext="Across 3 research tracks"
              badge="+12% vs last year"
            />
            <MetricCard
              label="Review Progress"
              value="78%"
              subtext="143 of 184 papers evaluated"
              badge="On Schedule"
            />
            <MetricCard
              label="Unassigned Papers"
              value="23"
              subtext="Awaiting reviewer assignment"
              badge="Action Required"
            />
            <MetricCard
              label="Decisions Ready"
              value="41"
              subtext="3/3 evaluations completed"
              badge="Ready to Finalize"
            />
          </div>

          {/* Horizontal Analytics Charts (Arranged horizontally in a 2-column grid) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Chart 1: Submissions by Track (Horizontal Bars) */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#fcd386]">
                  Submissions by Track
                </span>
                <span className="text-xs text-[#86868b]">184 total</span>
              </div>
              <div className="space-y-3 pt-1">
                <HorizontalBar
                  label="Storage Systems Track"
                  value={82}
                  max={184}
                  subtext="82 papers (45%)"
                  color="bg-[#fcd386]"
                />
                <HorizontalBar
                  label="Query Processing Track"
                  value={64}
                  max={184}
                  subtext="64 papers (35%)"
                  color="bg-sky-400"
                />
                <HorizontalBar
                  label="Data Mining Track"
                  value={38}
                  max={184}
                  subtext="38 papers (20%)"
                  color="bg-purple-400"
                />
              </div>
            </div>

            {/* Chart 2: Peer Review & Decision Pipeline (Horizontal Stacked Distribution) */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#fcd386]">
                  Peer Review & Decision Pipeline
                </span>
                <span className="text-xs text-[#86868b]">184 papers</span>
              </div>
              <div className="space-y-3 pt-1">
                {/* Horizontal Segmented Bar */}
                <div className="h-3 rounded-full bg-white/10 w-full overflow-hidden flex">
                  <div
                    style={{ width: "22%" }}
                    className="bg-emerald-400 h-full"
                    title="Decisions Ready: 41"
                  />
                  <div
                    style={{ width: "65%" }}
                    className="bg-indigo-400 h-full"
                    title="Under Review: 120"
                  />
                  <div
                    style={{ width: "13%" }}
                    className="bg-amber-400 h-full"
                    title="Unassigned: 23"
                  />
                </div>
                {/* Legend items arranged horizontally */}
                <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span>Ready (41)</span>
                    </div>
                    <div className="text-[11px] text-[#86868b]">Complete reviews</div>
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-indigo-400 font-medium">
                      <span className="w-2 h-2 rounded-full bg-indigo-400" />
                      <span>In Review (120)</span>
                    </div>
                    <div className="text-[11px] text-[#86868b]">Scoring in progress</div>
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-amber-400 font-medium">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      <span>Unassigned (23)</span>
                    </div>
                    <div className="text-[11px] text-[#86868b]">Awaiting match</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. REVIEWER DASHBOARD VIEW                                */}
      {/* ========================================================= */}
      {r === "Reviewer" && (() => {
        const assignedCount = reviewerPapers.length;
        const completedCount = reviewerPapers.filter((p) => p.reviewStatus === "Completed").length;
        const pendingCount = assignedCount - completedCount;
        const pct = assignedCount > 0 ? Math.round((completedCount / assignedCount) * 100) : 0;

        return (
          <div className="space-y-6">
            {/* Quick Context Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-white/10 text-xs">
              <span className="text-[#86868b]">
                Assigned manuscripts and peer review progress for <strong className="text-[#f2e7d5]">{confName}</strong>.
              </span>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg border border-white/10 bg-white/5 text-[#fcd386] font-mono">
                  {confName}
                </span>
              </div>
            </div>

            {/* 3 Key Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <MetricCard
                label="Assigned Papers"
                value={String(assignedCount)}
                subtext="Assigned in this conference"
              />
              <MetricCard
                label="Completed Reviews"
                value={String(completedCount)}
                subtext="Submitted with scores & notes"
                badge={`${pct}% Done`}
              />
              <MetricCard
                label="Pending Reviews"
                value={String(pendingCount)}
                subtext="Awaiting score & evaluation"
                badge={pendingCount > 0 ? "Action Needed" : "All Done"}
              />
            </div>

            {/* Assigned Papers Queue */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#fcd386]">
                  Assigned Papers Queue
                </span>
                <span className="text-xs text-[#86868b]">{assignedCount} assigned</span>
              </div>
              {reviewerLoading ? (
                <div className="py-6 text-center text-xs text-[#86868b]">
                  Loading assigned papers...
                </div>
              ) : reviewerPapers.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#86868b]">
                  No papers have been assigned to you in {confName} yet.
                </div>
              ) : (
                <div className="divide-y divide-white/5">
                  {reviewerPapers.map((p) => {
                    const maxScale =
                      p.criteria && p.criteria.length > 0
                        ? Number(
                            (
                              p.criteria.reduce((acc, c) => acc + c.maxScore, 0) /
                              p.criteria.length
                            ).toFixed(2),
                          )
                        : 10;
                    const draftAvg =
                      p.score == null && p.criterionScores && p.criterionScores.length > 0
                        ? p.criterionScores.reduce((acc, c) => acc + c.score, 0) / p.criterionScores.length
                        : null;
                    const displayScore = p.score != null ? Number(p.score) : draftAvg;
                    const scoreLabel =
                      displayScore != null
                        ? `${displayScore.toFixed(2)} / ${maxScale}${p.reviewStatus === "Draft Saved" ? " (Draft)" : ""}`
                        : "—";
                    const btnText =
                      p.reviewStatus === "Completed"
                        ? "View Review →"
                        : p.reviewStatus === "Draft Saved"
                          ? "Continue Review →"
                          : "Enter Score →";

                    return (
                      <div
                        key={p.paperId}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="font-medium text-[#f2e7d5] text-sm truncate">
                            #{p.paperId} · {p.title}
                          </div>
                          <div className="text-[#86868b] flex items-center gap-2">
                            <span>{p.trackName}</span>
                            <span>·</span>
                            <span
                              className={
                                p.reviewStatus === "Completed"
                                  ? "text-emerald-400"
                                  : p.reviewStatus === "Draft Saved"
                                    ? "text-[#fcd386]"
                                    : "text-amber-400"
                              }
                            >
                              {p.reviewStatus}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-sm text-[#f2e7d5]">{scoreLabel}</span>
                          <button
                            type="button"
                            onClick={() => navigate(`/reviewer/reviews?paperId=${p.paperId}`)}
                            className={`px-3 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                              p.reviewStatus === "Draft Saved"
                                ? "bg-[#fcd386] text-[#1d1d1f] font-semibold hover:opacity-90"
                                : "border border-white/10 hover:bg-white/5 text-[#f2e7d5]"
                            }`}
                          >
                            {btnText}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* 3. AUTHOR DASHBOARD VIEW                                  */}
      {/* ========================================================= */}
      {r === "Author" && (
        <div className="space-y-6">
          {/* Dash Toast Alert */}
          {dashToast && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-center justify-between shadow-lg ${
                dashToast.isError
                  ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                  : "border-[#fcd386]/30 bg-[#fcd386]/10 text-[#fcd386]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-bold">{dashToast.isError ? "✕" : "✓"}</span>
                <span>{dashToast.msg}</span>
              </div>
              <button
                type="button"
                onClick={() => setDashToast(null)}
                className="cursor-pointer font-bold ml-4 hover:opacity-80"
              >
                ✕
              </button>
            </div>
          )}

          {/* Quick Actions Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-white/10">
            <span className="text-xs text-[#86868b]">
              Your registered conference papers, peer evaluation progress, and publication milestones.
            </span>
            <button
              type="button"
              onClick={() => onNavigate?.("browse")}
              className="px-3.5 py-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-[#f2e7d5] font-semibold text-xs cursor-pointer transition flex items-center gap-1.5"
            >
              <span>🔍 Browse Conferences & Tracks →</span>
            </button>
          </div>

          {/* 3 Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <MetricCard
              label="My Manuscripts"
              value={authorPapersList.length.toString()}
              subtext="Registered submissions"
              badge="Active"
            />
            <MetricCard
              label="Under Review"
              value={authorPapersList.filter((p) => p.status === "Under Review").length.toString()}
              subtext="Peer evaluation in progress"
              badge="Evaluating"
            />
            <MetricCard
              label="Decisions Published"
              value={authorPapersList.filter((p) => p.status === "Accepted" || p.status === "Rejected" || p.status === "Removed").length.toString()}
              subtext="Accepted, rejected & removed"
              badge="Formal Reviews Out"
            />
          </div>

          {/* Minimalist Manuscripts List with Review Viewers, Revisions & Camera-Ready */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#fcd386]">
                My Manuscripts & Formal Decisions
              </span>
              <span className="text-xs text-[#86868b]">{authorPapersList.length} papers</span>
            </div>
            <div className="divide-y divide-white/5">
              {manuscriptsError && (
                <div className="py-4 text-center text-xs text-rose-300">
                  Papers could not be loaded: {manuscriptsError}
                </div>
              )}
              {!manuscriptsError && authorPapersList.length === 0 && (
                <div className="py-6 text-center text-xs text-[#86868b]">
                  You have not submitted any papers yet.
                </div>
              )}
              {authorPapersList.map((m) => {
                const reviewCount =
                  m.reviewCount ?? authorPaperReviewsData[m.title]?.reviews.length ?? 0;
                const currentNum = parseInt(m.version.replace("v", "")) || 1;
                const nextNum = currentNum + 1;
                return (
                  <div
                    key={m.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 text-xs"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="font-medium text-[#f2e7d5] text-sm">{m.title}</div>
                      <div className="text-[#86868b] flex flex-wrap items-center gap-2">
                        <span className="text-[#fcd386] font-medium">{m.conference}</span>
                        <span>·</span>
                        <span>{m.track}</span>
                        <span>·</span>
                        <span className="font-mono text-[#fcd386]">{m.version}</span>
                        <span>·</span>
                        <span
                          className={
                            m.status === "Accepted"
                              ? "text-emerald-400 font-medium"
                              : m.status === "Rejected" || m.status === "Removed"
                              ? "text-rose-400 font-medium"
                              : m.status === "Under Review"
                              ? "text-indigo-400 font-medium"
                              : "text-[#fcd386] font-medium"
                          }
                        >
                          ● {m.status === "Submitted" && !m.isDeadlinePassed
                            ? "Submitted (Pre-Deadline Window)"
                            : m.status === "Removed"
                              ? "Removed from Program (Camera-Ready Missed)"
                              : m.status}
                        </span>
                        {m.cameraReadyUploaded && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-medium">
                            ✓ Camera-Ready Received
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                      {/* View Reviews (Only for Accepted, Rejected, or Removed papers) */}
                      {!USE_PAPER_MOCK && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDownload(m, m.version)}
                            className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-[#f2e7d5] text-xs transition cursor-pointer font-medium"
                          >
                            PDF ({m.version}) ↓
                          </button>
                          {currentNum > 1 && (
                            <button
                              type="button"
                              onClick={() => void openHistoryModal(m)}
                              className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-[#86868b] hover:text-[#f2e7d5] text-xs transition cursor-pointer font-medium"
                            >
                              Versions ({currentNum})
                            </button>
                          )}
                        </>
                      )}
                      {reviewCount > 0 && (m.status === "Accepted" || m.status === "Rejected" || m.status === "Removed") && (
                        <button
                          type="button"
                          onClick={() => void handleViewReviews(m)}
                          className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-[#fcd386] text-xs transition cursor-pointer font-medium"
                        >
                          View Reviews ({reviewCount}) →
                        </button>
                      )}

                      {/* Camera-Ready for Accepted */}
                      {m.status === "Accepted" ? (
                        m.canUploadCameraReady === false ? (
                          <span className="text-xs text-muted">Camera-ready deadline passed</span>
                        ) : m.cameraReadyUploaded ? (
                          <button
                            type="button"
                            onClick={() => openCameraReadyModal(m)}
                            className="px-3 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs hover:bg-emerald-500/20 cursor-pointer transition font-medium"
                          >
                            ✓ Camera-Ready Uploaded (Replace)
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openCameraReadyModal(m)}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-black font-semibold text-xs hover:bg-emerald-400 cursor-pointer transition shadow-sm"
                          >
                            Upload Camera-Ready →
                          </button>
                        )
                      ) : m.status === "Submitted" && !m.isDeadlinePassed ? (
                        /* Pre-deadline: Author CAN upload new versions */
                        <button
                          type="button"
                          onClick={() => void openRevisionModal(m)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs hover:opacity-90 cursor-pointer transition shadow-sm flex items-center gap-1"
                        >
                          <span>Upload Revision (v{nextNum})</span>
                          <span>→</span>
                        </button>
                      ) : m.status === "Under Review" || m.status === "Submitted" ? (
                        /* Deadline passed and reviewing underway: Revisions are LOCKED */
                        <div
                          className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] text-[#86868b] text-xs font-medium flex items-center gap-1.5 cursor-not-allowed select-none"
                          title="The submission deadline for this track has passed and formal peer evaluation is underway. New revisions cannot be submitted."
                        >
                          <span className="text-amber-400">🔒</span>
                          <span>{m.status === "Submitted" ? "Revisions Closed" : "In Review (Revisions Closed)"}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Modal 1: Author Double-Blind Review Feedback */}
          {selectedFeedbackPaper && (
            <AuthorReviewModal
              paper={selectedFeedbackPaper.reviews}
              onClose={() => setSelectedFeedbackPaper(null)}
              onUploadCameraReady={selectedFeedbackPaper.paper.canUploadCameraReady === false ? undefined : () => {
                openCameraReadyModal(selectedFeedbackPaper.paper);
                setSelectedFeedbackPaper(null);
              }}
            />
          )}

          {/* Modal 2: IN-PLACE UPLOAD REVISION OVERLAY (Background fades out) */}
          {revisionModalPaper && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto">
              <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#1c1c1e] text-[#86868b] shadow-2xl p-5 sm:p-7 space-y-5 my-auto">
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-[#fcd386]/20 text-[#fcd386] border border-[#fcd386]/30 font-bold">
                        {revisionModalPaper.conference}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-white/5 text-[#f2e7d5] text-xs border border-white/10 font-medium">
                        {revisionModalPaper.track}
                      </span>
                      <span className="text-emerald-400 text-xs font-medium">● Revision Window Open</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-medium text-[#f2e7d5] tracking-tight pt-1">
                      Upload Revised Manuscript
                    </h2>
                    <p className="text-xs text-[#86868b] truncate">
                      Paper: <strong className="text-[#f2e7d5]">{revisionModalPaper.title}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRevisionModalPaper(null)}
                    className="text-[#86868b] hover:text-white p-1 text-lg leading-none cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Version Transition Banner */}
                <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[#86868b]">Current Active Version: </span>
                    <strong className="text-[#fcd386] font-mono">{revisionModalPaper.version}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#86868b]">Creating: </span>
                    <span className="px-2.5 py-1 rounded bg-[#fcd386] text-[#1d1d1f] font-mono font-bold text-xs">
                      v{(parseInt(revisionModalPaper.version.replace("v", "")) || 1) + 1}
                    </span>
                  </div>
                </div>

                {/* Prior Versions History (All previous versions kept) */}
                <div className="space-y-2">
                  <span className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block">
                    Version Archive & History ({versionHistory.length} saved)
                  </span>
                  <div className="divide-y divide-white/5 rounded-xl border border-white/5 bg-black/20 p-2 text-xs">
                    {versionHistory.map((v, i) => (
                      <div key={i} className="py-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[#fcd386] font-bold">{v.version}</span>
                          <span className="text-[#d0d0d5]">{v.note}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-[#86868b] text-[11px] font-mono">{v.date}</span>
                          {!USE_PAPER_MOCK && (
                            <button
                              type="button"
                              onClick={() => handleDownload(revisionModalPaper, v.version)}
                              className="text-[#fcd386] hover:underline cursor-pointer"
                            >
                              PDF ↓
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* PDF File Upload */}
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block mb-1.5">
                    Updated PDF Manuscript *
                  </label>
                  <PdfFileInput file={uploadFile} onChange={setUploadFile} />
                </div>

                {/* Revision Notes */}
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block mb-1.5">
                    Summary of Changes / Revision Note
                  </label>
                  <textarea
                    rows={3}
                    value={revisionSummaryNote}
                    onChange={(e) => setRevisionSummaryNote(e.target.value)}
                    placeholder="Briefly describe updates made in this revision (e.g. addressed reviewer feedback on Section 4, expanded experimental evaluation)..."
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white p-3 text-xs outline-none focus:border-[#fcd386] resize-none"
                  />
                </div>

                {uploadError && (
                  <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300">
                    {uploadError}
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setRevisionModalPaper(null)}
                    className="px-4 py-2 rounded-xl border border-white/15 hover:bg-white/5 text-xs text-[#86868b] hover:text-white cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleUpload(revisionModalPaper, revisionSummaryNote.trim())}
                    disabled={!uploadFile || uploading}
                    className="px-5 py-2.5 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs hover:opacity-90 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition shadow-sm flex items-center gap-1.5"
                  >
                    <span>Submit Revision v{(parseInt(revisionModalPaper.version.replace("v", "")) || 1) + 1}</span>
                    <span className="font-bold">→</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal 3: IN-PLACE UPLOAD CAMERA-READY OVERLAY (Background fades out) */}
          {cameraReadyModalPaper && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto">
              <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-emerald-500/30 bg-[#1c1c1e] text-[#86868b] shadow-2xl p-5 sm:p-7 space-y-5 my-auto">
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                        {cameraReadyModalPaper.conference}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-white/5 text-[#f2e7d5] text-xs border border-white/10 font-medium">
                        {cameraReadyModalPaper.track}
                      </span>
                      <span className="text-emerald-400 text-xs font-medium">● Formally Accepted</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-medium text-[#f2e7d5] tracking-tight pt-1">
                      Upload Camera-Ready Final Manuscript
                    </h2>
                    <p className="text-xs text-[#86868b] truncate">
                      Paper: <strong className="text-[#f2e7d5]">{cameraReadyModalPaper.title}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCameraReadyModalPaper(null)}
                    className="text-[#86868b] hover:text-white p-1 text-lg leading-none cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Camera-Ready Instructions */}
                <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-1.5 text-xs text-emerald-200/90 leading-relaxed">
                  <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                    <span>📑</span>
                    <span>Publication Proceedings Requirements</span>
                  </div>
                  <p>
                    Please upload the camera-ready PDF formatted strictly according to the conference author template. All co-authors must be listed in final publication order.
                  </p>
                </div>

                {/* Final PDF Upload */}
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block mb-1.5">
                    Final Camera-Ready PDF File *
                  </label>
                  <PdfFileInput file={uploadFile} onChange={setUploadFile} accent="emerald" />
                </div>

                {/* Checklist */}
                <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] space-y-2 text-xs">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cameraReadyAgreement}
                      onChange={(e) => setCameraReadyAgreement(e.target.checked)}
                      className="mt-0.5 accent-[#fcd386]"
                    />
                    <span className="text-[#d0d0d5] leading-relaxed">
                      I confirm that all author names, affiliations, funding acknowledgements, and ACM / IEEE copyright release rights have been properly formatted and verified.
                    </span>
                  </label>
                </div>

                {uploadError && (
                  <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300">
                    {uploadError}
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setCameraReadyModalPaper(null)}
                    className="px-4 py-2 rounded-xl border border-white/15 hover:bg-white/5 text-xs text-[#86868b] hover:text-white cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleUpload(cameraReadyModalPaper, "")}
                    disabled={!cameraReadyAgreement || !uploadFile || uploading}
                    className={`px-5 py-2.5 rounded-xl font-semibold text-xs transition shadow-sm flex items-center gap-1.5 ${
                      !cameraReadyAgreement || !uploadFile || uploading
                        ? "bg-white/10 text-[#86868b] cursor-not-allowed opacity-50"
                        : "bg-emerald-500 text-black hover:bg-emerald-400 cursor-pointer"
                    }`}
                  >
                    <span>{uploading ? "Uploading..." : "Submit Camera-Ready Manuscript"}</span>
                    <span className="font-bold">✓</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. ADMIN DASHBOARD VIEW (Richest Analytics, Clean Layout) */}
      {/* ========================================================= */}
      {r === "Admin" && (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#fcd386] uppercase tracking-wider font-semibold mb-1">
                <span className="w-2 h-2 rounded-full bg-[#fcd386] animate-pulse" />
                Convene Central System Administration
              </div>
              <h1 className="text-2xl sm:text-3xl font-medium text-[#f2e7d5]">
                Platform Analytics & Telemetry
              </h1>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.("reports")}
              className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90 transition shadow-sm"
            >
              Generate Full Statistical Report →
            </button>
          </div>

          {/* 5 Key Metrics (Clean Horizontal Row) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <MetricCard label="Conferences" value="9" subtext="Cycle 2026" badge="All Active" />
            <MetricCard label="Submissions" value="842" subtext="Platform-wide" badge="+18% YoY" />
            <MetricCard
              label="Acceptance Rate"
              value="24.8%"
              subtext="209 accepted"
              badge="Standard"
            />
            <MetricCard label="Reviewers" value="155" subtext="Committee pool" badge="Balanced" />
            <MetricCard label="Integrity" value="100%" subtext="Constraints pass" badge="Healthy" />
          </div>

          {/* Horizontal Analytics Panels (Arranged in a 3-Column Horizontal Grid) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Panel 1: Cross-Conference Submissions & Acceptance (Horizontal Bars) */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#fcd386]">
                  Submissions & Acceptance
                </span>
                <span className="text-xs text-[#86868b]">Top 4</span>
              </div>
              <div className="space-y-3 pt-1">
                <HorizontalBar
                  label="SIGMOD 2026"
                  value={310}
                  max={400}
                  subtext="310 papers · 25.1% acc."
                  color="bg-[#fcd386]"
                />
                <HorizontalBar
                  label="VLDB 2026"
                  value={240}
                  max={400}
                  subtext="240 papers · 22.5% acc."
                  color="bg-sky-400"
                />
                <HorizontalBar
                  label="ICDE 2026"
                  value={184}
                  max={400}
                  subtext="184 papers · 27.2% acc."
                  color="bg-purple-400"
                />
                <HorizontalBar
                  label="KDD 2026"
                  value={108}
                  max={400}
                  subtext="108 papers · 25.9% acc."
                  color="bg-emerald-400"
                />
              </div>
            </div>

            {/* Panel 2: Committee Workload Distribution (Horizontal Utilization) */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#fcd386]">
                  Committee Workload Health
                </span>
                <span className="text-xs text-emerald-400">155 Reviewers</span>
              </div>
              <div className="space-y-3 pt-1">
                {/* Horizontal Stacked Distribution Bar */}
                <div className="h-3 rounded-full bg-white/10 w-full overflow-hidden flex">
                  <div
                    style={{ width: "68%" }}
                    className="bg-emerald-400 h-full"
                    title="Balanced: 68%"
                  />
                  <div
                    style={{ width: "22%" }}
                    className="bg-[#fcd386] h-full"
                    title="Near Cap: 22%"
                  />
                  <div
                    style={{ width: "10%" }}
                    className="bg-amber-500 h-full"
                    title="At Cap: 10%"
                  />
                </div>
                <div className="space-y-2 text-xs pt-1">
                  <div className="flex justify-between items-center text-[#86868b]">
                    <span className="flex items-center gap-1.5 text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      Balanced Load (1-4 papers)
                    </span>
                    <span className="font-mono text-[#f2e7d5]">105 (68%)</span>
                  </div>
                  <div className="flex justify-between items-center text-[#86868b]">
                    <span className="flex items-center gap-1.5 text-[#fcd386]">
                      <span className="w-2 h-2 rounded-full bg-[#fcd386]" />
                      Near Capacity (5 papers)
                    </span>
                    <span className="font-mono text-[#f2e7d5]">34 (22%)</span>
                  </div>
                  <div className="flex justify-between items-center text-[#86868b]">
                    <span className="flex items-center gap-1.5 text-amber-400">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      At Capacity Cap (6 max)
                    </span>
                    <span className="font-mono text-[#f2e7d5]">16 (10%)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Panel 3: System Reliability & Telemetry (Horizontal Metrics) */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#fcd386]">
                  System Health & Integrity
                </span>
                <span className="text-xs text-emerald-400">All Pass</span>
              </div>
              <div className="space-y-2.5 pt-1 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-white/5">
                  <span className="text-[#86868b]">Check Constraints</span>
                  <span className="text-emerald-400 font-semibold">100% Validated</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-white/5">
                  <span className="text-[#86868b]">COI Blocks Triggered</span>
                  <span className="text-[#f2e7d5] font-mono">38 prevented</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-white/5">
                  <span className="text-[#86868b]">Avg SQL Query Response</span>
                  <span className="text-[#fcd386] font-mono">8ms</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-[#86868b]">Active User Accounts</span>
                  <span className="text-[#f2e7d5] font-mono">1,204 accounts</span>
                </div>
              </div>
            </div>
          </div>

          {/* Minimalist Conference Summary Table */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#fcd386]">
                Active Conferences Summary
              </span>
              <button
                type="button"
                onClick={() => onNavigate?.("reports")}
                className="text-xs text-[#fcd386] hover:underline cursor-pointer"
              >
                View Detailed Reports →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-[11px] uppercase tracking-wider text-[#86868b] border-b border-white/5 pb-2">
                    <th className="py-2 pr-4 font-normal">Conference</th>
                    <th className="py-2 pr-4 font-normal">Location</th>
                    <th className="py-2 pr-4 font-normal text-right">Submissions</th>
                    <th className="py-2 pr-4 font-normal text-right">Accepted</th>
                    <th className="py-2 pr-4 font-normal text-right">Acceptance Rate</th>
                    <th className="py-2 pr-4 font-normal text-right">Committee Size</th>
                    <th className="py-2 pr-4 font-normal text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {[
                    {
                      name: "SIGMOD 2026",
                      loc: "Ankara, Türkiye",
                      sub: "310",
                      acc: "78",
                      rate: "25.1%",
                      pool: "56",
                      status: "Review Active",
                    },
                    {
                      name: "VLDB 2026",
                      loc: "London, UK",
                      sub: "240",
                      acc: "54",
                      rate: "22.5%",
                      pool: "45",
                      status: "Review Active",
                    },
                    {
                      name: "ICDE 2026",
                      loc: "Helsinki, Finland",
                      sub: "184",
                      acc: "50",
                      rate: "27.2%",
                      pool: "32",
                      status: "Submissions Open",
                    },
                    {
                      name: "KDD 2026",
                      loc: "San Diego, USA",
                      sub: "108",
                      acc: "28",
                      rate: "25.9%",
                      pool: "22",
                      status: "Review Active",
                    },
                  ].map((c, i) => (
                    <tr key={i} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-4 font-medium text-[#f2e7d5]">{c.name}</td>
                      <td className="py-2.5 pr-4 text-[#86868b]">{c.loc}</td>
                      <td className="py-2.5 pr-4 text-right font-mono text-[#f2e7d5]">{c.sub}</td>
                      <td className="py-2.5 pr-4 text-right font-mono text-[#f2e7d5]">{c.acc}</td>
                      <td className="py-2.5 pr-4 text-right">
                        <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[#fcd386] font-mono">
                          {c.rate}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono text-[#86868b]">{c.pool}</td>
                      <td className="py-2.5 pr-4 text-right">
                        <span className="text-emerald-400 font-medium">{c.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {historyModalPaper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-outline bg-panel p-6 text-copy shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-primary font-semibold">
                  Version Archive
                </div>
                <div className="text-base font-semibold text-heading mt-1">
                  {historyModalPaper.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalPaper(null)}
                className="text-muted hover:text-heading cursor-pointer px-2 py-1"
              >
                ✕
              </button>
            </div>
            {uploadError && (
              <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300">
                {uploadError}
              </div>
            )}
            <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-subtle/50 max-h-[300px] overflow-y-auto">
              {loadingVersions ? (
                <div className="p-4 text-center text-xs text-muted">Loading versions...</div>
              ) : versionHistory.length === 0 ? (
                <div className="p-4 text-center text-xs text-muted">No versions available.</div>
              ) : (
                versionHistory.map((v) => (
                  <div key={v.version} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-heading">
                        <span className="font-mono text-primary mr-2">{v.version}</span>
                        {v.note}
                      </div>
                      <div className="text-[11px] text-muted mt-0.5">{v.date}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownload(historyModalPaper, v.version)}
                      className="px-3 py-1 rounded-lg border border-outline text-heading hover:bg-raised transition cursor-pointer shrink-0"
                    >
                      Download ↓
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setHistoryModalPaper(null)}
                className="px-4 py-1.5 text-xs rounded-xl bg-primary text-canvas font-semibold hover:opacity-90 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
