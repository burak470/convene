import { useConference } from "@/context/ConferenceContext";
import { MetricCard, HorizontalBar } from "@/components/ui";

export function ConferenceOverview() {
  const { chairCatalog, activeChairId, activeChairConference: confName } = useConference();
  const chaired = chairCatalog.find(c => c.conferenceId === activeChairId);
  return chaired ? (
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
        <MetricCard label="Camera-ready deadline" value={chaired.cameraReadyDeadline?.slice(0, 10) ?? "Not set"}
          subtext={chaired.cameraReadyDeadline ? chaired.cameraReadyDeadline.slice(11, 16) + " UTC" : undefined} />
        <MetricCard label="Submissions per author" value={chaired.maxSubmissionsPerAuthor} />
        <MetricCard label="Papers per reviewer" value={chaired.maxPapersPerReviewer} />
      </div>
      {chaired.reviewCriteria.length > 0 && <p className="text-sm text-heading">
        <strong>Review criteria</strong> &middot; {chaired.reviewCriteria.map(item => `${item.name} (${item.minScore}–${item.maxScore})`).join(", ")}
      </p>}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-primary">Submissions by track</h2>
        {chaired.tracks.map(t => <HorizontalBar key={t.trackId} label={t.name}
          value={t.submissions} max={chaired.submissionCount || 1} />)}
      </div>
    </div>
  ) : <p>Select a conference or create one to see its overview.</p>;
}
