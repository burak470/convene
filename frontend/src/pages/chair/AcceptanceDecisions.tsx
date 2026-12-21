import { useEffect, useState } from "react";
import { Btn, Tag, Card, Stat } from "@/components/ui";
import { assignmentApi, chairApi, USE_MOCK } from "@/api";
import { useConference } from "@/context/ConferenceContext";
import type { ReviewerCandidateDto } from "@/types/assignment";
import type { ConferenceCriterionDTO, CriterionScoreDTO } from "@/types/models";

export interface PaperDecideItem {
  id: number;
  title: string;
  track: string;
  authors: string;
  avgScore: string;
  decision: "Accept" | "Reject" | "Pending";
  requiredReviews?: number;
  isChairAuthor?: boolean;
  criteria?: ConferenceCriterionDTO[];
  reviews: {
    reviewer: string;
    inst: string;
    score: number;
    recommendation: string;
    confidence?: string;
    summary: string;
    strengths: string;
    weaknesses: string;
    confidentialComments?: string;
    criterionScores?: CriterionScoreDTO[];
    rubric: { novelty: number; rigor: number; evaluation: number; clarity: number };
  }[];
}

export const defaultChairPapers: PaperDecideItem[] = [
  {
    id: 1,
    title: "Adaptive Indexing for Streaming Data",
    track: "Storage Systems",
    authors: "Prof. Michael Stonebraker (General Chair), A. Gül",
    avgScore: "8.7",
    decision: "Pending",
    requiredReviews: 3,
    isChairAuthor: true,
    reviews: [
      {
        reviewer: "Dr. Ahmet Yılmaz",
        inst: "Bilkent University",
        score: 9,
        recommendation: "Strong Accept",
        summary:
          "Outstanding contribution on incremental adaptive indexing with rigorous streaming throughput benchmarks.",
        strengths:
          "Addresses write amplification in streaming memory; benchmarks demonstrate 2.4x throughput over B+ tree baselines.",
        weaknesses:
          "Memory footprint under burst write spikes could be discussed in greater detail.",
        rubric: { novelty: 9, rigor: 9, evaluation: 9, clarity: 8 },
      },
      {
        reviewer: "Prof. Wei Chen",
        inst: "Tsinghua University",
        score: 9,
        recommendation: "Strong Accept",
        summary:
          "Highly solid engineering and theoretical bounds for modern key-value storage engines.",
        strengths:
          "Comprehensive benchmarks against RocksDB and WiredTiger; clear hardware specifications.",
        weaknesses: "Section 5 could contrast with GPU-accelerated hash tables.",
        rubric: { novelty: 9, rigor: 8, evaluation: 10, clarity: 9 },
      },
      {
        reviewer: "Dr. Marco Rossi",
        inst: "ETH Zurich",
        score: 8,
        recommendation: "Accept",
        summary:
          "Sound and reproducible paper. The crash-recovery protocol is mathematically well-defined.",
        strengths:
          "Low tail latency under high concurrency; reproducible artifact repository provided.",
        weaknesses: "Minor typographical errors on page 6 and figure 4 labels.",
        rubric: { novelty: 8, rigor: 8, evaluation: 8, clarity: 8 },
      },
    ],
  },
  {
    id: 2,
    title: "Learned Cardinality Estimation at Scale",
    track: "Query Processing",
    authors: "D. Sönmez, B. Oral",
    avgScore: "7.7",
    decision: "Pending",
    requiredReviews: 3,
    reviews: [
      {
        reviewer: "Dr. Marco Rossi",
        inst: "ETH Zurich",
        score: 8,
        recommendation: "Accept",
        summary:
          "Practical learned database optimizer component with minimal sub-millisecond inference time.",
        strengths:
          "Lightweight neural architecture easily embeddable into PostgreSQL query optimizer.",
        weaknesses:
          "Cross-table correlation predicates require retraining under heavy transactional updates.",
        rubric: { novelty: 8, rigor: 8, evaluation: 7, clarity: 8 },
      },
      {
        reviewer: "Dr. Deniz Demir",
        inst: "Stanford University",
        score: 7,
        recommendation: "Weak Accept",
        summary: "Good empirical study of model retraining costs on dynamic analytical schemas.",
        strengths:
          "Honest evaluation of failure edge cases and out-of-distribution join queries.",
        weaknesses: "Training time overhead during continuous ingestion.",
        rubric: { novelty: 7, rigor: 7, evaluation: 8, clarity: 7 },
      },
      {
        reviewer: "Dr. Ahmet Yılmaz",
        inst: "Bilkent University",
        score: 8,
        recommendation: "Accept",
        summary: "Well executed. The query plan quality matches or exceeds traditional sampling.",
        strengths: "Clear mathematical formulating of cardinality loss function.",
        weaknesses: "Memory footprint of model weights in constrained embedded environments.",
        rubric: { novelty: 8, rigor: 8, evaluation: 8, clarity: 8 },
      },
    ],
  },
  {
    id: 3,
    title: "Differential Privacy in Collaborative Data Clean Rooms",
    track: "Data Mining",
    authors: "L. Vance, K. Thorne",
    avgScore: "5.7",
    decision: "Pending",
    requiredReviews: 3,
    reviews: [
      {
        reviewer: "Dr. Ahmet Yılmaz",
        inst: "Bilkent University",
        score: 9,
        recommendation: "Strong Accept",
        summary:
          "Groundbreaking differential privacy noise bounds for multiparty query execution. Theoretical guarantees are tight.",
        strengths:
          "First practical zero-knowledge perturbation protocol with sub-second response times on billion-record clean rooms.",
        weaknesses: "Communication overhead under non-honest-but-curious adversary assumptions.",
        rubric: { novelty: 10, rigor: 9, evaluation: 9, clarity: 9 },
      },
      {
        reviewer: "Prof. Wei Chen",
        inst: "Tsinghua University",
        score: 3,
        recommendation: "Strong Reject",
        summary:
          "Unsound adversary model; the composition theorem fails when malicious parties correlate multiple queries across partitions.",
        strengths: "Nicely typeset algorithm pseudocode.",
        weaknesses:
          "Major security flaw in proof 3.2. Practical deployment will leak individual user identifiers.",
        rubric: { novelty: 4, rigor: 3, evaluation: 3, clarity: 5 },
      },
      {
        reviewer: "Dr. Marco Rossi",
        inst: "ETH Zurich",
        score: 5,
        recommendation: "Borderline",
        summary:
          "Interesting compromise between noise injection and utility, but experimental baseline choices are questionable.",
        strengths: "Reproducible code repository provided.",
        weaknesses: "Experiments run only on synthetic Gaussian clusters; no real telemetry.",
        rubric: { novelty: 6, rigor: 5, evaluation: 4, clarity: 6 },
      },
    ],
  },
  {
    id: 4,
    title: "Transactional Memory in Column Stores",
    track: "Storage Systems",
    authors: "K. Lindholm, J. Doe",
    avgScore: "3.3",
    decision: "Reject",
    requiredReviews: 3,
    reviews: [
      {
        reviewer: "Dr. Marco Rossi",
        inst: "ETH Zurich",
        score: 4,
        recommendation: "Reject",
        summary: "Incorrect serializability proofs. The abort protocol introduces phantom reads.",
        strengths: "Interesting combination of HTM with vectorized scanning.",
        weaknesses: "Critical correctness bugs in the commit protocol.",
        rubric: { novelty: 4, rigor: 3, evaluation: 4, clarity: 5 },
      },
      {
        reviewer: "Dr. Deniz Demir",
        inst: "Stanford University",
        score: 3,
        recommendation: "Strong Reject",
        summary:
          "Provided artifact repository failed to compile and crashed during transaction benchmarks.",
        strengths: "None identified.",
        weaknesses: "Fatal flaws in concurrency control and lack of reproducibility.",
        rubric: { novelty: 3, rigor: 2, evaluation: 3, clarity: 4 },
      },
      {
        reviewer: "Prof. Wei Chen",
        inst: "Tsinghua University",
        score: 3,
        recommendation: "Strong Reject",
        summary:
          "Does not meet conference publication standards. Multiple unaddressed race conditions.",
        strengths: "Short and concise.",
        weaknesses: "Major technical deficiencies.",
        rubric: { novelty: 3, rigor: 2, evaluation: 3, clarity: 5 },
      },
    ],
  },
  {
    id: 5,
    title: "Vector Search with Graph Indexes in High Dimensions",
    track: "Data Mining",
    authors: "R. Martinez, P. Kumar",
    avgScore: "8.3",
    decision: "Accept",
    requiredReviews: 3,
    reviews: [
      {
        reviewer: "Dr. Elif Kaya",
        inst: "METU",
        score: 9,
        recommendation: "Strong Accept",
        summary: "Excellent vector search indexing method using hierarchical proximity graphs.",
        strengths: "Fast recall (>98% at 10k QPS); memory-mapped vector compression.",
        weaknesses: "Build time on 100M vectors is quite high.",
        rubric: { novelty: 9, rigor: 9, evaluation: 9, clarity: 8 },
      },
      {
        reviewer: "Dr. Marco Rossi",
        inst: "ETH Zurich",
        score: 8,
        recommendation: "Accept",
        summary: "Timely and important paper for emerging vector database architectures.",
        strengths: "Comprehensive comparison with HNSW and DiskANN.",
        weaknesses: "Quantization loss could be analyzed in higher bit depths.",
        rubric: { novelty: 8, rigor: 8, evaluation: 8, clarity: 8 },
      },
      {
        reviewer: "Dr. Ahmet Yılmaz",
        inst: "Bilkent University",
        score: 8,
        recommendation: "Accept",
        summary: "Solid industrial relevance and reproducible benchmark scripts provided.",
        strengths: "Production-ready open source code.",
        weaknesses: "Section 3 is slightly overly verbose.",
        rubric: { novelty: 8, rigor: 8, evaluation: 8, clarity: 8 },
      },
    ],
  },
  {
    id: 6,
    title: "Asynchronous Gradient Buffering for Edge Databases",
    track: "Storage Systems",
    authors: "M. Gür, N. Demir",
    avgScore: "7.5",
    decision: "Pending",
    requiredReviews: 3,
    reviews: [
      {
        reviewer: "Dr. Ahmet Yılmaz",
        inst: "Bilkent University",
        score: 8,
        recommendation: "Accept",
        summary: "Solid edge storage synchronization protocol with low write amplification.",
        strengths: "Practical edge IoT benchmarks.",
        weaknesses: "Network partitions could stall buffer flush.",
        rubric: { novelty: 8, rigor: 7, evaluation: 8, clarity: 8 },
      },
      {
        reviewer: "Dr. Marco Rossi",
        inst: "ETH Zurich",
        score: 7,
        recommendation: "Weak Accept",
        summary: "Sound buffering architecture; battery efficiency results are convincing.",
        strengths: "Hardware testbed with Raspberry Pi clusters.",
        weaknesses: "Needs comparison with RocksDB-Lite.",
        rubric: { novelty: 7, rigor: 7, evaluation: 7, clarity: 8 },
      },
    ],
  },
];

