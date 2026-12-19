import { useState } from "react";
import { Dialog } from "@/components/Dialog";

export interface AuthorReviewData {
  paperId: number | string;
  title: string;
  conference: string;
  track: string;
  version: string;
  decision: "Accepted" | "Rejected" | "Under Review";
  avgScore: string;
  cameraReadyDeadline?: string;
  cameraReadyUploaded?: boolean;
  reviews: {
    id: number;
    anonymousReviewerLabel: string; // e.g. "Reviewer #1"
    recommendation: string;
    confidenceLevel: string; // e.g. "5 — Expert (I work in this exact sub-field)"
    scores: {
      originality: number;
      technicalRigor: number;
      empiricalEvaluation: number;
      clarity: number;
    };
    overallScore: number;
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

export default function AuthorReviewModal({ paper, onClose, onUploadCameraReady }: AuthorReviewModalProps) {
  const [index, setIndex] = useState(0);
  const review = paper.reviews[index];

  return (
    <Dialog title="Reviews" size="wide" onDismiss={onClose}>
      <div className="space-y-2">
        <h3>{paper.title}</h3>
        <div className="flex flex-wrap items-center gap-3 text-muted">
          <span className="status" data-status={paper.decision}>{paper.decision}</span>
          {review && <span>Average {paper.avgScore}/10</span>}
          {paper.cameraReadyDeadline && !paper.cameraReadyUploaded && <span>Final due {paper.cameraReadyDeadline}</span>}
        </div>
      </div>
      {review ? <>
        <div className="list-filters flex-wrap" role="group" aria-label="Reviewers">
          {paper.reviews.map((item, i) => (
            <button key={item.id} aria-pressed={index === i} onClick={() => setIndex(i)}>
              {item.anonymousReviewerLabel}
            </button>
          ))}
        </div>
        <div className="space-y-4" aria-live="polite">
          <div className="flex items-center justify-between gap-2 font-medium text-primary">
            {review.recommendation}<span>{review.overallScore}/10</span>
          </div>
          {(["summary", "strengths", "weaknesses"] as const).map(key => (
            <section key={key}>
              <h3 className="capitalize mb-1">{key}</h3>
              <p className="whitespace-pre-line">{review[key]}</p>
            </section>
          ))}
          <details key={review.id}>
            <summary>Score breakdown</summary>
            <dl className="grid grid-cols-[1fr_auto] gap-2 mt-3">
              <dt>Originality</dt><dd>{review.scores.originality}/5</dd>
              <dt>Technical rigor</dt><dd>{review.scores.technicalRigor}/5</dd>
              <dt>Empirical evaluation</dt><dd>{review.scores.empiricalEvaluation}/5</dd>
              <dt>Clarity</dt><dd>{review.scores.clarity}/5</dd>
            </dl>
            <p className="mt-3 text-muted">Confidence: {review.confidenceLevel}</p>
          </details>
        </div>
      </> : <p>No reviews available.</p>}
      <footer>
        <button className="action" onClick={onClose}>Close</button>
        {paper.decision === "Accepted" && onUploadCameraReady && (
          <button className="action primary" onClick={onUploadCameraReady}>
            {paper.cameraReadyUploaded ? "Replace final" : "Upload final"}
          </button>
        )}
      </footer>
    </Dialog>
  );
}
