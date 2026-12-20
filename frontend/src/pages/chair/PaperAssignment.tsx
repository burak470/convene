import { useState } from "react";
import { Btn, Tag, Card, Stat, Bar } from "@/components/ui";

export const Assign = ({ conference = "SIGMOD 2026" }: { conference?: string }) => {
  const [papers, setPapers] = useState([
    {
      id: 1,
      title: "Adaptive Indexing for Streaming Data",
      track: "Storage Systems",
      authors: "E. Ceran, A. Gül",
      assignedReviewers: ["Dr. Ahmet Yılmaz", "Prof. Wei Chen"],
      bids: {
        "Dr. Ahmet Yılmaz": "Eager",
        "Prof. Wei Chen": "Eager",
        "Dr. Marco Rossi": "Willing",
        "Dr. Deniz Demir": "Eager",
        "Dr. Elif Kaya": "No",
        "Dr. Ayşe Aksoy": "Willing",
      } as Record<string, string>,
      cois: {
        "Dr. Elif Kaya": "Co-Author on 2024 Paper",
      } as Record<string, string>,
    },
    {
      id: 2,
      title: "Learned Cardinality Estimation at Scale",
      track: "Query Processing",
      authors: "D. Sönmez, B. Oral",
      assignedReviewers: ["Dr. Marco Rossi"],
      bids: {
        "Dr. Marco Rossi": "Eager",
        "Dr. Deniz Demir": "Eager",
        "Dr. Ahmet Yılmaz": "Willing",
        "Prof. Wei Chen": "No",
        "Dr. Elif Kaya": "Willing",
        "Dr. Ayşe Aksoy": "No",
      } as Record<string, string>,
      cois: {
        "Dr. Ahmet Yılmaz": "Same Institution (Bilkent University)",
      } as Record<string, string>,
    },
    {
      id: 3,
      title: "Graph Pattern Mining on Distributed Stores",
      track: "Data Mining",
      authors: "S. Öz, M. Tan",
      assignedReviewers: [] as string[],
      bids: {
        "Dr. Elif Kaya": "Eager",
        "Dr. Deniz Demir": "Willing",
        "Prof. Wei Chen": "Willing",
        "Dr. Marco Rossi": "No",
        "Dr. Ahmet Yılmaz": "No Bid",
        "Dr. Ayşe Aksoy": "No",
      } as Record<string, string>,
      cois: {
        "Dr. Deniz Demir": "Institutional Collaboration",
      } as Record<string, string>,
    },
    {
      id: 4,
      title: "Transactional Memory in Column Stores",
      track: "Storage Systems",
      authors: "K. Lindholm, J. Doe",
      assignedReviewers: ["Dr. Marco Rossi", "Dr. Deniz Demir", "Prof. Wei Chen"],
      bids: {
        "Dr. Marco Rossi": "Willing",
        "Dr. Deniz Demir": "Willing",
        "Prof. Wei Chen": "Willing",
        "Dr. Ahmet Yılmaz": "No",
        "Dr. Elif Kaya": "No Bid",
        "Dr. Ayşe Aksoy": "No",
      } as Record<string, string>,
      cois: {} as Record<string, string>,
    },
    {
      id: 5,
      title: "Vector Search with Graph Indexes in High Dimensions",
      track: "Data Mining",
      authors: "R. Martinez, P. Kumar",
      assignedReviewers: ["Dr. Elif Kaya"],
      bids: {
        "Dr. Elif Kaya": "Eager",
        "Dr. Marco Rossi": "Eager",
        "Dr. Ahmet Yılmaz": "Willing",
        "Prof. Wei Chen": "Willing",
        "Dr. Deniz Demir": "No",
        "Dr. Ayşe Aksoy": "No",
      } as Record<string, string>,
      cois: {} as Record<string, string>,
    },
  ]);

  const [reviewers, setReviewers] = useState([
    {
      name: "Dr. Ahmet Yılmaz",
      inst: "Bilkent University",
      expertise: "Storage Systems, Indexes",
      workload: 4,
      max: 6,
    },
    {
      name: "Prof. Wei Chen",
      inst: "Tsinghua University",
      expertise: "Distributed DBs, Cloud",
      workload: 4,
      max: 6,
    },
    {
      name: "Dr. Marco Rossi",
      inst: "ETH Zurich",
      expertise: "Query Optimization, HTM",
      workload: 3,
      max: 6,
    },
    {
      name: "Dr. Elif Kaya",
      inst: "METU",
      expertise: "Graph Mining, Big Data",
      workload: 5,
      max: 6,
    },
    {
      name: "Dr. Deniz Demir",
      inst: "Stanford University",
      expertise: "Vector Search, ML Systems",
      workload: 2,
      max: 6,
    },
    {
      name: "Dr. Ayşe Aksoy",
      inst: "Boğaziçi University",
      expertise: "Security, Privacy",
      workload: 6,
      max: 6,
    },
  ]);

  const [selectedPaperId, setSelectedPaperId] = useState<number>(1);
  const [filterTrack, setFilterTrack] = useState<string>("All");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const selectedPaper = papers.find((p) => p.id === selectedPaperId) || papers[0];

  const handleAssign = (reviewerName: string) => {
    if (selectedPaper.assignedReviewers.includes(reviewerName)) return;

    if (selectedPaper.assignedReviewers.length >= 3) {
      showToast(`Notice: "${selectedPaper.title}" already has all 3 required reviewers.`);
      return;
    }

    const coi = selectedPaper.cois[reviewerName];
    if (coi) {
      showToast(`Cannot Assign: ${reviewerName} has a Conflict of Interest (${coi}).`);
      return;
    }

    const rev = reviewers.find((r) => r.name === reviewerName);
    if (rev && rev.workload >= rev.max) {
      showToast(`Cannot Assign: ${reviewerName} is at capacity (${rev.max}/${rev.max} papers).`);
      return;
    }

    setPapers((prev) =>
      prev.map((p) =>
        p.id === selectedPaper.id
          ? { ...p, assignedReviewers: [...p.assignedReviewers, reviewerName] }
          : p,
      ),
    );

    setReviewers((prev) =>
      prev.map((r) => (r.name === reviewerName ? { ...r, workload: r.workload + 1 } : r)),
    );

    showToast(`Assigned ${reviewerName} to "${selectedPaper.title}".`);
  };

  const handleUnassign = (reviewerName: string) => {
    setPapers((prev) =>
      prev.map((p) =>
        p.id === selectedPaper.id
          ? {
            ...p,
            assignedReviewers: p.assignedReviewers.filter((name) => name !== reviewerName),
          }
          : p,
      ),
    );

    setReviewers((prev) =>
      prev.map((r) =>
        r.name === reviewerName && r.workload > 0 ? { ...r, workload: r.workload - 1 } : r,
      ),
    );

    showToast(`Removed ${reviewerName} from "${selectedPaper.title}".`);
  };

  const filteredPapers =
    filterTrack === "All" ? papers : papers.filter((p) => p.track === filterTrack);

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="p-4 rounded-xl border border-[#fcd386]/30 bg-[#fcd386]/10 text-xs text-[#fcd386] flex items-center justify-between">
          <span>{toastMsg}</span>
          <button
            onClick={() => setToastMsg(null)}
            className="cursor-pointer font-bold ml-4 hover:opacity-80"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Stats */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Stat k="Submissions" v={`${papers.length}`} s={conference} />
        <Stat
          k="Fully Assigned (3/3)"
          v={`${papers.filter((p) => p.assignedReviewers.length >= 3).length}`}
          s="Ready for evaluation"
        />
        <Stat
          k="Pending Reviewers"
          v={`${papers.filter((p) => p.assignedReviewers.length < 3).length}`}
          s="Needs assignment"
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Paper Submissions Table */}
        <div className="lg:col-span-7 space-y-4">
          <Card title="Papers Requiring Reviewer Assignment">
            <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
              {["All", "Storage Systems", "Query Processing", "Data Mining"].map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterTrack(t)}
                  className={`px-2.5 py-1 text-xs rounded-lg border transition cursor-pointer ${filterTrack === t
                      ? "bg-[#fcd386] text-[#1d1d1f] font-medium border-[#fcd386]"
                      : "border-[#4d4d4d] text-[#86868b] hover:border-[#fcd386]"
                    }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="divide-y divide-white/10">
              {filteredPapers.map((p) => {
                const isSelected = p.id === selectedPaper.id;
                const complete = p.assignedReviewers.length >= 3;
                return (
                  <div
                    key={p.id}
                    className={`py-3.5 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isSelected
                        ? "bg-white/[0.04] -mx-5 px-5 rounded-xl border border-white/10"
                        : ""
                      }`}
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#86868b]">#{p.id}</span>
                        <span className="font-medium text-[#f2e7d5] truncate text-sm">
                          {p.title}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#86868b]">
                        <Tag>{p.track}</Tag>
                        <span>Authors: {p.authors}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {p.assignedReviewers.map((rev) => (
                          <Tag key={rev} dark>
                            {rev.split(" ").slice(-1)[0]}
                          </Tag>
                        ))}
                        {p.assignedReviewers.length === 0 && (
                          <span className="text-xs text-[#e35d5b] italic">
                            No reviewers assigned
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <Tag dark={complete}>{p.assignedReviewers.length}/3 Assigned</Tag>
                      <Btn solid={isSelected} onClick={() => setSelectedPaperId(p.id)}>
                        {isSelected ? "Assigning →" : "Assign"}
                      </Btn>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right: Focused Reviewer Assignment Tool */}
        <div className="lg:col-span-5 space-y-6">
          <Card
            title={`Assign Reviewers · Paper #${selectedPaper.id}`}
            action={<Tag dark>{selectedPaper.assignedReviewers.length}/3 Assigned</Tag>}
          >
            <div className="mb-4 pb-3 border-b border-white/10">
              <div className="text-sm font-semibold text-[#f2e7d5]">{selectedPaper.title}</div>
              <div className="text-xs text-[#86868b] mt-1">
                Track: <span className="text-[#f2e7d5]">{selectedPaper.track}</span> · Authors:{" "}
                {selectedPaper.authors}
              </div>
            </div>

            {/* System Suggestion Notice (CS 353 PDF: 1.d.ii) */}
            <div className="p-3 rounded-xl bg-[#fcd386]/10 border border-[#fcd386]/25 text-xs text-[#fcd386] mb-4 flex items-center gap-2">
              <span>💡</span>
              <span>
                System Recommendation: Prioritizing reviewers who submitted <strong>Eager</strong> and <strong>Willing</strong> bids first.
              </span>
            </div>

            <div className="space-y-3">
              {[...reviewers]
                .sort((a, b) => {
                  const isAssignedA = selectedPaper.assignedReviewers.includes(a.name);
                  const isAssignedB = selectedPaper.assignedReviewers.includes(b.name);
                  if (isAssignedA && !isAssignedB) return -1;
                  if (!isAssignedA && isAssignedB) return 1;

                  const coiA = !!selectedPaper.cois[a.name];
                  const coiB = !!selectedPaper.cois[b.name];
                  if (!coiA && coiB) return -1;
                  if (coiA && !coiB) return 1;

                  const bidA = selectedPaper.bids[a.name] || "No Bid";
                  const bidB = selectedPaper.bids[b.name] || "No Bid";

                  const scoreMap: Record<string, number> = {
                    Eager: 4,
                    Willing: 3,
                    "No Bid": 2,
                    "Not Willing": 1,
                    No: 1,
                  };
                  return (scoreMap[bidB] || 0) - (scoreMap[bidA] || 0);
                })
                .map((rev) => {
                const isAssigned = selectedPaper.assignedReviewers.includes(rev.name);
                const coiReason = selectedPaper.cois[rev.name];
                const bid = selectedPaper.bids[rev.name] || "No Bid";
                const isAtCap = rev.workload >= rev.max;
                const isBlocked = !!coiReason || (isAtCap && !isAssigned);
                const isEager = bid === "Eager" && !isBlocked && !isAssigned;
                const isWilling = bid === "Willing" && !isBlocked && !isAssigned;

                return (
                  <div
                    key={rev.name}
                    className={`p-3 rounded-xl border transition ${isAssigned
                        ? "border-[#fcd386]/40 bg-[#fcd386]/5"
                        : isBlocked
                          ? "border-white/5 bg-white/[0.01] opacity-75"
                          : isEager
                          ? "border-[#fcd386]/30 bg-[#fcd386]/[0.03]"
                          : "border-white/10 bg-white/[0.02]"
                      }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="text-sm font-medium text-[#f2e7d5] flex items-center gap-1.5 flex-wrap">
                          {rev.name}
                          {isAssigned && <Tag dark>Assigned</Tag>}
                          {isEager && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-[#fcd386]/20 text-[#fcd386] font-semibold border border-[#fcd386]/30">
                              ★ Suggested: Eager
                            </span>
                          )}
                          {isWilling && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-[#f2e7d5] font-semibold border border-white/20">
                              ✓ Suggested: Willing
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#86868b]">{rev.inst}</div>
                      </div>

                      {/* Action Button */}
                      {isAssigned ? (
                        <Btn onClick={() => handleUnassign(rev.name)}>Remove</Btn>
                      ) : isBlocked ? (
                        <button
                          disabled
                          className="px-3 py-1.5 text-xs rounded-xl border border-white/10 text-[#86868b] opacity-50 cursor-not-allowed"
                        >
                          Blocked
                        </button>
                      ) : (
                        <Btn solid onClick={() => handleAssign(rev.name)}>
                          + Assign
                        </Btn>
                      )}
                    </div>

                    {/* Metadata: Bid, Workload & COI */}
                    <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-white/5">
                      <div>
                        <span className="text-[#86868b]">Bid: </span>
                        <Tag dark={bid === "Eager"}>{bid}</Tag>
                      </div>
                      <div className="text-right">
                        <span className="text-[#86868b]">Load: </span>
                        <span
                          className={`font-mono font-medium ${isAtCap ? "text-[#fcd386]" : "text-[#f2e7d5]"}`}
                        >
                          {rev.workload}/{rev.max}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2">
                      <Bar pct={(rev.workload / rev.max) * 100} />
                    </div>

                    {/* COI Warning */}
                    {coiReason ? (
                      <div className="mt-2 text-[11px] text-[#e35d5b] bg-[#e35d5b]/10 p-1.5 rounded-lg flex items-center gap-1.5 font-medium">
                        <span>⚠ COI Block:</span>
                        <span>{coiReason}</span>
                      </div>
                    ) : isAtCap && !isAssigned ? (
                      <div className="mt-2 text-[11px] text-[#86868b] bg-white/5 p-1.5 rounded-lg">
                        Reviewer workload capacity limit reached (6/6).
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
