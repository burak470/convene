import { useCallback, useEffect, useState } from "react";
import { adminApi } from "@/api/adminApi";
import { Dialog } from "@/components/Dialog";
import type {
  ChairPaperDecision,
  ChairPaperDto,
  ChairPaperReviewDto,
  ReviewerCandidateDto,
} from "@/types/assignment";
import { AdminButton, AdminCell, AdminDetails, AdminNotice, AdminTable } from "./AdminUI";

const decided = (status: string) => status === "Accepted" || status === "Rejected";
const score = (value: number | null) => (value == null ? "—" : Number(value).toFixed(2));
const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

/**
 * Papers written by the chair of their own conference. The chair cannot assign their reviewers or
 * decide them (requirement 2c), so an administrator does both here.
 */
export function AdminChairPapers() {
  const [papers, setPapers] = useState<ChairPaperDto[]>();
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setPapers(await adminApi.chairPapers());
      setError("");
    } catch (err) {
      setError(errorText(err, "Could not load the papers."));
    }
  }, []);

  useEffect(() => {
    let live = true;
    adminApi.chairPapers()
      .then(rows => { if (live) setPapers(rows); })
      .catch(err => { if (live) setError(errorText(err, "Could not load the papers.")); });
    return () => { live = false; };
  }, []);

  const open = papers?.find(paper => paper.paperId === openId);

  return <div className="admin-page">
    {error && <AdminNotice error onDismiss={() => setError("")}>{error}</AdminNotice>}
    <p className="admin-muted">
      A conference has one chair. When the chair is an author of a paper in their own conference, they cannot
      assign its reviewers or decide it, and its reviews are hidden from them. An administrator handles these papers.
    </p>
    {papers ? <AdminTable label="Papers written by their conference chair" columns={[
      { label: "Paper", width: "32%" },
      { label: "Chair", width: "18%" },
      { label: "Reviews", width: "12%", align: "right" },
      { label: "Avg. score", width: "12%", align: "right" },
      { label: "Status", width: "14%" },
      { label: "", width: "12%", action: true },
    ]} rows={papers.map(paper => ({
      key: paper.paperId, cells: [
        <AdminCell title={`#${paper.paperId} · ${paper.title}`} detail={`${paper.conferenceName} · ${paper.trackName}`} />,
        paper.chairName,
        `${paper.completedReviews}/${paper.assignedReviewers}`,
        score(paper.avgScore),
        <AdminCell title={paper.status} detail={paper.decidedByAdmin && decided(paper.status) ? "by administrator" : undefined} />,
        <AdminButton className="!min-w-0 !px-3" onClick={() => setOpenId(paper.paperId)}>Manage</AdminButton>,
      ],
    }))} empty="No chair has submitted to their own conference." />
      : !error && <p className="admin-muted" role="status">Loading papers…</p>}
    {open && <ChairPaperDialog paper={open} onChanged={load} onDismiss={() => setOpenId(null)} />}
  </div>;
}

