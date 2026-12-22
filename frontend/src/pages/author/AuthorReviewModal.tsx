import React from "react";

export interface AuthorReviewData {
  paperId: number | string;
  title: string;
  conference: string;
  track: string;
  version: string;
  decision: "Accepted" | "Rejected" | "Under Review" | "Removed";
  avgScore: string;
  cameraReadyDeadline?: string;
  cameraReadyUploaded?: boolean;
  reviews: {
    id: number;
    anonymousReviewerLabel: string; // e.g. "Reviewer #1"
    recommendation: string;
    confidenceLevel: string; // e.g. "5 — Expert (I work in this exact sub-field)"
    scores: {
      originality: number | null;
      technicalRigor: number | null;
      empiricalEvaluation: number | null;
      clarity: number | null;
    };
    criterionScores?: {
      name: string;
      score: number;
      minScore: number;
      maxScore: number;
    }[];
    overallScore: number | null;
    summary: string;
    strengths: string;
    weaknesses: string;
  }[];
}

interface AuthorReviewModalProps {
  paper: AuthorReviewData;
  onClose: () => void;
  onUploadCameraReady?: () => void;
}

export const AuthorReviewModal: React.FC<AuthorReviewModalProps> = ({
  paper,
  onClose,
  onUploadCameraReady,
}) => {
  const isAccepted = paper.decision === "Accepted";
  const isRejected = paper.decision === "Rejected" || paper.decision === "Removed";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl border border-white/10 bg-[#1c1c1e] text-[#86868b] shadow-2xl p-5 sm:p-7 space-y-6 my-auto">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-[#86868b]">#P-{paper.paperId}</span>
              <span className="px-2 py-0.5 rounded text-[11px] bg-[#fcd386]/10 text-[#fcd386] border border-[#fcd386]/20 font-medium">
                {paper.conference}
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] bg-white/5 text-[#f2e7d5] border border-white/10">
                {paper.track}
              </span>
              <span className="font-mono text-[11px] text-[#fcd386]">{paper.version}</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-medium text-[#f2e7d5] tracking-tight pt-1">
              {paper.title}
            </h2>

            {/* Decision Status Badge */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span
                className={`px-3 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1.5 ${
                  isAccepted
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    : isRejected
                    ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                    : "bg-indigo-500/20 text-indigo-300 border-indigo-500/40"
                }`}
              >
                <span>{isAccepted ? "✓" : isRejected ? "✕" : "⏳"}</span>
                <span>Formal Decision: {paper.decision}</span>
              </span>

              <span className="text-xs text-[#86868b]">
                Composite Score:{" "}
                <strong className="text-[#fcd386] text-sm">{paper.avgScore} / 10</strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-[#86868b] hover:text-white p-2 rounded-xl hover:bg-white/5 transition cursor-pointer text-lg leading-none"
          >
            ✕
          </button>
        </div>

        {/* Double-Blind Peer Review Notice (CS 353 PDF: f) */}
        <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center gap-3 text-xs leading-relaxed">
          <span className="text-base shrink-0">🔒</span>
          <div>
            <span className="text-[#f2e7d5] font-medium block">
              Double-Blind Peer Review Compliance:
            </span>
            <span className="text-[#86868b]">
              Per conference integrity regulations, committee reviewer identities and confidential
              comments to the chair are strictly withheld. Below are the official qualitative
              reviews and scores provided to the authors.
            </span>
          </div>
        </div>

        {/* Camera-Ready Submission Alert for Accepted Papers (CS 353 PDF: 2.d) */}
        {isAccepted && paper.cameraReadyUploaded ? (
          <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center gap-2 text-xs text-emerald-300">
            <span>✓</span>
            <span className="font-medium">
              Camera-ready final manuscript received. Your paper is confirmed for the proceedings.
            </span>
          </div>
        ) : isAccepted && onUploadCameraReady ? (
          <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                <span>📑</span>
                <span>Camera-Ready Final Manuscript Required</span>
              </div>
              <p className="text-[#86868b]">
                {paper.cameraReadyDeadline && (
                  <>
                    Camera-ready deadline:{" "}
                    <strong className="text-emerald-300">{paper.cameraReadyDeadline}</strong>.{" "}
                  </>
                )}
                Papers without a final version will be removed from the proceedings.
              </p>
            </div>
            <button
                type="button"
                onClick={onUploadCameraReady}
                className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90 transition shrink-0"
              >
                Upload Final Version →
            </button>
          </div>
        ) : null}

        {/* Reviews List (Anonymized Reviewer 1, 2, 3) */}
        <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
          <div className="text-xs uppercase tracking-wider text-[#fcd386] font-semibold">
            Independent Peer Reviews ({paper.reviews.length} Completed Reviews)
          </div>

          {paper.reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 sm:p-5 rounded-xl border border-white/10 bg-white/[0.02] space-y-4"
            >
              {/* Reviewer Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#fcd386]/10 text-[#fcd386] font-mono text-xs flex items-center justify-center font-bold">
                    #{rev.id}
                  </span>
                  <div>
                    <span className="font-medium text-sm text-[#f2e7d5]">
                      {rev.anonymousReviewerLabel}
                    </span>
                    <span className="text-xs text-[#86868b] block">
                      Confidence: {rev.confidenceLevel}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 self-start sm:self-auto">
                  <span className="text-xs px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-[#f2e7d5] font-medium">
                    Recommendation: <strong className="text-[#fcd386]">{rev.recommendation}</strong>
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-md bg-[#fcd386]/15 text-[#fcd386] border border-[#fcd386]/30 font-bold font-mono">
                    {rev.overallScore ?? "–"}/
                    {rev.criterionScores && rev.criterionScores.length > 0
                      ? Number(
                          (
                            rev.criterionScores.reduce((acc, c) => acc + c.maxScore, 0) /
                            rev.criterionScores.length
                          ).toFixed(2),
                        )
                      : 10}
                  </span>
                </div>
              </div>

              {/* Multi-Criteria Rubric Breakdown (CS 353 PDF: e) */}
              <div className="space-y-1.5">
                <span className="text-[11px] uppercase tracking-wider text-[#86868b] block font-medium">
                  Review Criteria Evaluation:
                </span>
                {rev.criterionScores && rev.criterionScores.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {rev.criterionScores.map((cs, cIdx) => (
                      <div key={`${cs.name}-${cIdx}`} className="p-2.5 rounded-lg bg-black/20 border border-white/5">
                        <span className="text-[#86868b] block text-[10px] truncate" title={cs.name}>
                          {cs.name}
                        </span>
                        <span className="text-sm font-semibold text-[#f2e7d5]">
                          {cs.score} / {cs.maxScore}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-black/20 border border-white/5">
                      <span className="text-[#86868b] block text-[10px]">Originality & Novelty</span>
                      <span className="text-sm font-semibold text-[#f2e7d5]">
                        {rev.scores.originality ?? "–"} / 5
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-black/20 border border-white/5">
                      <span className="text-[#86868b] block text-[10px]">Technical Rigor</span>
                      <span className="text-sm font-semibold text-[#f2e7d5]">
                        {rev.scores.technicalRigor ?? "–"} / 5
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-black/20 border border-white/5">
                      <span className="text-[#86868b] block text-[10px]">Empirical Evaluation</span>
                      <span className="text-sm font-semibold text-[#f2e7d5]">
                        {rev.scores.empiricalEvaluation ?? "–"} / 5
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-black/20 border border-white/5">
                      <span className="text-[#86868b] block text-[10px]">Clarity & Style</span>
                      <span className="text-sm font-semibold text-[#f2e7d5]">
                        {rev.scores.clarity ?? "–"} / 5
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Written Comments to Authors */}
              <div className="space-y-3 text-xs pt-1">
                {rev.summary && (
                  <div>
                    <span className="text-[#f2e7d5] font-semibold block mb-1">
                      Summary of Contribution:
                    </span>
                    <p className="text-[#86868b] leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                      {rev.summary}
                    </p>
                  </div>
                )}

                {rev.strengths && (
                  <div>
                    <span className="text-emerald-400 font-semibold block mb-1">
                      Strengths & Novelty:
                    </span>
                    <p className="text-[#86868b] leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                      {rev.strengths}
                    </p>
                  </div>
                )}

                {rev.weaknesses && (
                  <div>
                    <span className="text-[#fcd386] font-semibold block mb-1">
                      Constructive Weaknesses & Author Questions:
                    </span>
                    <p className="text-[#86868b] leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                      {rev.weaknesses}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-[#f2e7d5] text-xs font-semibold transition cursor-pointer"
          >
            Close Report
          </button>
        </div>
      </div>
    </div>
  );
};
export default AuthorReviewModal;

