import { adminApi } from "@/api/adminApi";
import type { ConferenceSummaryDTO, ConferenceReport } from "@/types/models";
import { useState, useEffect } from "react";
import { Btn, Tag, Card, Stat } from "@/components/ui";

/* =====================================================================
   ADMIN STATISTICAL REPORTS COMPONENT (CS 353 PDF: 3.b)
   Provides 4 required reports:
   i. Number of submissions per track
   ii. Acceptance rate per track
   iii. Reviewer workload & average review completion time
   iv. Most active authors across conferences
   ===================================================================== */
export const Reports = () => {
  const [selectedConf, setSelectedConf] = useState<string>("All");
  const [activeTab, setActiveTab] = useState<"tracks" | "reviewers" | "authors">("tracks");

  const [conferences, setConferences] = useState<ConferenceSummaryDTO[]>([]);
  const [report, setReport] = useState<ConferenceReport>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    adminApi.conferences().then(setConferences).catch(() => setError("Could not load conferences."));
  }, []);
  useEffect(() => {
    let live = true;
    adminApi.getConferenceReport(selectedConf === "All" ? undefined : Number(selectedConf))
      .then(data => { if (live) setReport(data); })
      .catch(() => { if (live) setError("Could not load statistics."); });
    return () => { live = false; };
  }, [selectedConf]);

  async function generate() {
    setSaving(true);
    setError("");
    try {
      setReport(await adminApi.generateConferenceReport(Number(selectedConf)));
    } catch {
      setError("Could not generate the report.");
    } finally {
      setSaving(false);
    }
  }

  const rate = (accepted: number, count: number) => count ? +(100 * accepted / count).toFixed(1) : 0;
  const trackData = (report?.tracks ?? []).map(t => ({
    ...t, track: selectedConf === "All" ? t.conference + " / " + t.track : t.track,
    rate: rate(t.accepted, t.submissions),
  }));
  const totalSubmissions = trackData.reduce((sum, t) => sum + t.submissions, 0);
  const totalAccepted = trackData.reduce((sum, t) => sum + t.accepted, 0);
  const overallRate = rate(totalAccepted, totalSubmissions);
  const rows = report?.reviewers ?? [];
  const assignments = rows.reduce((sum, r) => sum + r.assigned, 0);
  const timed = rows.reduce((sum, r) => sum + r.timed, 0);
  const days = rows.reduce((sum, r) => sum + (r.avgDays ?? 0) * r.timed, 0);
  const reviewerData = rows.map(r => ({
    ...r, avgDays: r.avgDays == null ? "—" : r.avgDays.toFixed(1),
    status: r.assigned ? (r.assigned === r.completed ? "Complete" : (r.assigned - r.completed) + " pending") : "Unassigned",
    badge: r.assigned > r.completed ? "text-[#fcd386]" : "text-emerald-300",
  }));
  const authorData = (report?.authors ?? []).map((a, index) => ({
    ...a, rank: index + 1, rate: rate(a.accepted, a.submissions) + "%", venues: a.venues.split(" | "),
  }));

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      {!report && !error && <p>Loading statistics…</p>}
      {selectedConf !== "All" && report && <div className="flex gap-4 items-center text-xs">
        <Btn onClick={() => { if (!saving) void generate(); }}>{saving ? "Generating…" : "Generate report"}</Btn>
        {report.generation?.reportId && <span role="status">Report #{report.generation.reportId} · Last generated {report.generation.generatedAt.replace("T", " ")} UTC</span>}
      </div>}
      <div className="grid sm:grid-cols-4 gap-4">
        <Stat
          k="Total Submissions"
          v={`${totalSubmissions}`}
          s={trackData.length + " conference tracks"}
        />
        <Stat
          k="Acceptance Rate"
          v={`${overallRate}%`}
          s={`${totalAccepted} of ${totalSubmissions} papers accepted`}
        />
        <Stat
          k="Avg Reviewer Workload"
          v={rows.length ? (assignments / rows.length).toFixed(1) : "—"}
          s="Papers assigned per committee member"
        />
        <Stat
          k="Avg Turnaround Time"
          v={timed ? (days / timed).toFixed(1) + "d" : "—"}
          s="From assignment to review submit"
        />
      </div>

      {/* Conference Filter & Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-white/10 bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#86868b]">Conference Scope:</span>
          <select
            value={selectedConf}
            disabled={saving}
            onChange={(e) => { setError(""); setReport(undefined); setSelectedConf(e.target.value); }}
            className="rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-1.5 text-xs outline-none focus:border-[#fcd386] cursor-pointer"
          >
            <option value="All">All Conferences (Aggregated)</option>
            {conferences.map(c => <option key={c.conferenceId} value={c.conferenceId}>{c.name} #{c.conferenceId}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          <button
            onClick={() => setActiveTab("tracks")}
            className={`px-3 py-1.5 rounded-xl transition cursor-pointer font-medium whitespace-nowrap ${
              activeTab === "tracks"
                ? "bg-[#fcd386] text-[#1d1d1f] font-semibold"
                : "bg-white/[0.03] text-[#86868b] hover:text-white hover:bg-white/[0.08]"
            }`}
          >
            📊 Track Analytics
          </button>
          <button
            onClick={() => setActiveTab("reviewers")}
            className={`px-3 py-1.5 rounded-xl transition cursor-pointer font-medium whitespace-nowrap ${
              activeTab === "reviewers"
                ? "bg-[#fcd386] text-[#1d1d1f] font-semibold"
                : "bg-white/[0.03] text-[#86868b] hover:text-white hover:bg-white/[0.08]"
            }`}
          >
            👥 Reviewer Workload & Speed
          </button>
          <button
            onClick={() => setActiveTab("authors")}
            className={`px-3 py-1.5 rounded-xl transition cursor-pointer font-medium whitespace-nowrap ${
              activeTab === "authors"
                ? "bg-[#fcd386] text-[#1d1d1f] font-semibold"
                : "bg-white/[0.03] text-[#86868b] hover:text-white hover:bg-white/[0.08]"
            }`}
          >
            🏆 Most Active Authors
          </button>
        </div>
      </div>

      {/* TAB 1: TRACK SUBMISSIONS & ACCEPTANCE RATES */}
      {activeTab === "tracks" && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Submissions per track */}
          <Card
            title="Number of Submissions per Track"
            action={<Tag dark>{totalSubmissions} Total</Tag>}
          >
            <p className="text-xs text-[#86868b] mb-4">
              Distribution of incoming paper submissions across research tracks.
            </p>
            <div className="space-y-4">
              {report && !trackData.length && <p>No tracks in this scope.</p>}
              {trackData.map((t) => {
                const pctOfTotal = rate(t.submissions, totalSubmissions);
                return (
                  <div key={t.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#f2e7d5]">{t.track}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#fcd386] font-mono">{t.submissions} papers</span>
                        <span className="text-[11px] text-[#86868b]">({pctOfTotal}%)</span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 w-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#fcd386]"
                        style={{ width: `${pctOfTotal}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Acceptance rate per track */}
          <Card
            title="Acceptance Rate per Track"
            action={<Tag dark>Overall: {overallRate}%</Tag>}
          >
            <p className="text-xs text-[#86868b] mb-4">
              Ratio of accepted submissions approved by the program committee per track.
            </p>
            <div className="space-y-4">
              {trackData.map((t) => (
                <div key={t.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#f2e7d5]">{t.track}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#86868b]">{t.accepted}/{t.submissions} accepted</span>
                      <span className="font-semibold text-emerald-400 font-mono">{t.rate}%</span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 w-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-400"
                      style={{ width: `${t.rate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: REVIEWER WORKLOAD & AVERAGE TIME */}
      {activeTab === "reviewers" && (
        <Card
          title="Reviewer Workload & Average Review Completion Time"
        >
          <p className="text-xs text-[#86868b] mb-4">
            Turnaround includes completed reviews with a recorded assignment time.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-[11px] uppercase tracking-widest text-[#86868b] border-b border-white/10">
                  <th className="py-2.5 pr-4">Reviewer Name</th>
                  <th className="py-2.5 pr-4">Primary Affiliation</th>
                  <th className="py-2.5 pr-4 text-center">Assigned Papers</th>
                  <th className="py-2.5 pr-4 text-center">Completed</th>
                  <th className="py-2.5 pr-4 text-center">Turnaround (Days)</th>
                  <th className="py-2.5 pr-4 text-right">Workload Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {report && !reviewerData.length && <tr><td colSpan={6}>No committee members yet.</td></tr>}
                {reviewerData.map((r, i) => (
                  <tr key={i} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-medium text-[#f2e7d5]">{r.name}</td>
                    <td className="py-3 pr-4 text-[#86868b]">{r.inst}</td>
                    <td className="py-3 pr-4 text-center font-mono font-semibold text-white">{r.assigned}</td>
                    <td className="py-3 pr-4 text-center font-mono text-emerald-300">{r.completed}</td>
                    <td className="py-3 pr-4 text-center font-mono text-[#fcd386] font-semibold">{r.avgDays}</td>
                    <td className="py-3 pr-4 text-right">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium border ${r.badge}`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 3: MOST ACTIVE AUTHORS */}
      {activeTab === "authors" && (
        <Card
          title={selectedConf === "All" ? "Most Active Authors Across Conferences" : "Most Active Authors"}
        >
          <p className="text-xs text-[#86868b] mb-4">
            Ranked list of scholars with the highest submission counts in the selected scope.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-[11px] uppercase tracking-widest text-[#86868b] border-b border-white/10">
                  <th className="py-2.5 pr-4 text-center">Rank</th>
                  <th className="py-2.5 pr-4">Author Name</th>
                  <th className="py-2.5 pr-4">Institution</th>
                  <th className="py-2.5 pr-4 text-center">Total Submissions</th>
                  <th className="py-2.5 pr-4 text-center">Accepted</th>
                  <th className="py-2.5 pr-4 text-center">Acceptance Rate</th>
                  <th className="py-2.5 pr-4 text-right">Venues Participated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {report && !authorData.length && <tr><td colSpan={7}>No authors have submitted papers yet.</td></tr>}
                {authorData.map((a) => (
                  <tr key={a.rank} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 text-center">
                      <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${
                        a.rank === 1
                          ? "bg-[#fcd386] text-[#1d1d1f]"
                          : a.rank === 2
                          ? "bg-gray-300 text-black"
                          : a.rank === 3
                          ? "bg-amber-700/80 text-white"
                          : "bg-white/10 text-[#86868b]"
                      }`}>
                        {a.rank}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-medium text-[#f2e7d5]">{a.name}</td>
                    <td className="py-3 pr-4 text-[#86868b]">{a.inst}</td>
                    <td className="py-3 pr-4 text-center font-mono font-bold text-[#fcd386]">{a.submissions}</td>
                    <td className="py-3 pr-4 text-center font-mono text-emerald-400">{a.accepted}</td>
                    <td className="py-3 pr-4 text-center font-mono text-[#f2e7d5] font-semibold">{a.rate}</td>
                    <td className="py-3 pr-4 text-right">
                      <div className="flex items-center justify-end gap-1 flex-wrap">
                        {a.venues.map((v) => (
                          <span key={v} className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] text-[#86868b]">
                            {v}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
