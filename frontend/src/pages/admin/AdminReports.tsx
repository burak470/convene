import { useState } from "react";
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

  // Track analytics (Submissions & Acceptance Rate per Track - CS 353 3.b.i & 3.b.ii)
  const trackData = [
    { track: "Storage Systems", submissions: 68, accepted: 15, rate: 22.1, color: "bg-blue-400" },
    { track: "Query Processing", submissions: 52, accepted: 16, rate: 30.8, color: "bg-emerald-400" },
    { track: "Data Mining", submissions: 38, accepted: 9, rate: 23.7, color: "bg-purple-400" },
    { track: "Distributed Transactions", submissions: 34, accepted: 8, rate: 23.5, color: "bg-amber-400" },
    { track: "Security & Privacy", submissions: 26, accepted: 9, rate: 34.6, color: "bg-rose-400" },
  ];

  const totalSubmissions = trackData.reduce((acc, t) => acc + t.submissions, 0); // 218
  const totalAccepted = trackData.reduce((acc, t) => acc + t.accepted, 0); // 57
  const overallRate = ((totalAccepted / totalSubmissions) * 100).toFixed(1); // 26.1%

  // Reviewer Workload & Average Review Completion Time (CS 353 3.b.iii)
  const reviewerData = [
    { name: "Dr. Ahmet Yılmaz", inst: "Bilkent University", assigned: 5, completed: 5, avgDays: "4.2d", status: "At Workload Cap (5/5)", badge: "border-amber-500/30 bg-amber-500/10 text-[#fcd386]" },
    { name: "Prof. Wei Chen", inst: "Tsinghua University", assigned: 4, completed: 4, avgDays: "3.8d", status: "Balanced (4/5)", badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" },
    { name: "Dr. Marco Rossi", inst: "ETH Zurich", assigned: 4, completed: 3, avgDays: "5.1d", status: "Balanced (4/5)", badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" },
    { name: "Dr. Deniz Demir", inst: "Stanford University", assigned: 4, completed: 4, avgDays: "3.5d", status: "Balanced (4/5)", badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" },
    { name: "Prof. Elif Kaya", inst: "METU", assigned: 3, completed: 3, avgDays: "4.9d", status: "Balanced (3/5)", badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" },
    { name: "Prof. David DeWitt", inst: "MIT", assigned: 3, completed: 2, avgDays: "6.4d", status: "Pending (2/3)", badge: "border-white/10 bg-white/5 text-[#86868b]" },
    { name: "Dr. Linda Vance", inst: "CMU", assigned: 2, completed: 1, avgDays: "7.2d", status: "Pending (1/2)", badge: "border-white/10 bg-white/5 text-[#86868b]" },
  ];

  // Most Active Authors Across Conferences (CS 353 3.b.iv)
  const authorData = [
    { rank: 1, name: "Dr. Elena Rostova", inst: "Stanford University", submissions: 8, accepted: 4, rate: "50.0%", venues: ["SIGMOD '26", "VLDB '26", "ICDE '26"] },
    { rank: 2, name: "Prof. Wei Chen", inst: "Tsinghua University", submissions: 7, accepted: 3, rate: "42.8%", venues: ["SIGMOD '26", "VLDB '26"] },
    { rank: 3, name: "Dr. Ahmet Yılmaz", inst: "Bilkent University", submissions: 6, accepted: 3, rate: "50.0%", venues: ["SIGMOD '26", "ICDE '26"] },
    { rank: 4, name: "Dr. Marco Rossi", inst: "ETH Zurich", submissions: 5, accepted: 2, rate: "40.0%", venues: ["VLDB '26", "ICDE '26"] },
    { rank: 5, name: "Dr. Deniz Demir", inst: "Stanford University", submissions: 5, accepted: 2, rate: "40.0%", venues: ["SIGMOD '26", "VLDB '26"] },
    { rank: 6, name: "Prof. Elif Kaya", inst: "METU", submissions: 4, accepted: 2, rate: "50.0%", venues: ["SIGMOD '26"] },
    { rank: 7, name: "Dr. Kemal Lindholm", inst: "KTH", submissions: 4, accepted: 1, rate: "25.0%", venues: ["VLDB '26"] },
    { rank: 8, name: "Prof. Samuel Stone", inst: "Harvard University", submissions: 3, accepted: 2, rate: "66.7%", venues: ["SIGMOD '26", "ICDE '26"] },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner Stats */}
      <div className="grid sm:grid-cols-4 gap-4">
        <Stat
          k="Total Submissions"
          v={`${totalSubmissions}`}
          s="Across 5 active conference tracks"
        />
        <Stat
          k="Acceptance Rate"
          v={`${overallRate}%`}
          s={`${totalAccepted} of ${totalSubmissions} papers accepted`}
        />
        <Stat
          k="Avg Reviewer Workload"
          v="3.6"
          s="Papers assigned per committee member"
        />
        <Stat
          k="Avg Turnaround Time"
          v="4.8d"
          s="From assignment to review submit"
        />
      </div>

      {/* Conference Filter & Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-white/10 bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#86868b]">Conference Scope:</span>
          <select
            value={selectedConf}
            onChange={(e) => setSelectedConf(e.target.value)}
            className="rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-1.5 text-xs outline-none focus:border-[#fcd386] cursor-pointer"
          >
            <option value="All">All Conferences (Aggregated)</option>
            <option value="SIGMOD 2026">SIGMOD 2026</option>
            <option value="VLDB 2026">VLDB 2026</option>
            <option value="ICDE 2026">ICDE 2026</option>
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
              {trackData.map((t) => {
                const pctOfTotal = ((t.submissions / totalSubmissions) * 100).toFixed(1);
                return (
                  <div key={t.track} className="space-y-1.5">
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
                <div key={t.track} className="space-y-1.5">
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
                      style={{ width: `${t.rate * 2.2}%` }}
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
          action={<Btn>Export CSV</Btn>}
        >
          <p className="text-xs text-[#86868b] mb-4">
            Monitoring paper distribution balance (max workload limit: 5 papers) and turnaround days from assignment to completion.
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
          title="Most Active Authors Across Conferences"
          action={<Btn>Export Scholar Rankings</Btn>}
        >
          <p className="text-xs text-[#86868b] mb-4">
            Ranked list of scholars with the highest submission counts across all hosted conference cycles.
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
