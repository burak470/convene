import { useState } from "react";
import { Btn, Tag, Card, Stat } from "@/components/ui";

const bidPapersCatalog: Record<
  string,
  {
    id: number;
    title: string;
    track: string;
    authors: string;
    institutions: string;
    abstract: string;
  }[]
> = {
  "SIGMOD 2026": [
    {
      id: 1,
      title: "Adaptive Indexing for Streaming Data",
      track: "Storage Systems",
      authors: "E. Ceran, A. Gül",
      institutions: "Bilkent University",
      abstract:
        "A self-tuning adaptive index structure tailored for high-velocity streaming data, dynamically balancing write throughput and point query latency through continuous micro-merges.",
    },
    {
      id: 2,
      title: "Learned Cardinality Estimation at Scale",
      track: "Query Processing",
      authors: "D. Sönmez, B. Oral",
      institutions: "Bilkent University",
      abstract:
        "Lightweight neural networks for query optimization that estimate join sizes with sub-millisecond inference and robustness under heavy transactional updates.",
    },
    {
      id: 3,
      title: "Frequent Pattern Mining on Graphs",
      track: "Data Mining",
      authors: "S. Öz, M. Tan",
      institutions: "METU",
      abstract:
        "Parallel subgraph isomorphism search algorithm with adaptive edge partitioning for billion-edge distributed graph databases.",
    },
    {
      id: 4,
      title: "Transactional Memory in Column Stores",
      track: "Storage Systems",
      authors: "K. Lindholm, J. Doe",
      institutions: "ETH Zurich",
      abstract:
        "Hardware transactional memory concurrency control guaranteeing strict serializability with zero locking overhead on modern multi-core processors.",
    },
    {
      id: 5,
      title: "Autonomous Index Tuning with Reinforcement Learning",
      track: "Query Processing",
      authors: "T. Weber, A. Chen",
      institutions: "Stanford University",
      abstract:
        "Continuous online index configuration agent balancing memory consumption and query speed across dynamic mixed OLTP/OLAP database workloads.",
    },
  ],
  "VLDB 2026": [
    {
      id: 11,
      title: "Autonomous Workload Forecasting for Cloud Warehouses",
      track: "Machine Learning & Databases",
      authors: "A. Gül, B. Oral",
      institutions: "Bilkent University",
      abstract:
        "Attention-based sequence models predicting cloud query arrival spikes 30 minutes in advance for proactive compute autoscaling.",
    },
    {
      id: 12,
      title: "Zero-Copy Data Lakehouse Federation",
      track: "Core Database Systems",
      authors: "J. Richter, P. Meyer",
      institutions: "TU Munich",
      abstract:
        "Unified metadata catalog and direct columnar vectorized scanning eliminating intermediate ETL materializations across multi-cloud object stores.",
    },
    {
      id: 13,
      title: "Benchmarking Vector Similarity in High Dimensions",
      track: "Benchmarking & Performance Tuning",
      authors: "M. Rossi, L. Zhang",
      institutions: "ETH Zurich",
      abstract:
        "Standardized recall-latency benchmark suite evaluating HNSW, ScaNN, and DiskANN on 100M-vector dense embeddings.",
    },
  ],
  "ICDE 2026": [
    {
      id: 21,
      title: "Distributed Graph Neural Networks on Temporal Graphs",
      track: "Graph & Semi-Structured Data",
      authors: "K. Patel, R. Martinez",
      institutions: "UC Berkeley",
      abstract:
        "Streaming graph neural network training architecture utilizing snapshot buffering to capture continuous topological graph mutations.",
    },
    {
      id: 22,
      title: "Spatial-Temporal Trajectory Indexing in Cloud Storage",
      track: "Spatial & Temporal Databases",
      authors: "H. Tanaka, Y. Sato",
      institutions: "University of Tokyo",
      abstract:
        "Hierarchical Hilbert curve spatial hashing optimizing range and k-NN queries over petabyte-scale geospatial telemetry.",
    },
  ],
};

type BidType = "Eager" | "Willing" | "Not Willing" | "Conflict of Interest";

