import { ManuscriptList } from "./ManuscriptList";
import { useConference } from "@/context/ConferenceContext";
import { useState } from "react";
import type { Role } from "@/types/app";
import { MetricCard, HorizontalBar } from "@/components/ui";
import type { AuthorManuscript } from "@/pages/author/BrowseConferences";
import AuthorReviewModal, { type AuthorReviewData } from "@/pages/author/AuthorReviewModal";
import { initialAuthorManuscripts, authorPaperReviewsData } from "@/data/mockData";

export interface DashProps {
  role?: Role;
  conference?: string;
  onNavigate?: (screenId: string) => void;
  manuscripts?: AuthorManuscript[];
  onUpdateManuscript?: (updated: AuthorManuscript) => void;
}

export function Dash({
  role = "Chair",
  conference,
  onNavigate,
  manuscripts,
  onUpdateManuscript,
}: DashProps) {
  const r = role || "Chair";
  const { chairCatalog, activeChairId } = useConference();
  const chaired = chairCatalog.find(c => c.conferenceId === activeChairId);
  const confName = conference || "";
  const [selectedFeedbackPaper, setSelectedFeedbackPaper] = useState<AuthorReviewData | null>(null);

  // Author in-place modals state
  const [revisionModalPaper, setRevisionModalPaper] = useState<AuthorManuscript | null>(null);
  const [cameraReadyModalPaper, setCameraReadyModalPaper] = useState<AuthorManuscript | null>(null);
  const [revisionSummaryNote, setRevisionSummaryNote] = useState("");
  const [revisionFileName, setRevisionFileName] = useState("revised_manuscript.pdf");
  const [cameraReadyAgreement, setCameraReadyAgreement] = useState(true);
  const [cameraReadyFileName, setCameraReadyFileName] = useState("camera_ready_final.pdf");
  const [dashToast, setDashToast] = useState<string | null>(null);

  const showDashToast = (msg: string) => {
    setDashToast(msg);
    setTimeout(() => setDashToast(null), 3500);
  };

  const authorPapersList = manuscripts || initialAuthorManuscripts;

  const handleUploadRevisionSubmit = (paper: AuthorManuscript) => {
    const currentNum = parseInt(paper.version.replace("v", "")) || 1;
    const nextVersion = `v${currentNum + 1}`;
    const newVersionEntry = {
      version: nextVersion,
      date: "Just now",
      note: revisionSummaryNote.trim() || `Revision ${nextVersion} upload before deadline`,
      fileName: revisionFileName,
    };
    const updatedPaper: AuthorManuscript = {
      ...paper,
      version: nextVersion,
      fileName: revisionFileName,
      versions: [newVersionEntry, ...(paper.versions || [])],
    };
    onUpdateManuscript?.(updatedPaper);
    setRevisionModalPaper(null);
    setRevisionSummaryNote("");
    showDashToast(`✓ Revision ${nextVersion} uploaded successfully for "${paper.title}". All previous versions kept.`);
  };

  const handleUploadCameraReadySubmit = (paper: AuthorManuscript) => {
    const updatedPaper: AuthorManuscript = {
      ...paper,
      cameraReadyUploaded: true,
      cameraReadyFile: cameraReadyFileName,
    };
    onUpdateManuscript?.(updatedPaper);
    setCameraReadyModalPaper(null);
    showDashToast(`✓ Camera-ready manuscript for "${paper.title}" successfully uploaded and verified.`);
  };

  return (
    <div className="space-y-6">
      {/* ========================================================= */}
      {/* 1. CHAIR DASHBOARD VIEW                                   */}
      {/* ========================================================= */}
      {r === "Chair" && (chaired ? (
        <div className="space-y-6">
          <div className="flex flex-wrap justify-between gap-3 text-sm text-heading">
            <strong>{confName}</strong>
            <span>{chaired.locationCity} · {chaired.startDate} – {chaired.endDate}</span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <MetricCard label="Submissions" value={chaired.submissionCount ?? 0} badge={chaired.status}
              subtext={chaired.tracks.length + " research tracks"} />
            <MetricCard label="Submission deadline" value={chaired.submissionDeadline.slice(0, 10)}
              subtext={chaired.submissionDeadline.slice(11, 16) + " UTC"} />
            <MetricCard label="Review deadline" value={chaired.reviewDeadline?.slice(0, 10) ?? "Not set"}
              subtext={chaired.reviewDeadline && chaired.reviewDeadline.slice(11, 16) + " UTC"} />
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-primary">Submissions by track</h2>
            {chaired.tracks.map(t => <HorizontalBar key={t.trackId} label={t.name}
              value={t.submissions} max={chaired.submissionCount || 1} />)}
          </div>
        </div>
      ) : <p>Select a conference or create one to see its overview.</p>)}

      {r === "Reviewer" && !conference && <p>No reviewer conference selected.</p>}
      {r === "Reviewer" && conference && (
        <div className="space-y-6">
          {/* Quick Context Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-white/10 text-xs">
            <span className="text-muted">
              Assigned manuscripts and peer review progress for <strong className="text-heading">{confName}</strong>.
            </span>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg border border-white/10 bg-white/5 text-primary font-mono">
                {confName}
              </span>
              <span className="text-muted">Review Period Active</span>
            </div>
          </div>

          {/* 3 Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <MetricCard
              label="Assigned Papers"
              value="4"
              subtext="Workload limit: 6 max"
              badge="Within Cap"
            />
            <MetricCard
              label="Completed Reviews"
              value="2"
              subtext="Submitted with scores & notes"
              badge="50% Done"
            />
            <MetricCard
              label="Pending Reviews"
              value="2"
              subtext="Awaiting score & evaluation"
              badge="Action Needed"
            />
          </div>

          {/* Minimalist Assigned Papers Queue */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                Assigned Papers Queue
              </span>
              <span className="text-xs text-muted">4 assigned</span>
            </div>
            <div className="divide-y divide-white/5">
              {[
                {
                  title: "Adaptive Indexing for Streaming Data",
                  track: "Storage Systems",
                  status: "Draft Saved",
                  score: "8 / 10",
                  btnText: "Continue Review →",
                  btnSolid: true,
                },
                {
                  title: "Learned Cardinality Estimation at Scale",
                  track: "Query Processing",
                  status: "Pending Evaluation",
                  score: "—",
                  btnText: "Enter Score →",
                  btnSolid: false,
                },
                {
                  title: "Transactional Memory in Column Stores",
                  track: "Storage Systems",
                  status: "Pending Evaluation",
                  score: "—",
                  btnText: "Enter Score →",
                  btnSolid: false,
                },
                {
                  title: "Frequent Pattern Mining on Graphs",
                  track: "Data Mining",
                  status: "Submitted",
                  score: "9 / 10",
                  btnText: "View Review →",
                  btnSolid: false,
                },
              ].map((p, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-medium text-heading text-sm">{p.title}</div>
                    <div className="text-muted flex items-center gap-2">
                      <span>{p.track}</span>
                      <span>·</span>
                      <span
                        className={
                          p.status === "Submitted"
                            ? "text-emerald-400"
                            : p.status === "Draft Saved"
                              ? "text-primary"
                              : "text-amber-400"
                        }
                      >
                        {p.status}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm text-heading">{p.score}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate?.("review")}
                      className={`px-3 py-1.5 rounded-lg text-xs transition cursor-pointer ${p.btnSolid
                          ? "bg-primary text-canvas font-semibold hover:opacity-90"
                          : "border border-white/10 hover:bg-white/5 text-heading"
                        }`}
                    >
                      {p.btnText}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. AUTHOR DASHBOARD VIEW                                  */}
      {/* ========================================================= */}
      {r === "Author" && (
        <div className="space-y-6">
          {/* Dash Toast Alert */}
          {dashToast && (
            <div className="p-3.5 rounded-xl border border-primary/30 bg-primary/10 text-xs text-primary flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-2">
                <span className="font-bold">✓</span>
                <span>{dashToast}</span>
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

          <ManuscriptList
            papers={authorPapersList}
            onRevision={paper => {
              setRevisionModalPaper(paper);
              setRevisionSummaryNote("");
            }}
            onCameraReady={setCameraReadyModalPaper}
            onReviews={paper => setSelectedFeedbackPaper(authorPaperReviewsData[paper.title])}
          />

          {/* Modal 1: Author Double-Blind Review Feedback */}
          {selectedFeedbackPaper && (
            <AuthorReviewModal
              paper={selectedFeedbackPaper}
              onClose={() => setSelectedFeedbackPaper(null)}
              onUploadCameraReady={() => {
                const found = authorPapersList.find((p) => p.title === selectedFeedbackPaper.title);
                if (found) {
                  setCameraReadyModalPaper(found);
                }
                setSelectedFeedbackPaper(null);
              }}
            />
          )}

          {/* Modal 2: IN-PLACE UPLOAD REVISION OVERLAY (Background fades out) */}
          {revisionModalPaper && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto">
              <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-panel text-muted shadow-2xl p-5 sm:p-7 space-y-5 my-auto">
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-primary/20 text-primary border border-primary/30 font-bold">
                        {revisionModalPaper.conference}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-white/5 text-heading text-xs border border-white/10 font-medium">
                        {revisionModalPaper.track}
                      </span>
                      <span className="text-emerald-400 text-xs font-medium">● Revision Window Open</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-medium text-heading tracking-tight pt-1">
                      Upload Revised Manuscript
                    </h2>
                    <p className="text-xs text-muted truncate">
                      Paper: <strong className="text-heading">{revisionModalPaper.title}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRevisionModalPaper(null)}
                    className="text-muted hover:text-white p-1 text-lg leading-none cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Version Transition Banner */}
                <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] flex items-center justify-between text-xs">
                  <div>
                    <span className="text-muted">Current Active Version: </span>
                    <strong className="text-primary font-mono">{revisionModalPaper.version}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted">Creating: </span>
                    <span className="px-2.5 py-1 rounded bg-primary text-canvas font-mono font-bold text-xs">
                      v{(parseInt(revisionModalPaper.version.replace("v", "")) || 1) + 1}
                    </span>
                  </div>
                </div>

                {/* Prior Versions History (All previous versions kept) */}
                <div className="space-y-2">
                  <span className="text-[11px] uppercase tracking-wider text-muted font-medium block">
                    Version Archive & History ({revisionModalPaper.versions?.length || 1} saved)
                  </span>
                  <div className="divide-y divide-white/5 rounded-xl border border-white/5 bg-black/20 p-2 text-xs">
                    {(revisionModalPaper.versions || []).map((v, i) => (
                      <div key={i} className="py-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-primary font-bold">{v.version}</span>
                          <span className="text-copy">{v.note}</span>
                        </div>
                        <span className="text-muted text-[11px] font-mono">{v.date}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* PDF File Upload */}
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted font-medium block mb-1.5">
                    Updated PDF Manuscript *
                  </label>
                  <div className="p-4 rounded-xl border border-dashed border-white/20 bg-black/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">📄</span>
                      <div>
                        <div className="text-heading font-medium">{revisionFileName}</div>
                        <div className="text-[11px] text-muted">New compiled PDF ready to upload</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setRevisionFileName(
                          `revised_${revisionModalPaper.id}_v${(parseInt(revisionModalPaper.version.replace("v", "")) || 1) + 1}.pdf`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-heading text-xs cursor-pointer self-start sm:self-auto"
                    >
                      Choose File
                    </button>
                  </div>
                </div>

                {/* Revision Notes */}
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted font-medium block mb-1.5">
                    Summary of Changes / Revision Note
                  </label>
                  <textarea
                    rows={3}
                    value={revisionSummaryNote}
                    onChange={(e) => setRevisionSummaryNote(e.target.value)}
                    placeholder="Briefly describe updates made in this revision (e.g. addressed reviewer feedback on Section 4, expanded experimental evaluation)..."
                    className="w-full rounded-xl border border-outline bg-raised text-white p-3 text-xs outline-none focus:border-primary resize-none"
                  />
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setRevisionModalPaper(null)}
                    className="px-4 py-2 rounded-xl border border-white/15 hover:bg-white/5 text-xs text-muted hover:text-white cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUploadRevisionSubmit(revisionModalPaper)}
                    className="px-5 py-2.5 rounded-xl bg-primary text-canvas font-semibold text-xs hover:opacity-90 cursor-pointer transition shadow-sm flex items-center gap-1.5"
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
              <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-emerald-500/30 bg-panel text-muted shadow-2xl p-5 sm:p-7 space-y-5 my-auto">
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                        {cameraReadyModalPaper.conference}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-white/5 text-heading text-xs border border-white/10 font-medium">
                        {cameraReadyModalPaper.track}
                      </span>
                      <span className="text-emerald-400 text-xs font-medium">● Formally Accepted</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-medium text-heading tracking-tight pt-1">
                      Upload Camera-Ready Final Manuscript
                    </h2>
                    <p className="text-xs text-muted truncate">
                      Paper: <strong className="text-heading">{cameraReadyModalPaper.title}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCameraReadyModalPaper(null)}
                    className="text-muted hover:text-white p-1 text-lg leading-none cursor-pointer"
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
                  <label className="text-[11px] uppercase tracking-wider text-muted font-medium block mb-1.5">
                    Final Camera-Ready PDF File *
                  </label>
                  <div className="p-4 rounded-xl border border-dashed border-emerald-500/30 bg-black/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">📄</span>
                      <div>
                        <div className="text-heading font-medium">{cameraReadyFileName}</div>
                        <div className="text-[11px] text-muted">3.2 MB · Camera-ready verified PDF</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCameraReadyFileName(
                          `camera_ready_${cameraReadyModalPaper.id}_final.pdf`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-heading text-xs cursor-pointer self-start sm:self-auto"
                    >
                      Choose File
                    </button>
                  </div>
                </div>

                {/* Checklist */}
                <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] space-y-2 text-xs">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cameraReadyAgreement}
                      onChange={(e) => setCameraReadyAgreement(e.target.checked)}
                      className="mt-0.5 accent-primary"
                    />
                    <span className="text-copy leading-relaxed">
                      I confirm that all author names, affiliations, funding acknowledgements, and ACM / IEEE copyright release rights have been properly formatted and verified.
                    </span>
                  </label>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setCameraReadyModalPaper(null)}
                    className="px-4 py-2 rounded-xl border border-white/15 hover:bg-white/5 text-xs text-muted hover:text-white cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUploadCameraReadySubmit(cameraReadyModalPaper)}
                    disabled={!cameraReadyAgreement}
                    className={`px-5 py-2.5 rounded-xl font-semibold text-xs transition shadow-sm flex items-center gap-1.5 ${
                      !cameraReadyAgreement
                        ? "bg-white/10 text-muted cursor-not-allowed opacity-50"
                        : "bg-emerald-500 text-black hover:bg-emerald-400 cursor-pointer"
                    }`}
                  >
                    <span>Submit Camera-Ready Manuscript</span>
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
              <div className="flex items-center gap-2 text-xs text-primary uppercase tracking-wider font-semibold mb-1">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Convene Central System Administration
              </div>
              <h1 className="text-2xl sm:text-3xl font-medium text-heading">
                Platform Analytics & Telemetry
              </h1>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.("reports")}
              className="px-4 py-2 rounded-xl bg-primary text-canvas font-semibold text-xs cursor-pointer hover:opacity-90 transition shadow-sm"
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
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Submissions & Acceptance
                </span>
                <span className="text-xs text-muted">Top 4</span>
              </div>
              <div className="space-y-3 pt-1">
                <HorizontalBar
                  label="SIGMOD 2026"
                  value={310}
                  max={400}
                  subtext="310 papers · 25.1% acc."
                  color="bg-primary"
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
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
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
                    className="bg-primary h-full"
                    title="Near Cap: 22%"
                  />
                  <div
                    style={{ width: "10%" }}
                    className="bg-amber-500 h-full"
                    title="At Cap: 10%"
                  />
                </div>
                <div className="space-y-2 text-xs pt-1">
                  <div className="flex justify-between items-center text-muted">
                    <span className="flex items-center gap-1.5 text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      Balanced Load (1-4 papers)
                    </span>
                    <span className="font-mono text-heading">105 (68%)</span>
                  </div>
                  <div className="flex justify-between items-center text-muted">
                    <span className="flex items-center gap-1.5 text-primary">
                      <span className="w-2 h-2 rounded-full bg-primary" />
                      Near Capacity (5 papers)
                    </span>
                    <span className="font-mono text-heading">34 (22%)</span>
                  </div>
                  <div className="flex justify-between items-center text-muted">
                    <span className="flex items-center gap-1.5 text-amber-400">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      At Capacity Cap (6 max)
                    </span>
                    <span className="font-mono text-heading">16 (10%)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Panel 3: System Reliability & Telemetry (Horizontal Metrics) */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  System Health & Integrity
                </span>
                <span className="text-xs text-emerald-400">All Pass</span>
              </div>
              <div className="space-y-2.5 pt-1 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-white/5">
                  <span className="text-muted">Check Constraints</span>
                  <span className="text-emerald-400 font-semibold">100% Validated</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-white/5">
                  <span className="text-muted">COI Blocks Triggered</span>
                  <span className="text-heading font-mono">38 prevented</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-white/5">
                  <span className="text-muted">Avg SQL Query Response</span>
                  <span className="text-primary font-mono">8ms</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-muted">Active User Accounts</span>
                  <span className="text-heading font-mono">1,204 accounts</span>
                </div>
              </div>
            </div>
          </div>

          {/* Minimalist Conference Summary Table */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                Active Conferences Summary
              </span>
              <button
                type="button"
                onClick={() => onNavigate?.("reports")}
                className="text-xs text-primary hover:underline cursor-pointer"
              >
                View Detailed Reports →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-[11px] uppercase tracking-wider text-muted border-b border-white/5 pb-2">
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
                      <td className="py-2.5 pr-4 font-medium text-heading">{c.name}</td>
                      <td className="py-2.5 pr-4 text-muted">{c.loc}</td>
                      <td className="py-2.5 pr-4 text-right font-mono text-heading">{c.sub}</td>
                      <td className="py-2.5 pr-4 text-right font-mono text-heading">{c.acc}</td>
                      <td className="py-2.5 pr-4 text-right">
                        <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-primary font-mono">
                          {c.rate}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono text-muted">{c.pool}</td>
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
    </div>
  );
}
