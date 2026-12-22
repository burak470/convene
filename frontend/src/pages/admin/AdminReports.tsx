import { adminApi } from "@/api/adminApi";
import type { ConferenceSummaryDTO, ConferenceReport } from "@/types/models";
import { useState, useEffect } from "react";
import { AdminCell, AdminFilters, AdminNotice, AdminTable } from "./AdminUI";

const tabs = [
  { id: "tracks", label: "Tracks" },
  { id: "reviewers", label: "Reviewers" },
  { id: "authors", label: "Authors" },
] as const;
const rate = (accepted: number, submissions: number) => submissions ? (100 * accepted / submissions).toFixed(1) + "%" : "—";

export function Reports() {
  const [selectedConf, setSelectedConf] = useState("All");
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("tracks");
  const [conferences, setConferences] = useState<ConferenceSummaryDTO[]>([]);
  const [report, setReport] = useState<ConferenceReport>();
  const [scopeError, setScopeError] = useState("");
  const [error, setError] = useState("");
  const [savingReport, setSavingReport] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    let live = true;
    adminApi.conferences().then(rows => { if (live) setConferences(rows); })
      .catch(() => { if (live) setScopeError("Could not load the conference list."); });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    let live = true;
    adminApi.getConferenceReport(selectedConf === "All" ? undefined : Number(selectedConf))
      .then(data => { if (live) setReport(data); })
      .catch(() => { if (live) setError("Could not load statistics."); });
    return () => { live = false; };
  }, [selectedConf]);

  const tracks = report?.tracks ?? [];
  const reviewers = report?.reviewers ?? [];
  const authors = report?.authors ?? [];
  const submissions = tracks.reduce((sum, track) => sum + track.submissions, 0);
  const accepted = tracks.reduce((sum, track) => sum + track.accepted, 0);
  const assignments = reviewers.reduce((sum, row) => sum + row.assigned, 0);
  const timed = reviewers.reduce((sum, row) => sum + row.timed, 0);
  const days = reviewers.reduce((sum, row) => sum + (row.avgDays ?? 0) * row.timed, 0);
  const all = selectedConf === "All";
  const metrics = [
    { label: "Submissions", value: report ? submissions : "—" },
    { label: "Acceptance rate", value: rate(accepted, submissions) },
    { label: "Avg. reviewer workload", value: reviewers.length ? (assignments / reviewers.length).toFixed(1) : "—" },
    { label: "Avg. review time", value: timed ? (days / timed).toFixed(1) + " days" : "—" },
  ];

  const handleGenerateReport = async () => {
    if (selectedConf === "All") return;
    setSavingReport(true);
    setError("");
    setSavedNotice("");
    try {
      const generated = await adminApi.generateConferenceReport(Number(selectedConf));
      setReport(generated);
      setSavedNotice("Report snapshot saved to the database.");
    } catch {
      setError("Could not save the report snapshot.");
    } finally {
      setSavingReport(false);
    }
  };

  return <div className="admin-page">
    {scopeError && <AdminNotice error>{scopeError}</AdminNotice>}
    {error && <AdminNotice error>{error}</AdminNotice>}
    {savedNotice && <AdminNotice>{savedNotice}</AdminNotice>}
    <div className="admin-toolbar">
      <select className="admin-select" aria-label="Conference" value={selectedConf} onChange={event => {
        setReport(undefined);
        setError("");
        setSavedNotice("");
        setSelectedConf(event.target.value);
      }}>
        <option value="All">All conferences</option>
        {conferences.map(conference => <option key={conference.conferenceId} value={conference.conferenceId}>
          {conference.name}{conferences.some(other => other.conferenceId !== conference.conferenceId && other.name === conference.name) ? " #" + conference.conferenceId : ""}
        </option>)}
      </select>
      {selectedConf !== "All" && (
        <div className="flex items-center gap-3 ml-auto flex-wrap">
          {report?.generation?.generatedAt && (
            <span className="admin-muted text-xs">
              Last saved: {String(report.generation.generatedAt).replace("T", " ").slice(0, 19)} UTC
            </span>
          )}
          <button
            type="button"
            disabled={savingReport || !report}
            onClick={() => void handleGenerateReport()}
            className="admin-button admin-button--primary"
          >
            {savingReport ? "Saving…" : "Save report"}
          </button>
        </div>
      )}
    </div>
    {report ? <>
      <dl className="admin-summary">{metrics.map(metric => <div className="admin-metric" key={metric.label}>
        <dt>{metric.label}</dt><dd>{metric.value}</dd>
      </div>)}</dl>
      <div className="admin-tab-line"><AdminFilters label="Report type" options={tabs} value={tab} onChange={setTab} /></div>
      {tab === "tracks" && <AdminTable label="Track statistics" columns={[
        { label: "Track", width: "46%" },
        { label: "Submissions", width: "18%", align: "right" },
        { label: "Accepted", width: "16%", align: "right" },
        { label: "Acceptance rate", width: "20%", align: "right" },
      ]} rows={tracks.map(track => ({
        key: track.id, cells: [
          <AdminCell title={track.track} detail={all ? track.conference : undefined} />,
          track.submissions, track.accepted, rate(track.accepted, track.submissions),
        ],
      }))} empty="No tracks found." />}
      {tab === "reviewers" && <AdminTable label="Reviewer statistics" columns={[
        { label: "Reviewer", width: "36%" },
        { label: "Assigned", width: "16%", align: "right" },
        { label: "Completed", width: "16%", align: "right" },
        { label: "Pending", width: "14%", align: "right" },
        { label: "Avg. days", width: "18%", align: "right" },
      ]} rows={reviewers.map(row => ({
        key: row.id, cells: [
          <AdminCell title={row.name} detail={row.inst} />,
          row.assigned, row.completed, row.assigned - row.completed, row.avgDays == null ? "—" : row.avgDays.toFixed(1),
        ],
      }))} empty="No reviewers found." />}
      {tab === "authors" && <AdminTable label="Author statistics" columns={[
        { label: "Author", width: all ? "32%" : "46%" },
        { label: "Submissions", width: all ? "16%" : "18%", align: "right" },
        { label: "Accepted", width: all ? "13%" : "16%", align: "right" },
        { label: "Acceptance rate", width: all ? "19%" : "20%", align: "right" },
        ...(all ? [{ label: "Conferences", width: "20%" }] : []),
      ]} rows={authors.map(author => ({
        key: author.id, cells: [
          <AdminCell title={author.name} detail={author.inst} />,
          author.submissions, author.accepted, rate(author.accepted, author.submissions),
          ...(all ? [author.venues.split(" | ").filter(Boolean).join(", ") || "—"] : []),
        ],
      }))} empty="No authors found." />}
    </> : !error && <p className="admin-muted" role="status">Loading statistics…</p>}
  </div>;
}