export const Bid = ({ conference = "SIGMOD 2026" }: { conference?: string }) => {
  const papers = bidPapersCatalog[conference] || bidPapersCatalog["SIGMOD 2026"];

  const [bids, setBids] = useState<Record<number, BidType>>({
    1: "Conflict of Interest",
    2: "Conflict of Interest",
    3: "Eager",
    4: "Not Willing",
    5: "Willing",
  });

  const [coiReasons, setCoiReasons] = useState<Record<number, string>>({
    1: "Own Paper: Reviewer is a co-author (Automatic exclusion)",
    2: "Prior Co-Author: Co-authored earlier paper with D. Sönmez (VLDB 2024)",
  });

  const [expandedAbstracts, setExpandedAbstracts] = useState<Record<number, boolean>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const setBidPreference = (paperId: number, bid: BidType) => {
    setBids((prev) => ({ ...prev, [paperId]: bid }));
    if (bid === "Conflict of Interest" && !coiReasons[paperId]) {
      setCoiReasons((prev) => ({
        ...prev,
        [paperId]: "Same Institution / Current Affiliation",
      }));
    }
  };

  const toggleAbstract = (paperId: number) => {
    setExpandedAbstracts((prev) => ({
      ...prev,
      [paperId]: !prev[paperId],
    }));
  };

  // Stats calculation
  const eagerCount = Object.values(bids).filter((b) => b === "Eager").length;
  const willingCount = Object.values(bids).filter((b) => b === "Willing").length;
  const notWillingCount = Object.values(bids).filter((b) => b === "Not Willing").length;
  const coiCount = Object.values(bids).filter((b) => b === "Conflict of Interest").length;

  const handleSaveBids = () => {
    showNotification(
      `✓ Preferences saved for ${conference}: ${eagerCount} Eager, ${willingCount} Willing, ${notWillingCount} Not Willing, and ${coiCount} Conflict(s) of Interest recorded in database.`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="flex items-center justify-between p-4 rounded-xl border border-[#fcd386] bg-[#fcd386]/10 text-[#fcd386] text-sm">
          <div className="flex items-center gap-2">
            <span className="font-bold">✓</span>
            <span>{toastMsg}</span>
          </div>
          <button
            onClick={() => setToastMsg(null)}
            className="text-xs text-[#86868b] hover:text-white cursor-pointer ml-4 font-mono"
          >
            ✕
          </button>
        </div>
      )}

      {/* Conference Context & Bidding Guidelines */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-[#86868b] mb-1">
              Venue: {conference}
            </div>
            <div className="text-sm font-medium text-[#f2e7d5]">
              Declare bidding preferences and conflicts of interest
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Tag dark>{papers.length} Papers Open for Bidding</Tag>
            <Tag>Workload Cap: 6</Tag>
          </div>
        </div>
        <p className="text-xs text-[#86868b] border-t border-white/5 pt-3 leading-relaxed">
          Express your bidding preferences for papers submitted to {conference}. If you have
          personal or institutional ties with an author, or are a recent collaborator, select{" "}
          <strong className="text-[#fcd386]">Conflict of Interest</strong> to automatically enforce
          database review exclusion constraints.
        </p>
      </div>

      {/* Real-Time Bidding Summary Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Stat k="Eager Bids" v={`${eagerCount}`} s="High preference" />
        <Stat k="Willing Bids" v={`${willingCount}`} s="Acceptable workload" />
        <Stat k="Not Willing Bids" v={`${notWillingCount}`} s="Low preference" />
        <Stat k="Conflicts (COI)" v={`${coiCount}`} s="Assignment blocked" />
      </div>

      {/* Bidding Papers List */}
      <Card
        title={`Submitted Abstracts for Review Bidding · ${conference}`}
        action={
          <Btn solid onClick={handleSaveBids}>
            Save Bids & COI
          </Btn>
        }
      >
        <p className="text-xs text-[#86868b] mb-4">
          Select your bid for each paper. Reviewers who declare a Conflict of Interest are
          guaranteed zero assignment by relational integrity rules.
        </p>

        <div className="divide-y divide-white/10">
          {papers.map((paper) => {
            const isOwnPaper = paper.id === 1; // Simulated: Reviewer is an author on Paper #1 (CS 353 PDF: 1.c)
            const isAutoConflict = paper.id === 2; // Simulated: Prior co-authorship conflict (CS 353 PDF: 1.c.i)
            const currentBid = bids[paper.id] || "Not Willing";
            const isCOI = currentBid === "Conflict of Interest";
            const isAbstractOpen = expandedAbstracts[paper.id];

            return (
              <div key={paper.id} className="py-4 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Left: Paper info & authors */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#86868b]">#P-{paper.id}</span>
                      <h4 className="font-medium text-sm text-[#f2e7d5]">{paper.title}</h4>
                      <Tag>{paper.track}</Tag>
                      {isOwnPaper && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 font-medium">
                          🔒 Your Own Submission
                        </span>
                      )}
                      {isAutoConflict && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 font-medium">
                          ⚡ Automatic Co-Author COI (VLDB 2024)
                        </span>
                      )}
                      {isCOI && !isAutoConflict && !isOwnPaper && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/30 font-medium">
                          ⚠ Conflict of Interest Declared
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#86868b] flex flex-wrap items-center gap-2">
                      <span>
                        Authors: <strong className="text-[#f2e7d5]/90">{paper.authors}</strong>
                      </span>
                      <span>·</span>
                      <span>Affiliation: {paper.institutions}</span>
                      <span>·</span>
                      <button
                        type="button"
                        onClick={() => toggleAbstract(paper.id)}
                        className="text-[#fcd386] underline hover:opacity-80 cursor-pointer"
                      >
                        {isAbstractOpen ? "Hide Abstract" : "Read Abstract"}
                      </button>
                    </div>
                  </div>

                  {/* Right: Bidding Buttons (eager / willing / not willing / COI) (CS 353 PDF: 1.c) */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {isOwnPaper ? (
                      <span className="text-xs px-3 py-1.5 rounded-xl border border-white/10 bg-white/5 text-[#86868b] font-medium">
                        Excluded: Cannot Bid on Own Paper
                      </span>
                    ) : (
                      (["Eager", "Willing", "Not Willing", "Conflict of Interest"] as BidType[]).map(
                        (opt) => {
                          const isActive = currentBid === opt;
                          const isConflictButton = opt === "Conflict of Interest";

                          let btnStyle =
                            "border-[#4d4d4d] bg-[#2d2d2d] text-[#86868b] hover:border-[#fcd386] hover:text-[#f2e7d5]";
                          if (isActive) {
                            if (isConflictButton) {
                              btnStyle =
                                "bg-rose-500/20 text-rose-200 border-rose-500/60 font-semibold shadow-sm";
                            } else if (opt === "Eager") {
                              btnStyle =
                                "bg-[#fcd386] text-[#1d1d1f] border-[#fcd386] font-semibold shadow-sm";
                            } else {
                              btnStyle = "bg-white/10 text-[#f2e7d5] border-white/30 font-semibold";
                            }
                          }

                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setBidPreference(paper.id, opt)}
                              className={`px-3 py-1.5 text-xs rounded-xl border transition cursor-pointer flex items-center gap-1.5 ${btnStyle}`}
                            >
                              {isConflictButton && <span>⚠</span>}
                              <span>{opt}</span>
                            </button>
                          );
                        },
                      )
                    )}
                  </div>
                </div>

                {/* Expandable Abstract Preview */}
                {isAbstractOpen && (
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 text-xs text-[#86868b] leading-relaxed">
                    <strong className="text-[#f2e7d5] block mb-1">Abstract:</strong>
                    {paper.abstract}
                  </div>
                )}

                {/* Conflict of Interest Details Row if Selected */}
                {isCOI && (
                  <div className="p-3.5 rounded-xl bg-rose-500/[0.05] border border-rose-500/20 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs font-medium text-rose-300">
                        Specify Conflict of Interest Reason:
                      </span>
                      <span className="text-[11px] font-mono text-rose-300/80">
                        DB AUDIT: CANNOT_ASSIGN_COI_ACTIVE
                      </span>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {[
                        "Same Institution / Current Affiliation",
                        "Recent Co-Author / Collaborator (< 24 months)",
                        "Advisor / Advisee Relationship",
                        "Personal / Financial Ties",
                        "Outside Area of Expertise",
                      ].map((reason) => {
                        const isReasonSelected = coiReasons[paper.id] === reason;
                        return (
                          <button
                            key={reason}
                            type="button"
                            onClick={() =>
                              setCoiReasons((prev) => ({ ...prev, [paper.id]: reason }))
                            }
                            className={`p-2 rounded-lg text-left text-xs border transition cursor-pointer ${isReasonSelected
                                ? "bg-rose-500/20 border-rose-500/50 text-rose-200 font-medium"
                                : "bg-black/20 border-white/5 text-[#86868b] hover:border-white/20"
                              }`}
                          >
                            <span className="mr-1.5">{isReasonSelected ? "●" : "○"}</span>
                            {reason}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Save Bar */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div className="text-xs text-[#86868b]">
            Preference changes take effect immediately upon saving to the Convene database.
          </div>
          <Btn solid onClick={handleSaveBids}>
            Save Bids & COI Disclosures
          </Btn>
        </div>
      </Card>
    </div>
  );
};

export const Coi = () => <Bid />;
