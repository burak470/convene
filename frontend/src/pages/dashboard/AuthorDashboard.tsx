import { useEffect, useState } from "react";
import { paperApi, USE_MOCK } from "@/api";
import { authorPaperReviewsData } from "@/data/mockData";
import type { AuthorManuscript, AuthorReviewData } from "@/types/models";
import AuthorReviewModal from "@/pages/author/AuthorReviewModal";
import { ManuscriptUploadDialog } from "@/pages/author/ManuscriptUploadDialog";
import { ManuscriptList } from "./ManuscriptList";

type Selection =
  | { kind: "revision" | "final"; paper: AuthorManuscript }
  | { kind: "reviews"; paper: AuthorManuscript; reviews: AuthorReviewData };

interface Props {
  papers: AuthorManuscript[];
  onUpdate?: (paper: AuthorManuscript) => void;
}

export function AuthorDashboard({ papers, onUpdate }: Props) {
  const [selection, select] = useState<Selection | null>(null);
  const [notice, notify] = useState("");
  const close = () => select(null);

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => notify(""), 4000);
    return () => clearTimeout(timeout);
  }, [notice]);

  async function showReviews(paper: AuthorManuscript) {
    try {
      const reviews = USE_MOCK ? authorPaperReviewsData[paper.title] : await paperApi.getAuthorVisibleReviews(paper.id);
      if (reviews) select({ kind: "reviews", paper, reviews });
      else notify("No reviews available.");
    } catch {
      notify("Could not load reviews. Try again.");
    }
  }

  return (
    <>
      <ManuscriptList papers={papers}
        onRevision={paper => select({ kind: "revision", paper })}
        onCameraReady={paper => select({ kind: "final", paper })}
        onReviews={showReviews} />
      {selection && (selection.kind === "reviews" ? (
        <AuthorReviewModal
          paper={{ ...selection.reviews, cameraReadyUploaded: selection.paper.cameraReadyUploaded }}
          onClose={close}
          onUploadCameraReady={() => select({ kind: "final", paper: selection.paper })} />
      ) : (
        <ManuscriptUploadDialog paper={selection.paper} kind={selection.kind} onDismiss={close}
          onSave={updated => {
            onUpdate?.(updated);
            close();
            notify((selection.kind === "final" ? "Final PDF" : "Revision") + (USE_MOCK ? " added in demo mode." : " uploaded."));
          }} />
      ))}
      {notice && <div role="status" className="app-notice">{notice}</div>}
    </>
  );
}