export interface DecideProps {
  conference?: string;
  papers?: PaperDecideItem[];
  setPapers?: React.Dispatch<React.SetStateAction<PaperDecideItem[]>>;
  onNavigateToSchedule?: () => void;
}

export const Decide = ({
  conference = "SIGMOD 2026",
  papers: externalPapers,
  setPapers: externalSetPapers,
  onNavigateToSchedule,
}: DecideProps = {}) => {
  const { activeChairId } = useConference();
  const conferenceTarget: number | string = activeChairId ?? conference;
  const [internalPapers, setInternalPapers] = useState<PaperDecideItem[]>(defaultChairPapers);

  const papers = externalPapers || internalPapers;
  const setPapers = externalSetPapers || setInternalPapers;

  const [selectedPaperId, setSelectedPaperId] = useState<number>(3);
  const [filterStatus, setFilterStatus] = useState<"All" | "Pending" | "Accept" | "Reject">("All");

  useEffect(() => {
    if (USE_MOCK) return;
    let cancelled = false;
    chairApi
      .listConferencePapers(conferenceTarget)
      .then((rows) => {
        if (cancelled) return;
        setPapers(rows);
        if (rows[0]) setSelectedPaperId(rows[0].id);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setToastMsg(`✕ Failed to load conference papers: ${err.message}`);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [conferenceTarget, setPapers]);

  const [activeReviewDetail, setActiveReviewDetail] = useState<{
    paperTitle: string;
    reviewer: string;
    inst: string;
    score: number;
    recommendation: string;
    confidence?: string;
    summary: string;
    strengths: string;
    weaknesses: string;
    confidentialComments?: string;
    criterionScores?: CriterionScoreDTO[];
    rubric: { novelty: number; rigor: number; evaluation: number; clarity: number };
  } | null>(null);

  // Tie-breaker assignment modal state (CS 353 PDF: 1.2.b)
  const [tieBreakerModalPaper, setTieBreakerModalPaper] = useState<PaperDecideItem | null>(null);
  const [selectedTieBreakerReviewer, setSelectedTieBreakerReviewer] = useState("Dr. Elif Kaya (METU)");
  const [tieBreakerCandidates, setTieBreakerCandidates] = useState<ReviewerCandidateDto[]>([]);
  const [selectedTieBreakerId, setSelectedTieBreakerId] = useState<number | null>(null);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [assigningTieBreaker, setAssigningTieBreaker] = useState(false);
  const [candidateError, setCandidateError] = useState<string | null>(null);

  useEffect(() => {
    if (!tieBreakerModalPaper || USE_MOCK) {
      setTieBreakerCandidates([]);
      setSelectedTieBreakerId(null);
      setCandidateError(null);
      setLoadingCandidates(false);
      return;
    }

    let cancelled = false;
    setLoadingCandidates(true);
    setCandidateError(null);
    assignmentApi
      .listCandidates(tieBreakerModalPaper.id)
      .then((rows) => {
        if (cancelled) return;
        setTieBreakerCandidates(rows);
        const firstEligible = rows.find(
          (c) => !c.assigned && c.conflictType === null && c.assignedCount < c.workloadCap,
        );
        setSelectedTieBreakerId(firstEligible ? firstEligible.reviewerId : null);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setCandidateError(err.message);
          setTieBreakerCandidates([]);
          setSelectedTieBreakerId(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCandidates(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tieBreakerModalPaper]);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3800);
  };

  const selectedPaper = papers.find((p) => p.id === selectedPaperId) || papers[0];

  // Helper to compute paper statistics and check relational integrity (CS 353 PDF: 2.b & 2.c)
  const getPaperStats = (p?: PaperDecideItem) => {
    if (!p) {
      return {
        minScore: 0,
        maxScore: 0,
        disagreement: 0,
        scaleMax: 5,
        isHighDisagreement: false,
        isCompleted: false,
        required: 0,
        isChairAuthor: false,
      };
    }
    const scores = p.reviews.map((r) => r.score);
    const minScore = scores.length > 0 ? Math.min(...scores) : 0;
    const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
    const disagreement = scores.length > 1 ? maxScore - minScore : 0;
    const criteriaList = p.criteria && p.criteria.length > 0 ? p.criteria : [];
    const scaleMin = criteriaList.length > 0
      ? Number((criteriaList.reduce((acc, c) => acc + c.minScore, 0) / criteriaList.length).toFixed(2))
      : 1;
    const scaleMax = criteriaList.length > 0
      ? Number((criteriaList.reduce((acc, c) => acc + c.maxScore, 0) / criteriaList.length).toFixed(2))
      : maxScore > 5
        ? 10
        : 5;
    const rangeSpan = Math.max(1, scaleMax - scaleMin);
    const isHighDisagreement = disagreement >= Math.max(1.5, rangeSpan * 0.35);
    const required = p.requiredReviews ?? 3;
    const isCompleted = required > 0 && p.reviews.length >= required;
    const isChairAuthor = !!p.isChairAuthor;
    return {
      minScore,
      maxScore,
      disagreement,
      scaleMax,
      isHighDisagreement,
      isCompleted,
      required,
      isChairAuthor,
    };
  };

  const selectedStats = getPaperStats(selectedPaper);

  const handleAcceptPaper = async (paperId: number) => {
    const target = papers.find((p) => p.id === paperId);
    if (!target) return;
    const stats = getPaperStats(target);

    // Policy 2.c: Check if chair is an author
    if (stats.isChairAuthor) {
      showToast("❌ Blocked: Chair cannot make decisions on papers where they are an author.");
      return;
    }

    // Policy 2.c: Check if all assigned reviews are completed
    if (!stats.isCompleted) {
      showToast(`❌ Blocked: All assigned reviews must be completed before making a decision (${target.reviews.length}/${stats.required} done).`);
      return;
    }

    try {
      const updated = await chairApi.updatePaperDecision(paperId, { status: "Accepted" });
      setPapers((prev) =>
        prev.map((p) => (p.id === paperId ? (updated || { ...p, decision: "Accept" }) : p))
      );
      showToast(`✓ Paper #${paperId} accepted for conference publication. Ready for Session Schedule.`);
    } catch (err) {
      showToast(`❌ Blocked by database policy: ${(err as Error).message}`);
    }
  };

  const handleRejectPaper = async (paperId: number) => {
    const target = papers.find((p) => p.id === paperId);
    if (!target) return;
    const stats = getPaperStats(target);

    if (stats.isChairAuthor) {
      showToast("❌ Blocked: Chair cannot make decisions on papers where they are an author.");
      return;
    }

    if (!stats.isCompleted) {
      showToast(`❌ Blocked: All assigned reviews must be completed before making a decision (${target.reviews.length}/${stats.required} done).`);
      return;
    }

    try {
      const updated = await chairApi.updatePaperDecision(paperId, { status: "Rejected" });
      setPapers((prev) =>
        prev.map((p) => (p.id === paperId ? (updated || { ...p, decision: "Reject" }) : p))
      );
      showToast(`✕ Paper #${paperId} rejected. Review feedback queued for author notification.`);
    } catch (err) {
      showToast(`❌ Blocked by database policy: ${(err as Error).message}`);
    }
  };

  const handleResetDecision = async (paperId: number) => {
    try {
      const updated = await chairApi.updatePaperDecision(paperId, { status: "Under Review" });
      setPapers((prev) =>
        prev.map((p) => (p.id === paperId ? (updated || { ...p, decision: "Pending" }) : p))
      );
      showToast(`Decision reset to Pending for Paper #${paperId}.`);
    } catch (err) {
      showToast(`✕ Failed to reset decision: ${(err as Error).message}`);
    }
  };

  // Assign additional tie-breaker reviewer when disagreement is high (CS 353 PDF: 1.2.b)
  const handleConfirmTieBreaker = async () => {
    if (!tieBreakerModalPaper) return;
    const paperId = tieBreakerModalPaper.id;

    if (!USE_MOCK) {
      if (selectedTieBreakerId == null) {
        showToast("❌ Select an eligible reviewer to assign as tie-breaker.");
        return;
      }
      const chosen = tieBreakerCandidates.find((c) => c.reviewerId === selectedTieBreakerId);
      const chosenName = chosen
        ? `${chosen.title ? `${chosen.title} ` : ""}${chosen.firstName} ${chosen.lastName}`.trim()
        : `Reviewer #${selectedTieBreakerId}`;

      setAssigningTieBreaker(true);
      try {
        await assignmentApi.assignReviewer(paperId, selectedTieBreakerId);
        const refreshed = await chairApi.listConferencePapers(conferenceTarget);
        setPapers(refreshed);
        showToast(
          `✓ Additional reviewer ${chosenName} assigned as tie-breaker for Paper #${paperId}. Decision will unlock once all assigned reviews are submitted.`
        );
        setTieBreakerModalPaper(null);
      } catch (err) {
        showToast(`❌ Could not assign tie-breaker reviewer: ${(err as Error).message}`);
      } finally {
        setAssigningTieBreaker(false);
      }
      return;
    }

    const reviewerParts = selectedTieBreakerReviewer.split(" (");
    const revName = reviewerParts[0];
    const revInst = reviewerParts[1]?.replace(")", "") || "Bilkent University";

    setPapers((prev) =>
      prev.map((p) => {
        if (p.id !== paperId) return p;
        const newReview = {
          reviewer: revName,
          inst: revInst,
          score: 8,
          recommendation: "Accept (Tie-Breaker)",
          summary:
            "Tie-breaking committee review: In-depth analysis of adversary assumptions confirms validity for honest-majority consortiums. Recommended for publication with minor revisions to section 4.",
          strengths:
            "Resolves disagreement between previous reviewers with empirical theorem proof and independent simulation.",
          weaknesses: "Authors should explicitly document cluster throughput under 30% node churn.",
          rubric: { novelty: 8, rigor: 8, evaluation: 8, clarity: 8 },
        };
        const allReviews = [...p.reviews, newReview];
        const allScores = allReviews.map((r) => r.score);
        const newAvg = (allScores.reduce((a, b) => a + b, 0) / allScores.length).toFixed(1);
        return {
          ...p,
          reviews: allReviews,
          avgScore: newAvg,
        };
      })
    );
    showToast(
      `✓ Additional reviewer ${revName} assigned as tie-breaker for Paper #${paperId}. Score updated with 4 committee evaluations.`
    );
    setTieBreakerModalPaper(null);
  };

  const acceptedCount = papers.filter((p) => p.decision === "Accept").length;
  const rejectedCount = papers.filter((p) => p.decision === "Reject").length;
  const pendingCount = papers.filter((p) => p.decision === "Pending").length;

  const filteredPapers = papers.filter((p) => {
    if (filterStatus === "All") return true;
    return p.decision === filterStatus;
  });

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="p-4 rounded-xl border border-[#fcd386]/40 bg-[#fcd386]/10 text-xs text-[#fcd386] flex items-center justify-between shadow-lg backdrop-blur-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm">ℹ</span>
            <span>{toastMsg}</span>
          </div>
          <button
            onClick={() => setToastMsg(null)}
            className="cursor-pointer font-bold ml-4 hover:opacity-80 text-sm"
          >
            ✕
          </button>
        </div>
      )}

      {/* Tie-Breaker Assignment Modal (CS 353 PDF: 2.b) */}
      {tieBreakerModalPaper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-[620px] rounded-2xl border border-white/10 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <div className="text-xs uppercase tracking-widest text-[#fcd386] font-semibold flex items-center gap-2">
                  <span>Assign Additional Reviewer (Tie-Breaker)</span>
                </div>
                <div className="text-base font-medium text-[#f2e7d5] mt-1">
                  Paper #{tieBreakerModalPaper.id}: {tieBreakerModalPaper.title}
                </div>
              </div>
              <button
                onClick={() => setTieBreakerModalPaper(null)}
                className="text-[#86868b] hover:text-white cursor-pointer text-lg p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-200">
              <strong className="block mb-1 text-rose-300">High Reviewer Disagreement Detected</strong>
              {(() => {
                const modalStats = getPaperStats(tieBreakerModalPaper);
                return (
                  <>
                    Current committee ratings span from{" "}
                    <strong>
                      {modalStats.minScore}/{modalStats.scaleMax}
                    </strong>{" "}
                    to{" "}
                    <strong>
                      {modalStats.maxScore}/{modalStats.scaleMax}
                    </strong>{" "}
                    (Score disagreement Δ = {modalStats.disagreement.toFixed(2)}). Under conference
                    policy, you may assign an additional conflict-free PC member to break the tie.
                  </>
                );
              })()}
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#f2e7d5]">
                Select Additional Expert Reviewer from Program Committee:
              </span>
              {!USE_MOCK ? (
                loadingCandidates ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 text-xs text-[#86868b]">
                    Loading conflict-free Program Committee candidates...
                  </div>
                ) : candidateError ? (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-200">
                    Failed to load candidates: {candidateError}
                  </div>
                ) : tieBreakerCandidates.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 text-xs text-[#86868b]">
                    No Program Committee members found for this conference. Add reviewers on the Paper Assignment page first.
                  </div>
                ) : (
                  <select
                    value={selectedTieBreakerId ?? ""}
                    onChange={(e) =>
                      setSelectedTieBreakerId(e.target.value ? Number(e.target.value) : null)
                    }
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#fcd386] cursor-pointer"
                  >
                    {!tieBreakerCandidates.some(
                      (c) => !c.assigned && c.conflictType === null && c.assignedCount < c.workloadCap,
                    ) && (
                      <option value="">-- No eligible conflict-free reviewer available --</option>
                    )}
                    {tieBreakerCandidates.map((c) => {
                      const fullName = `${c.title ? `${c.title} ` : ""}${c.firstName} ${c.lastName}`.trim();
                      const aff = c.affiliation ? ` (${c.affiliation})` : "";
                      const bid = c.bidLevel ? c.bidLevel.replace("_", " ") : "No bid";
                      const ineligibleReason = c.assigned
                        ? "Already assigned"
                        : c.conflictType
                          ? `COI: ${c.conflictType}`
                          : c.assignedCount >= c.workloadCap
                            ? "Workload full"
                            : null;
                      return (
                        <option
                          key={c.reviewerId}
                          value={c.reviewerId}
                          disabled={ineligibleReason !== null}
                        >
                          {fullName}
                          {aff} · Bid: {bid} · Load: {c.assignedCount}/{c.workloadCap}
                          {ineligibleReason ? ` [${ineligibleReason}]` : ""}
                        </option>
                      );
                    })}
                  </select>
                )
              ) : (
                <select
                  value={selectedTieBreakerReviewer}
                  onChange={(e) => setSelectedTieBreakerReviewer(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#fcd386] cursor-pointer"
                >
                  <option value="Dr. Elif Kaya (METU)">Dr. Elif Kaya (METU) · Bidding: Willing · Workload: 3/5</option>
                  <option value="Prof. David DeWitt (MIT)">Prof. David DeWitt (MIT) · Bidding: Willing · Workload: 2/5</option>
                  <option value="Dr. Elena Rostova (Stanford University)">Dr. Elena Rostova (Stanford University) · Bidding: Eager · Workload: 2/5</option>
                  <option value="Dr. Kemal Lindholm (KTH)">Dr. Kemal Lindholm (KTH) · Bidding: Willing · Workload: 1/5</option>
                </select>
              )}
              <p className="text-[11px] text-[#86868b]">
                Reviewer must have no declared or co-authorship conflict of interest and must be under the conference workload cap.
              </p>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setTieBreakerModalPaper(null)}
                className="px-4 py-2 text-xs rounded-xl border border-white/10 text-[#86868b] hover:text-white hover:bg-white/5 transition cursor-pointer"
              >
                Cancel
              </button>
              <Btn
                solid
                onClick={handleConfirmTieBreaker}
                disabled={
                  assigningTieBreaker ||
                  (!USE_MOCK && (loadingCandidates || selectedTieBreakerId === null))
                }
              >
                {assigningTieBreaker ? "Assigning..." : "Confirm Tie-Breaker Assignment →"}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Review Report Modal */}
      {activeReviewDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-[680px] rounded-2xl border border-white/10 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs uppercase tracking-widest text-[#fcd386] font-semibold flex items-center gap-2">
                  <span>Detailed Committee Review Report</span>
                  <Tag dark>Chair Assessment</Tag>
                </div>
                <div className="text-lg font-medium text-[#f2e7d5] mt-1">
                  {activeReviewDetail.paperTitle}
                </div>
                <div className="text-xs text-[#86868b] mt-0.5">
                  Evaluated by:{" "}
                  <span className="text-[#f2e7d5] font-medium">{activeReviewDetail.reviewer}</span> (
                  {activeReviewDetail.inst})
                </div>
              </div>
              <button
                onClick={() => setActiveReviewDetail(null)}
                className="text-[#86868b] hover:text-white cursor-pointer text-lg p-1.5 rounded-lg hover:bg-white/5 transition"
              >
                ✕
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
              {(() => {
                const detailScaleMax =
                  activeReviewDetail.criterionScores && activeReviewDetail.criterionScores.length > 0
                    ? Number(
                        (
                          activeReviewDetail.criterionScores.reduce((acc, c) => acc + c.maxScore, 0) /
                          activeReviewDetail.criterionScores.length
                        ).toFixed(2),
                      )
                    : activeReviewDetail.score > 5
                      ? 10
                      : 5;
                return (
                  <>
                    <div className="text-sm flex flex-wrap items-center gap-3">
                      <div>
                        <span className="text-[#86868b]">Reviewer Score:</span>{" "}
                        <span className="text-2xl font-light text-[#fcd386] ml-1">
                          {activeReviewDetail.score}/{detailScaleMax}
                        </span>
                      </div>
                      {activeReviewDetail.confidence && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full border border-white/10 bg-white/5 text-[#d0d0d5]">
                          Confidence: <strong className="text-[#f2e7d5]">{activeReviewDetail.confidence}</strong>
                        </span>
                      )}
                    </div>
                    <Tag dark={activeReviewDetail.score >= detailScaleMax * 0.75}>
                      {activeReviewDetail.recommendation}
                    </Tag>
                  </>
                );
              })()}
            </div>

            {activeReviewDetail.criterionScores && activeReviewDetail.criterionScores.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                {activeReviewDetail.criterionScores.map((cs) => (
                  <div
                    key={cs.criterionId}
                    className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5"
                  >
                    <div className="text-[10px] text-[#86868b] uppercase font-medium truncate" title={cs.name}>
                      {cs.name}
                    </div>
                    <div className="text-base font-semibold text-[#f2e7d5] mt-1">
                      {cs.score}/{cs.maxScore}
                    </div>
                    <div className="text-[10px] text-[#86868b]">
                      range {cs.minScore}–{cs.maxScore}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                  <div className="text-[10px] text-[#86868b] uppercase font-medium">Novelty</div>
                  <div className="text-base font-semibold text-[#f2e7d5] mt-1">
                    {activeReviewDetail.rubric.novelty}/{activeReviewDetail.rubric.novelty > 5 ? 10 : 5}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                  <div className="text-[10px] text-[#86868b] uppercase font-medium">Rigor</div>
                  <div className="text-base font-semibold text-[#f2e7d5] mt-1">
                    {activeReviewDetail.rubric.rigor}/{activeReviewDetail.rubric.rigor > 5 ? 10 : 5}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                  <div className="text-[10px] text-[#86868b] uppercase font-medium">Evaluation</div>
                  <div className="text-base font-semibold text-[#f2e7d5] mt-1">
                    {activeReviewDetail.rubric.evaluation}/{activeReviewDetail.rubric.evaluation > 5 ? 10 : 5}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                  <div className="text-[10px] text-[#86868b] uppercase font-medium">Clarity</div>
                  <div className="text-base font-semibold text-[#f2e7d5] mt-1">
                    {activeReviewDetail.rubric.clarity}/{activeReviewDetail.rubric.clarity > 5 ? 10 : 5}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3 text-xs leading-relaxed max-h-[260px] overflow-y-auto pr-1">
              <div>
                <span className="font-semibold text-[#f2e7d5] block mb-1">Qualitative Summary:</span>
                <p className="bg-white/[0.02] p-2.5 rounded-lg border border-white/5 text-[#d0d0d5]">
                  {activeReviewDetail.summary}
                </p>
              </div>
              <div>
                <span className="font-semibold text-[#f2e7d5] block mb-1">Key Strengths:</span>
                <p className="bg-white/[0.02] p-2.5 rounded-lg border border-white/5 text-[#a0d2b0]">
                  {activeReviewDetail.strengths}
                </p>
              </div>
              <div>
                <span className="font-semibold text-[#f2e7d5] block mb-1">Areas for Improvement:</span>
                <p className="bg-white/[0.02] p-2.5 rounded-lg border border-white/5 text-[#e5a09b]">
                  {activeReviewDetail.weaknesses}
                </p>
              </div>
              {activeReviewDetail.confidentialComments && (
                <div className="p-3 rounded-xl border border-rose-500/25 bg-rose-500/[0.06]">
                  <span className="font-semibold text-rose-300 flex items-center gap-1.5 mb-1">
                    <span>🔒</span>
                    <span>Confidential Comments to PC Chair (Hidden from Authors):</span>
                  </span>
                  <p className="text-rose-100/90">{activeReviewDetail.confidentialComments}</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-white/10 flex justify-end">
              <Btn solid onClick={() => setActiveReviewDetail(null)}>
                Close Review Report
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* Decision Summary Stats */}
      <div className="grid sm:grid-cols-4 gap-4">
        <Stat
          k="Evaluated Submissions"
          v={`${papers.length}`}
          s="Listed with average review scores"
        />
        <Stat
          k="Accepted Papers"
          v={`${acceptedCount}`}
          s="Approved for conference publication"
        />
        <Stat
          k="Rejected Submissions"
          v={`${rejectedCount}`}
          s="Reviews queued for author feedback"
        />
        <Stat
          k="Pending Decisions"
          v={`${pendingCount}`}
          s="Awaiting chair review & action"
        />
      </div>

      {/* Main Grid: Papers list & Selected Paper Reviews */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Papers list with filters */}
        <div className="lg:col-span-5 space-y-4">
          <Card
            title="Papers Under Review"
            action={<Tag dark>{papers.length} Papers</Tag>}
          >
            <p className="text-xs text-[#86868b] mb-3">
              Lists papers with average review scores, completed reviews count, and reviewer disagreement (Δ = max - min score).
            </p>

            {/* Filter Chips */}
            <div className="flex items-center gap-1.5 mb-3 overflow-x-auto pb-1 text-xs">
              {(
                [
                  { label: "All", count: papers.length },
                  { label: "Pending", count: pendingCount },
                  { label: "Accept", count: acceptedCount },
                  { label: "Reject", count: rejectedCount },
                ] as const
              ).map(({ label, count }) => {
                const isActive = filterStatus === label;
                return (
                  <button
                    key={label}
                    onClick={() => setFilterStatus(label)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer shrink-0 ${
                      isActive
                        ? "bg-[#fcd386] text-[#1d1d1f] font-semibold"
                        : "bg-white/[0.04] text-[#86868b] hover:text-white hover:bg-white/[0.08]"
                    }`}
                  >
                    {label === "Accept" ? "Accepted" : label === "Reject" ? "Rejected" : label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-white/10 max-h-[640px] overflow-y-auto pr-1">
              {filteredPapers.map((p) => {
                const isSelected = p.id === selectedPaper?.id;
                const stats = getPaperStats(p);
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPaperId(p.id)}
                    className={`py-3.5 px-3 rounded-xl transition cursor-pointer ${
                      isSelected
                        ? "bg-white/[0.07] border border-[#fcd386]/50 shadow-md"
                        : "hover:bg-white/[0.03] border border-transparent"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-[#86868b]">#{p.id}</span>
                          <span className="font-medium text-sm text-[#f2e7d5] truncate">{p.title}</span>
                        </div>
                        <div className="text-xs text-[#86868b] mt-0.5 truncate">
                          {p.track} · {p.authors}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-sm font-semibold text-[#fcd386]">{p.avgScore}</span>
                        <div className="text-[10px] text-[#86868b]">avg score</div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] text-[#86868b]">
                          {p.reviews.length}/{stats.required} reviews
                        </span>
                        {stats.isHighDisagreement && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            High Δ {stats.disagreement.toFixed(1)}
                          </span>
                        )}
                        {!stats.isHighDisagreement && stats.disagreement > 0 && (
                          <span className="text-[10px] text-[#86868b]">
                            Δ {stats.disagreement.toFixed(1)}
                          </span>
                        )}
                        {stats.isChairAuthor && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                            Chair COI
                          </span>
                        )}
                      </div>
                      <div>
                        {p.decision === "Accept" ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            ✓ Accepted
                          </span>
                        ) : p.decision === "Reject" ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            ✕ Rejected
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-[#fcd386] border border-amber-500/30">
                            ⏳ Pending Decision
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {filteredPapers.length === 0 && (
                <div className="py-8 text-center text-xs text-[#86868b]">
                  No papers found in the "{filterStatus}" list.
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right: Selected Paper Review Details & Pure Acceptance Decision */}
        <div className="lg:col-span-7 space-y-6">
          {!selectedPaper ? (
            <Card title="Paper Evaluation & Decision">
              <div className="py-12 text-center text-xs text-[#86868b]">
                No papers found for this conference yet.
              </div>
            </Card>
          ) : (
          <Card
            title={`Paper Evaluation & Decision · ID #${selectedPaper.id}`}
            action={
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#86868b]">Decision:</span>
                {selectedPaper.decision === "Accept" ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    ✓ Accepted
                  </span>
                ) : selectedPaper.decision === "Reject" ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    ✕ Rejected
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-[#fcd386] border border-amber-500/40">
                    ⏳ Pending Decision
                  </span>
                )}
              </div>
            }
          >
            {/* Header: Paper Information Banner */}
            <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02] mb-6">
              <div className="text-base font-semibold text-[#f2e7d5]">{selectedPaper.title}</div>
              <div className="text-xs text-[#86868b] mt-1.5 flex flex-wrap items-center gap-2">
                <Tag>{selectedPaper.track}</Tag>
                <span>
                  Authors: <strong className="text-[#f2e7d5]">{selectedPaper.authors}</strong>
                </span>
                <span>·</span>
                <span className="text-[#fcd386] font-semibold">
                  Composite Review Score: {selectedPaper.avgScore} / {selectedStats.scaleMax}
                </span>
              </div>
            </div>

            {/* RELATIONAL INTEGRITY CHECKS */}
            <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02] space-y-3 mb-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-[11px] uppercase tracking-widest text-[#fcd386] font-semibold flex items-center gap-1.5">
                  <span>🛡 Relational & Policy Checks</span>
                </span>
                <span className="text-[10px] text-[#86868b] font-mono">ENFORCED</span>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                {/* 1. Review Completeness */}
                <div
                  className={`p-3 rounded-lg border ${
                    selectedStats.isCompleted
                      ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-200"
                  }`}
                >
                  <div className="text-[10px] text-[#86868b] uppercase font-medium">Assigned Reviews</div>
                  <div className="font-semibold mt-1">
                    {selectedStats.isCompleted
                      ? `✓ ${selectedPaper.reviews.length}/${selectedStats.required} Completed`
                      : `⚠️ ${selectedPaper.reviews.length}/${selectedStats.required} (Incomplete)`}
                  </div>
                </div>

                {/* 2. Disagreement Metric */}
                <div
                  className={`p-3 rounded-lg border ${
                    selectedStats.isHighDisagreement
                      ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                      : "border-white/10 bg-white/[0.02] text-[#f2e7d5]"
                  }`}
                >
                  <div className="text-[10px] text-[#86868b] uppercase font-medium">Score Disagreement</div>
                  <div className="font-semibold mt-1">
                    Δ = {selectedStats.disagreement.toFixed(1)} ({selectedStats.minScore} - {selectedStats.maxScore})
                  </div>
                </div>

                {/* 3. Chair Authorship COI */}
                <div
                  className={`p-3 rounded-lg border ${
                    selectedStats.isChairAuthor
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
                      : "border-emerald-500/20 bg-emerald-500/5 text-emerald-300"
                  }`}
                >
                  <div className="text-[10px] text-[#86868b] uppercase font-medium">Chair Authorship</div>
                  <div className="font-semibold mt-1">
                    {selectedStats.isChairAuthor ? "🔒 Author (COI Lock)" : "✓ Independent (No COI)"}
                  </div>
                </div>
              </div>
            </div>

            {/* HIGH DISAGREEMENT BANNER & TIE-BREAKER ACTION */}
            {selectedStats.isHighDisagreement && (
              <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/[0.08] text-xs space-y-2 mb-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-rose-300 font-semibold text-sm">
                    <span>⚠️</span>
                    <span>High Reviewer Disagreement Detected (Δ = {selectedStats.disagreement.toFixed(1)})</span>
                  </div>
                  <button
                    onClick={() => setTieBreakerModalPaper(selectedPaper)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#fcd386] text-[#1d1d1f] hover:opacity-90 font-semibold transition cursor-pointer text-xs whitespace-nowrap shadow-sm"
                  >
                    + Assign Additional Reviewer (Tie-Breaker)
                  </button>
                </div>
                <p className="text-[#d0d0d5] leading-relaxed">
                  The difference between maximum ({selectedStats.maxScore}/{selectedStats.scaleMax}) and minimum ({selectedStats.minScore}/{selectedStats.scaleMax}) review scores is high. The Program Committee Chair may assign an additional tie-breaker reviewer to resolve conflicting recommendations.
                </p>
              </div>
            )}

            {/* CHAIR AUTHORSHIP CONFLICT BANNER */}
            {selectedStats.isChairAuthor && (
              <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.08] text-xs space-y-1.5 mb-6">
                <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
                  <span>🔒</span>
                  <span>Chair Authorship Conflict of Interest</span>
                </div>
                <p className="text-amber-100/90 leading-relaxed">
                  As an author on this paper (<em>{selectedPaper.authors}</em>), you are strictly prohibited from recording an acceptance or rejection decision. The final decision is delegated to independent Co-Chair Dr. Elena Rostova.
                </p>
              </div>
            )}

            {/* INCOMPLETE REVIEWS WARNING */}
            {!selectedStats.isCompleted && (
              <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.08] text-xs space-y-1.5 mb-6">
                <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
                  <span>⏳</span>
                  <span>Pending Committee Reviews</span>
                </div>
                <p className="text-amber-100/90 leading-relaxed">
                  Only <strong>{selectedPaper.reviews.length} of {selectedStats.required}</strong> assigned committee reviews have been completed. All assigned reviews must be completed before recording a formal decision.
                </p>
              </div>
            )}

            {/* PAPER ACCEPTANCE DECISION ACTIONS */}
            <div className="p-5 rounded-2xl border border-white/15 bg-white/[0.03] space-y-4 mb-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h4 className="text-sm font-semibold text-[#f2e7d5] flex items-center gap-2">
                    <span>Chair Acceptance Decision</span>
                  </h4>
                  <p className="text-xs text-[#86868b] mt-0.5">
                    Record formal conference acceptance or rejection. Decisions require completed reviews and zero chair authorship conflict.
                  </p>
                </div>
                {selectedPaper.decision !== "Pending" && !selectedStats.isChairAuthor && (
                  <button
                    onClick={() => handleResetDecision(selectedPaper.id)}
                    className="text-xs text-[#86868b] hover:text-white cursor-pointer px-2 py-1 rounded hover:bg-white/5 transition"
                    title="Reset to Pending"
                  >
                    ↺ Reset Decision
                  </button>
                )}
              </div>

              {selectedPaper.decision === "Pending" ? (
                /* PENDING DECISION */
                <div className="space-y-3 pt-1">
                  <p className="text-xs text-[#d0d0d5]">
                    Review the {selectedPaper.reviews.length} committee evaluations below. Once satisfied, submit the final acceptance or rejection decision for this paper:
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10">
                    <span className="text-xs text-[#86868b]">
                      Average reviewer score: <strong className="text-[#fcd386]">{selectedPaper.avgScore} / 10</strong>
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => handleRejectPaper(selectedPaper.id)}
                        disabled={selectedStats.isChairAuthor || !selectedStats.isCompleted}
                        className={`px-4 py-2 text-xs rounded-xl border font-medium transition ${
                          selectedStats.isChairAuthor || !selectedStats.isCompleted
                            ? "border-white/10 text-[#86868b] opacity-40 cursor-not-allowed"
                            : "border-rose-500/40 text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                        }`}
                        title={
                          selectedStats.isChairAuthor
                            ? "Chair is an author on this paper"
                            : !selectedStats.isCompleted
                            ? "All assigned reviews must be completed first"
                            : "Reject paper"
                        }
                      >
                        ✕ Reject Paper
                      </button>
                      <button
                        onClick={() => handleAcceptPaper(selectedPaper.id)}
                        disabled={selectedStats.isChairAuthor || !selectedStats.isCompleted}
                        className={`px-5 py-2 text-xs rounded-xl font-semibold transition shadow-sm ${
                          selectedStats.isChairAuthor || !selectedStats.isCompleted
                            ? "bg-white/10 text-[#86868b] opacity-40 cursor-not-allowed"
                            : "bg-[#fcd386] text-[#1d1d1f] hover:opacity-90 cursor-pointer"
                        }`}
                        title={
                          selectedStats.isChairAuthor
                            ? "Chair is an author on this paper"
                            : !selectedStats.isCompleted
                            ? "All assigned reviews must be completed first"
                            : "Accept paper into conference"
                        }
                      >
                        ✓ Accept Paper
                      </button>
                    </div>
                  </div>
                </div>
              ) : selectedPaper.decision === "Accept" ? (
                /* ACCEPTED STATUS */
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-emerald-300 font-semibold text-sm flex items-center gap-2">
                        <span>✓ Paper Accepted for Conference Publication</span>
                        <Tag dark>Approved</Tag>
                      </div>
                      <p className="text-xs text-[#d0d0d5] mt-1">
                        This paper is accepted into <strong>{selectedPaper.track}</strong>. It is now placed in the <strong>Session Schedule</strong> tab for time slot allocation.
                      </p>
                    </div>
                    {onNavigateToSchedule && (
                      <button
                        onClick={onNavigateToSchedule}
                        className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] text-xs font-semibold hover:opacity-90 transition cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                      >
                        Go to Session Schedule (03) →
                      </button>
                    )}
                  </div>
                  <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-xs">
                    <span className="text-[#86868b]">Authors will receive camera-ready instructions upon publication.</span>
                    {!selectedStats.isChairAuthor && (
                      <button
                        onClick={() => handleRejectPaper(selectedPaper.id)}
                        className="text-rose-300 hover:underline cursor-pointer"
                      >
                        Change to Reject
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* REJECTED STATUS */
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-rose-300 font-semibold text-xs flex items-center gap-1.5">
                        <span>✕ Paper Rejected</span>
                        <span className="text-[#86868b]">· Will not be published</span>
                      </div>
                      <p className="text-xs text-[#86868b] mt-1">
                        Authors will receive constructive reviewer comments and rubric scores upon notification dispatch.
                      </p>
                    </div>
                    {!selectedStats.isChairAuthor && (
                      <button
                        onClick={() => handleAcceptPaper(selectedPaper.id)}
                        className="px-3.5 py-1.5 rounded-lg border border-white/20 text-[#f2e7d5] hover:bg-white/10 transition cursor-pointer text-xs shrink-0"
                      >
                        Reconsider & Accept Paper
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* List of Reviewers & Scores with "Go to Review" Button */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs uppercase tracking-wider text-[#86868b] font-semibold">
                  Assigned Committee Evaluations ({selectedPaper.reviews.length} Completed)
                </div>
                <div className="text-xs text-[#86868b]">
                  Read reviewer evaluations before making decision
                </div>
              </div>

              {selectedPaper.reviews.map((rev, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-white/10 bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-white/20 transition"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-[#f2e7d5]">{rev.reviewer}</span>
                      <span className="text-xs text-[#86868b]">({rev.inst})</span>
                      <Tag dark={rev.score >= (rev.score > 5 ? 8 : 4)}>{rev.recommendation}</Tag>
                      {rev.confidence && (
                        <span className="text-[11px] text-[#86868b]">· Conf: {rev.confidence}</span>
                      )}
                    </div>

                    <p className="text-xs text-[#86868b] line-clamp-2 italic">"{rev.summary}"</p>

                    <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                      {rev.criterionScores && rev.criterionScores.length > 0 ? (
                        rev.criterionScores.map((cs) => (
                          <span key={cs.criterionId} className="text-[#86868b]">
                            {cs.name}:{" "}
                            <strong className="text-[#f2e7d5]">
                              {cs.score}/{cs.maxScore}
                            </strong>
                          </span>
                        ))
                      ) : (
                        <>
                          <span className="text-[#86868b]">
                            Novelty:{" "}
                            <strong className="text-[#f2e7d5]">
                              {rev.rubric.novelty}/{rev.rubric.novelty > 5 ? 10 : 5}
                            </strong>
                          </span>
                          <span className="text-[#86868b]">
                            Rigor:{" "}
                            <strong className="text-[#f2e7d5]">
                              {rev.rubric.rigor}/{rev.rubric.rigor > 5 ? 10 : 5}
                            </strong>
                          </span>
                          <span className="text-[#86868b]">
                            Evaluation:{" "}
                            <strong className="text-[#f2e7d5]">
                              {rev.rubric.evaluation}/{rev.rubric.evaluation > 5 ? 10 : 5}
                            </strong>
                          </span>
                          <span className="text-[#86868b]">
                            Clarity:{" "}
                            <strong className="text-[#f2e7d5]">
                              {rev.rubric.clarity}/{rev.rubric.clarity > 5 ? 10 : 5}
                            </strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-3xl font-light text-[#fcd386] tracking-tight">
                        {rev.score}
                        <span className="text-xs text-[#86868b]">
                          /
                          {rev.criterionScores && rev.criterionScores.length > 0
                            ? Number(
                                (
                                  rev.criterionScores.reduce((acc, c) => acc + c.maxScore, 0) /
                                  rev.criterionScores.length
                                ).toFixed(2),
                              )
                            : rev.score > 5
                              ? 10
                              : 5}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#86868b]">Reviewer Score</div>
                    </div>

                    {/* "Go to Review" Button to view full reviewer report */}
                    <Btn
                      onClick={() =>
                        setActiveReviewDetail({
                          paperTitle: selectedPaper.title,
                          ...rev,
                        })
                      }
                      className="whitespace-nowrap"
                    >
                      Go to Review →
                    </Btn>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-[#86868b]">
              <span>
                Formal acceptance & rejection letters will be dispatched to authors upon batch publishing.
              </span>
              <Btn solid onClick={() => showToast("Decisions saved and queued for formal author dispatch.")}>
                Publish All Decisions
              </Btn>
            </div>
          </Card>
          )}
        </div>
      </div>
    </div>
  );
};