function ChairPaperDialog({ paper, onChanged, onDismiss }: {
  paper: ChairPaperDto; onChanged: () => Promise<void>; onDismiss: () => void;
}) {
  const [candidates, setCandidates] = useState<ReviewerCandidateDto[]>();
  const [reviews, setReviews] = useState<ChairPaperReviewDto[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    Promise.all([adminApi.chairPaperCandidates(paper.paperId), adminApi.chairPaperReviews(paper.paperId)])
      .then(([rows, list]) => { if (live) { setCandidates(rows); setReviews(list); } })
      .catch(err => { if (live) setError(errorText(err, "Could not load the paper.")); });
    return () => { live = false; };
  }, [paper.paperId]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await onChanged();
    } catch (err) {
      setError(errorText(err, "Could not complete the action."));
    } finally {
      setBusy(false);
    }
  }

  const assign = (reviewerId: number) =>
    run(async () => setCandidates(await adminApi.assignChairPaperReviewer(paper.paperId, reviewerId)));
  const unassign = (reviewerId: number) =>
    run(async () => setCandidates(await adminApi.unassignChairPaperReviewer(paper.paperId, reviewerId)));
  const decide = (status: ChairPaperDecision) => run(() => adminApi.decideChairPaper(paper.paperId, status));

  const isRemoved = paper.status === "Removed";
  const assignmentLocked = decided(paper.status) || isRemoved;
  const reviewsComplete = paper.assignedReviewers > 0 && paper.completedReviews >= paper.assignedReviewers;

  return <Dialog title={`Paper #${paper.paperId} · ${paper.title}`} size="wide" onDismiss={onDismiss} busy={busy}>
    {error && <AdminNotice error onDismiss={() => setError("")}>{error}</AdminNotice>}
    <AdminDetails items={[
      { label: "Conference", value: `${paper.conferenceName} · ${paper.trackName}` },
      { label: "Authors", value: paper.authors },
      { label: "Chair (author)", value: paper.chairName },
      { label: "Status", value: paper.status },
      { label: "Reviewers", value: `${paper.assignedReviewers} assigned · ${paper.requiredReviewers} recommended` },
      { label: "Reviews", value: `${paper.completedReviews} of ${paper.assignedReviewers} submitted` },
      { label: "Avg. score", value: score(paper.avgScore) },
      { label: "Score disagreement", value: score(paper.scoreDisagreement) },
    ]} />

    <h3>Reviewers</h3>
    {candidates ? <AdminTable label="Program committee members" columns={[
      { label: "Reviewer", width: "30%" },
      { label: "Bid", width: "14%" },
      { label: "Load", width: "12%", align: "right" },
      { label: "Conflict", width: "26%" },
      { label: "", width: "18%", action: true },
    ]} rows={[...candidates]
      .sort((a, b) =>
        `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`) ||
        a.reviewerId - b.reviewerId
      )
      .map(rev => {
      const full = !rev.assigned && rev.assignedCount >= rev.workloadCap;
      return {
        key: rev.reviewerId, cells: [
          <AdminCell title={`${rev.firstName} ${rev.lastName}`} detail={rev.affiliation ?? undefined} />,
          rev.bidLevel ? rev.bidLevel.replace("_", " ").toLowerCase() : "—",
          `${rev.assignedCount}/${rev.workloadCap}`,
          rev.conflictReason ?? "—",
          rev.assigned
            ? <AdminButton className="!min-w-0 !px-3" variant="quiet" disabled={busy || rev.reviewSubmitted || assignmentLocked}
                title={
                  assignmentLocked
                    ? "Assignments are locked after a final decision."
                    : rev.reviewSubmitted
                      ? "The review is already submitted."
                      : undefined
                }
                onClick={() => void unassign(rev.reviewerId)}>Remove</AdminButton>
            : <AdminButton className="!min-w-0 !px-3" disabled={busy || rev.conflictType != null || full || assignmentLocked}
                title={
                  assignmentLocked
                    ? "Assignments are locked after a final decision."
                    : rev.conflictType
                      ? "Conflict of interest"
                      : full
                        ? "Workload limit reached"
                        : undefined
                }
                onClick={() => void assign(rev.reviewerId)}>Assign</AdminButton>,
        ],
      };
    })} empty="The conference has no program committee members." />
      : !error && <p className="admin-muted" role="status">Loading reviewers…</p>}

    <h3>Reviews</h3>
    {reviews && reviews.length === 0 && <p className="admin-muted">No review has been submitted yet.</p>}
    {reviews?.map(review => <AdminDetails key={review.reviewId} items={[
      { label: "Reviewer", value: review.reviewerName },
      { label: "Score", value: `${score(review.score)}${review.recommendation ? " · " + review.recommendation : ""}${review.confidence ? " · confidence " + review.confidence : ""}` },
      ...review.criterionScores.map(cs => ({ label: cs.name, value: `${cs.score}/${cs.maxScore}` })),
      { label: "Comments to authors", value: review.comments },
      { label: "Confidential comments", value: review.confidentialComments },
    ]} />)}

    <footer>
      {isRemoved ? (
        <span className="admin-muted">
          Removed from the program after missing the camera-ready deadline. Decisions are locked.
        </span>
      ) : (
        <>
          {!reviewsComplete && !decided(paper.status) && <span className="admin-muted">
            A decision needs every assigned review.
          </span>}
          {decided(paper.status) && <AdminButton disabled={busy} onClick={() => void decide("Under Review")}>Reopen</AdminButton>}
          <AdminButton variant="danger" disabled={busy || !reviewsComplete || paper.status === "Rejected"}
            onClick={() => void decide("Rejected")}>Reject</AdminButton>
          <AdminButton variant="primary" disabled={busy || !reviewsComplete || paper.status === "Accepted"}
            onClick={() => void decide("Accepted")}>Accept</AdminButton>
        </>
      )}
    </footer>
  </Dialog>;
}
