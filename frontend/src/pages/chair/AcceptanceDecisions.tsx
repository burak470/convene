import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Lock,
  RotateCcw,
  Send,
  ShieldCheck,
  UserPlus,
  X,
  XCircle,
} from "lucide-react";
import { Btn, Tag } from "@/components/ui";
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
  decision: "Accept" | "Reject" | "Pending" | "Removed";
  requiredReviews?: number;
  isChairAuthor?: boolean;
  criteria?: ConferenceCriterionDTO[];
  /** Assigned reviewers who have not submitted their review yet. */
  pendingReviewers?: { reviewerId: number; name: string; affiliation?: string | null; email?: string | null }[];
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

const DecisionBadge = ({ decision }: { decision: PaperDecideItem["decision"] }) => {
  if (decision === "Accept") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
        <CheckCircle2 className="w-3 h-3" />
        Accepted
      </span>
    );
  }
  if (decision === "Reject") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30">
        <XCircle className="w-3 h-3" />
        Rejected
      </span>
    );
  }
  if (decision === "Removed") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-zinc-500/15 text-zinc-300 border border-zinc-500/30">
        <XCircle className="w-3 h-3" />
        Removed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
      <Clock className="w-3 h-3" />
      Pending
    </span>
  );
};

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
    if (USE_MOCK || !conferenceTarget) return;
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
          setToastMsg(`Failed to load conference papers: ${err.message}`);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [conferenceTarget, setPapers]);

  const [activeReviewDetail, setActiveReviewDetail] = useState<{
    paperTitle: string;
    scaleMax: number;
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

  // Tie-breaker assignment modal state
  const [tieBreakerModalPaper, setTieBreakerModalPaper] = useState<PaperDecideItem | null>(null);
  const [selectedTieBreakerReviewer, setSelectedTieBreakerReviewer] = useState(
    "Dr. Elif Kaya (METU)",
  );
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
  const [tieBreakerError, setTieBreakerError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3800);
  };

  const selectedPaper = papers.find((p) => p.id === selectedPaperId) || papers[0];

  const getPaperStats = (p?: PaperDecideItem) => {
    if (!p) {
      return {
        minScore: 0,
        maxScore: 0,
        disagreement: 0,
        scaleMax: 10,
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
      : 10;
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

    if (stats.isChairAuthor) {
      showToast("Blocked: Chair cannot make decisions on papers where they are an author.");
      return;
    }

    if (!stats.isCompleted) {
      showToast(
        `Blocked: All assigned reviews must be completed before deciding (${target.reviews.length}/${stats.required} done).`,
      );
      return;
    }

    try {
      const updated = await chairApi.updatePaperDecision(paperId, { status: "Accepted" });
      setPapers((prev) =>
        prev.map((p) => (p.id === paperId ? updated || { ...p, decision: "Accept" } : p)),
      );
      showToast(`Paper #${paperId} accepted for conference publication. Ready for Session Schedule.`);
    } catch (err) {
      showToast(`Blocked by database policy: ${(err as Error).message}`);
    }
  };

  const handleRejectPaper = async (paperId: number) => {
    const target = papers.find((p) => p.id === paperId);
    if (!target) return;
    const stats = getPaperStats(target);

    if (stats.isChairAuthor) {
      showToast("Blocked: Chair cannot make decisions on papers where they are an author.");
      return;
    }

    if (!stats.isCompleted) {
      showToast(
        `Blocked: All assigned reviews must be completed before deciding (${target.reviews.length}/${stats.required} done).`,
      );
      return;
    }

    try {
      const updated = await chairApi.updatePaperDecision(paperId, { status: "Rejected" });
      setPapers((prev) =>
        prev.map((p) => (p.id === paperId ? updated || { ...p, decision: "Reject" } : p)),
      );
      showToast(`Paper #${paperId} rejected. Review feedback queued for author notification.`);
    } catch (err) {
      showToast(`Blocked by database policy: ${(err as Error).message}`);
    }
  };

  const handleResetDecision = async (paperId: number) => {
    try {
      const updated = await chairApi.updatePaperDecision(paperId, { status: "Under Review" });
      setPapers((prev) =>
        prev.map((p) => (p.id === paperId ? updated || { ...p, decision: "Pending" } : p)),
      );
      showToast(`Decision reset to Pending for Paper #${paperId}.`);
    } catch (err) {
      showToast(`Failed to reset decision: ${(err as Error).message}`);
    }
  };

  const handleConfirmTieBreaker = async () => {
    if (!tieBreakerModalPaper) return;
    const paperId = tieBreakerModalPaper.id;

    if (!USE_MOCK) {
      setTieBreakerError(null);
      if (selectedTieBreakerId == null) {
        setTieBreakerError("Select an eligible reviewer to assign as tie-breaker.");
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
          `Assigned ${chosenName} as tie-breaker for Paper #${paperId}. Decision unlocks once all assigned reviews are submitted.`,
        );
        setTieBreakerError(null);
        setTieBreakerModalPaper(null);
      } catch (err) {
        setTieBreakerError(`Could not assign tie-breaker reviewer: ${(err as Error).message}`);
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
      }),
    );
    showToast(
      `Assigned ${revName} as tie-breaker for Paper #${paperId}. Composite score updated.`,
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

  const decisionBlocked = selectedStats.isChairAuthor || !selectedStats.isCompleted;
  const blockReason = selectedStats.isChairAuthor
    ? "Chair is an author on this paper"
    : !selectedStats.isCompleted
      ? "All assigned reviews must be completed first"
      : undefined;

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="px-4 py-3 rounded-xl border border-primary/40 bg-primary/10 text-xs text-primary flex items-center justify-between shadow-lg">
          <span>{toastMsg}</span>
          <button
            onClick={() => setToastMsg(null)}
            className="cursor-pointer ml-4 text-primary hover:opacity-80"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tie-Breaker Assignment Modal */}
      {tieBreakerModalPaper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-[580px] rounded-2xl border border-outline bg-panel p-6 text-copy shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-primary font-semibold">
                  Assign Tie-Breaker Reviewer
                </div>
                <div className="text-base font-semibold text-heading mt-1">
                  #{tieBreakerModalPaper.id} · {tieBreakerModalPaper.title}
                </div>
              </div>
              <button
                onClick={() => {
                  setTieBreakerError(null);
                  setTieBreakerModalPaper(null);
                }}
                className="text-muted hover:text-heading cursor-pointer p-1 rounded-lg hover:bg-raised transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {tieBreakerError && (
              <div className="px-3.5 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="flex-1">{tieBreakerError}</span>
                <button
                  type="button"
                  onClick={() => setTieBreakerError(null)}
                  className="text-rose-300 hover:text-rose-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {(() => {
              const modalStats = getPaperStats(tieBreakerModalPaper);
              return (
                <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-rose-300 mb-0.5">
                      High Reviewer Disagreement (Δ = {modalStats.disagreement.toFixed(1)})
                    </div>
                    Scores range from{" "}
                    <strong>
                      {modalStats.minScore}/{modalStats.scaleMax}
                    </strong>{" "}
                    to{" "}
                    <strong>
                      {modalStats.maxScore}/{modalStats.scaleMax}
                    </strong>
                    . Assign an additional conflict-free PC member to break the tie.
                  </div>
                </div>
              );
            })()}

            <div className="space-y-2">
              <label className="block text-xs font-medium text-heading">
                Select Conflict-Free Reviewer
              </label>
              {!USE_MOCK ? (
                loadingCandidates ? (
                  <div className="rounded-xl border border-line bg-subtle px-3.5 py-3 text-xs text-muted">
                    Loading conflict-free Program Committee candidates...
                  </div>
                ) : candidateError ? (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-200">
                    Failed to load candidates: {candidateError}
                  </div>
                ) : tieBreakerCandidates.length === 0 ? (
                  <div className="rounded-xl border border-line bg-subtle px-3.5 py-3 text-xs text-muted">
                    No Program Committee members found for this conference. Add reviewers on the
                    Paper Assignment page first.
                  </div>
                ) : (
                  <select
                    value={selectedTieBreakerId ?? ""}
                    onChange={(e) =>
                      setSelectedTieBreakerId(e.target.value ? Number(e.target.value) : null)
                    }
                    className="w-full rounded-xl border border-outline bg-raised text-heading px-3.5 py-2.5 text-xs outline-none focus:border-primary cursor-pointer"
                  >
                    {!tieBreakerCandidates.some(
                      (c) =>
                        !c.assigned && c.conflictType === null && c.assignedCount < c.workloadCap,
                    ) && (
                      <option value="">-- No eligible conflict-free reviewer available --</option>
                    )}
                    {tieBreakerCandidates.map((c) => {
                      const fullName =
                        `${c.title ? `${c.title} ` : ""}${c.firstName} ${c.lastName}`.trim();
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
                  className="w-full rounded-xl border border-outline bg-raised text-heading px-3.5 py-2.5 text-xs outline-none focus:border-primary cursor-pointer"
                >
                  <option value="Dr. Elif Kaya (METU)">
                    Dr. Elif Kaya (METU) · Bidding: Willing · Workload: 3/5
                  </option>
                  <option value="Prof. David DeWitt (MIT)">
                    Prof. David DeWitt (MIT) · Bidding: Willing · Workload: 2/5
                  </option>
                  <option value="Dr. Elena Rostova (Stanford University)">
                    Dr. Elena Rostova (Stanford University) · Bidding: Eager · Workload: 2/5
                  </option>
                  <option value="Dr. Kemal Lindholm (KTH)">
                    Dr. Kemal Lindholm (KTH) · Bidding: Willing · Workload: 1/5
                  </option>
                </select>
              )}
              <p className="text-[11px] text-muted">
                Reviewer must have no conflict of interest and be under the conference workload cap.
              </p>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-end gap-2.5">
              <Btn
                onClick={() => {
                  setTieBreakerError(null);
                  setTieBreakerModalPaper(null);
                }}
              >
                Cancel
              </Btn>
              <Btn
                solid
                onClick={handleConfirmTieBreaker}
                disabled={
                  assigningTieBreaker ||
                  (!USE_MOCK && (loadingCandidates || selectedTieBreakerId === null))
                }
              >
                {assigningTieBreaker ? "Assigning..." : "Confirm Assignment"}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Review Report Modal */}
      {activeReviewDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-[640px] rounded-2xl border border-outline bg-panel p-6 text-copy shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-primary font-semibold">
                  Committee Review Report
                </div>
                <div className="text-base font-semibold text-heading mt-1">
                  {activeReviewDetail.paperTitle}
                </div>
                <div className="text-xs text-muted mt-0.5">
                  {activeReviewDetail.reviewer} · {activeReviewDetail.inst}
                </div>
              </div>
              <button
                onClick={() => setActiveReviewDetail(null)}
                className="text-muted hover:text-heading cursor-pointer p-1 rounded-lg hover:bg-raised transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-subtle border border-line">
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-muted">Score</span>
                <span className="text-2xl font-semibold text-primary">
                  {activeReviewDetail.score}
                  <span className="text-xs font-normal text-muted">
                    /{activeReviewDetail.scaleMax}
                  </span>
                </span>
                {activeReviewDetail.confidence && (
                  <span className="text-xs text-muted">
                    · Confidence{" "}
                    <strong className="text-heading">{activeReviewDetail.confidence}</strong>
                  </span>
                )}
              </div>
              <Tag dark={activeReviewDetail.score >= activeReviewDetail.scaleMax * 0.75}>
                {activeReviewDetail.recommendation}
              </Tag>
            </div>

            {activeReviewDetail.criterionScores && activeReviewDetail.criterionScores.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                {activeReviewDetail.criterionScores.map((cs) => (
                  <div
                    key={cs.criterionId}
                    className="py-2.5 px-2 rounded-xl bg-subtle border border-line"
                  >
                    <div
                      className="text-[10px] text-muted uppercase tracking-wider truncate"
                      title={cs.name}
                    >
                      {cs.name}
                    </div>
                    <div className="text-sm font-semibold text-heading mt-0.5">
                      {cs.score}/{cs.maxScore}
                    </div>
                    <div className="text-[10px] text-muted">
                      range {cs.minScore}–{cs.maxScore}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2.5 text-center">
                {(
                  [
                    ["Novelty", activeReviewDetail.rubric.novelty],
                    ["Rigor", activeReviewDetail.rubric.rigor],
                    ["Evaluation", activeReviewDetail.rubric.evaluation],
                    ["Clarity", activeReviewDetail.rubric.clarity],
                  ] as const
                ).map(([label, val]) => (
                  <div
                    key={label}
                    className="py-2.5 px-2 rounded-xl bg-subtle border border-line"
                  >
                    <div className="text-[10px] text-muted uppercase tracking-wider">{label}</div>
                    <div className="text-sm font-semibold text-heading mt-0.5">
                      {val}/{activeReviewDetail.scaleMax}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3 text-xs leading-relaxed max-h-[240px] overflow-y-auto pr-1">
              <div>
                <div className="font-semibold text-heading mb-1">Summary</div>
                <p className="bg-subtle p-3 rounded-xl border border-line text-copy">
                  {activeReviewDetail.summary}
                </p>
              </div>
              <div>
                <div className="font-semibold text-heading mb-1">Strengths</div>
                <p className="bg-subtle p-3 rounded-xl border border-line text-emerald-300/90">
                  {activeReviewDetail.strengths}
                </p>
              </div>
              <div>
                <div className="font-semibold text-heading mb-1">Weaknesses</div>
                <p className="bg-subtle p-3 rounded-xl border border-line text-rose-300/90">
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

            <div className="pt-3 border-t border-line flex justify-end">
              <Btn solid onClick={() => setActiveReviewDetail(null)}>
                Close
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* Compact Summary Bar + Publish Action */}
      <div className="rounded-2xl border border-line bg-panel px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 flex-1">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted">Total Papers</div>
            <div className="text-2xl font-semibold text-heading mt-0.5">{papers.length}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted">Pending</div>
            <div className="text-2xl font-semibold text-amber-300 mt-0.5">{pendingCount}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted">Accepted</div>
            <div className="text-2xl font-semibold text-emerald-300 mt-0.5">{acceptedCount}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted">Rejected</div>
            <div className="text-2xl font-semibold text-rose-300 mt-0.5">{rejectedCount}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 lg:border-l lg:border-line lg:pl-5 shrink-0">
          <Btn
            solid
            onClick={() =>
              showToast("Decisions saved and queued for formal author dispatch.")
            }
            className="inline-flex items-center gap-2 text-xs py-2.5"
          >
            <Send className="w-3.5 h-3.5" />
            Publish All Decisions
          </Btn>
        </div>
      </div>

      {/* Main Master-Detail Workspace */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Compact Paper Queue */}
        <section className="lg:col-span-4 rounded-2xl border border-line bg-panel overflow-hidden">
          <div className="p-3.5 border-b border-line space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-heading">
                Submissions
              </h3>
              <span className="text-xs text-muted">{filteredPapers.length} shown</span>
            </div>

            {/* Segmented Filter Tabs */}
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-subtle border border-line text-[11px]">
              {(
                [
                  { key: "All", label: "All", count: papers.length },
                  { key: "Pending", label: "Pending", count: pendingCount },
                  { key: "Accept", label: "Acc.", count: acceptedCount },
                  { key: "Reject", label: "Rej.", count: rejectedCount },
                ] as const
              ).map(({ key, label, count }) => {
                const active = filterStatus === key;
                return (
                  <button
                    key={key}
                    onClick={() => setFilterStatus(key)}
                    className={`py-1.5 px-1 rounded-lg font-medium transition cursor-pointer text-center ${
                      active
                        ? "bg-primary text-canvas font-semibold"
                        : "text-muted hover:text-heading"
                    }`}
                  >
                    {label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-line max-h-[680px] overflow-y-auto">
            {filteredPapers.map((p) => {
              const isSelected = p.id === selectedPaper?.id;
              const stats = getPaperStats(p);
              return (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setSelectedPaperId(p.id)}
                  className={`w-full text-left px-4 py-3.5 transition cursor-pointer block border-l-2 ${
                    isSelected
                      ? "bg-raised border-l-primary"
                      : "border-l-transparent hover:bg-subtle/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono text-muted">#{p.id}</span>
                        <span className="font-medium text-sm text-heading truncate">
                          {p.title}
                        </span>
                      </div>
                      <div className="text-xs text-muted mt-0.5 truncate">
                        {p.track} · {p.authors}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-semibold text-primary">{p.avgScore}</span>
                      <span className="text-[10px] text-muted">/{stats.scaleMax}</span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {stats.isChairAuthor ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          COI · Managed by Admin
                        </span>
                      ) : (
                        <>
                          <span className="text-[11px] text-muted">
                            {p.reviews.length}/{stats.required} reviews
                          </span>
                          {stats.isHighDisagreement ? (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                              Δ {stats.disagreement.toFixed(1)}
                            </span>
                          ) : stats.disagreement > 0 ? (
                            <span className="text-[11px] text-muted">
                              · Δ {stats.disagreement.toFixed(1)}
                            </span>
                          ) : null}
                        </>
                      )}
                    </div>
                    <DecisionBadge decision={p.decision} />
                  </div>
                </button>
              );
            })}
            {filteredPapers.length === 0 && (
              <div className="py-10 text-center text-xs text-muted">
                No papers match this filter.
              </div>
            )}
          </div>
        </section>

        {/* Right: Unified Selected Paper Detail */}
        <section className="lg:col-span-8 rounded-2xl border border-line bg-panel overflow-hidden">
          {!selectedPaper ? (
            <div className="py-16 text-center text-xs text-muted">
              No papers found for this conference yet.
            </div>
          ) : (
            <div className="divide-y divide-line">
              {/* 1. Paper Header + Immediate Decision Controls */}
              <div className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono text-muted">Paper #{selectedPaper.id}</span>
                      <Tag>{selectedPaper.track}</Tag>
                      <DecisionBadge decision={selectedPaper.decision} />
                    </div>
                    <h2 className="text-lg font-semibold text-heading leading-snug">
                      {selectedPaper.title}
                    </h2>
                    <div className="text-xs text-muted">
                      Authors: <span className="text-copy">{selectedPaper.authors}</span>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0 bg-subtle border border-line rounded-xl px-4 py-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-muted">
                      Avg Score
                    </div>
                    <div className="text-2xl font-semibold text-primary leading-tight mt-0.5">
                      {selectedPaper.avgScore}
                      <span className="text-xs font-normal text-muted">
                        /{selectedStats.scaleMax}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  {selectedPaper.decision === "Pending" ? (
                    <>
                      <span className="text-xs text-muted">
                        {decisionBlocked
                          ? blockReason
                          : `Ready for decision based on ${selectedPaper.reviews.length} completed reviews.`}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleRejectPaper(selectedPaper.id)}
                          disabled={decisionBlocked}
                          title={blockReason || "Reject paper"}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-xl border font-medium transition ${
                            decisionBlocked
                              ? "border-line text-muted opacity-40 cursor-not-allowed"
                              : "border-rose-500/40 text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                          }`}
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                        <button
                          onClick={() => handleAcceptPaper(selectedPaper.id)}
                          disabled={decisionBlocked}
                          title={blockReason || "Accept paper into conference"}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-xl font-semibold transition ${
                            decisionBlocked
                              ? "bg-raised text-muted opacity-40 cursor-not-allowed"
                              : "bg-primary text-canvas hover:opacity-90 cursor-pointer"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept Paper
                        </button>
                      </div>
                    </>
                  ) : selectedPaper.decision === "Accept" ? (
                    <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                      <div className="text-xs text-emerald-200">
                        <span className="font-semibold text-emerald-300">
                          Accepted into {selectedPaper.track}.
                        </span>{" "}
                        Ready for time-slot allocation in Session Schedule.
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {onNavigateToSchedule && (
                          <button
                            onClick={onNavigateToSchedule}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-canvas text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                          >
                            Session Schedule
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {!selectedStats.isChairAuthor && (
                          <>
                            <button
                              onClick={() => handleRejectPaper(selectedPaper.id)}
                              className="px-2.5 py-1.5 rounded-lg text-xs text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => handleResetDecision(selectedPaper.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-muted hover:text-heading hover:bg-raised transition cursor-pointer"
                              title="Reset to Pending"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Reset
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ) : selectedPaper.decision === "Removed" ? (
                    <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-zinc-500/10 border border-zinc-500/30">
                      <div className="text-xs text-zinc-200">
                        <span className="font-semibold text-zinc-100">Removed from Program.</span>{" "}
                        This accepted paper missed the camera-ready deadline and cannot be reinstated or scheduled.
                      </div>
                    </div>
                  ) : (
                    <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/25">
                      <div className="text-xs text-rose-200">
                        <span className="font-semibold text-rose-300">Paper Rejected.</span>{" "}
                        Reviewer feedback will be sent upon publishing decisions.
                      </div>
                      {!selectedStats.isChairAuthor && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleAcceptPaper(selectedPaper.id)}
                            className="px-3 py-1.5 rounded-lg border border-outline text-heading hover:bg-raised text-xs font-medium transition cursor-pointer"
                          >
                            Reconsider & Accept
                          </button>
                          <button
                            onClick={() => handleResetDecision(selectedPaper.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-muted hover:text-heading hover:bg-raised transition cursor-pointer"
                            title="Reset to Pending"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Reset
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Compact Policy Strip + Contextual Alerts */}
              <div className="px-5 py-4 bg-subtle/40 space-y-3">
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    {selectedStats.isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <div>
                      <div className="text-[11px] text-muted">Reviews</div>
                      <div
                        className={`font-medium ${
                          selectedStats.isChairAuthor
                            ? "text-amber-300"
                            : selectedStats.isCompleted ? "text-emerald-300" : "text-amber-300"
                        }`}
                      >
                        {selectedStats.isChairAuthor
                          ? "Hidden from you"
                          : `${selectedPaper.reviews.length}/${selectedStats.required} ${selectedStats.isCompleted ? "Completed" : "Incomplete"}`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 ${
                        selectedStats.isHighDisagreement ? "text-rose-400" : "text-muted"
                      }`}
                    />
                    <div>
                      <div className="text-[11px] text-muted">Score Spread</div>
                      <div
                        className={`font-medium ${
                          selectedStats.isHighDisagreement ? "text-rose-300" : "text-heading"
                        }`}
                      >
                        {selectedStats.isChairAuthor
                          ? "Hidden from you"
                          : `Δ = ${selectedStats.disagreement.toFixed(1)} (${selectedStats.minScore}–${selectedStats.maxScore})`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {selectedStats.isChairAuthor ? (
                      <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    <div>
                      <div className="text-[11px] text-muted">Chair COI</div>
                      <div
                        className={`font-medium ${
                          selectedStats.isChairAuthor ? "text-amber-300" : "text-emerald-300"
                        }`}
                      >
                        {selectedStats.isChairAuthor ? "Author Lock" : "Independent"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Alert: High Disagreement */}
                {selectedStats.isHighDisagreement && (
                  <div className="px-3.5 py-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="text-rose-200">
                      <strong className="text-rose-300">High disagreement (Δ = {selectedStats.disagreement.toFixed(1)}):</strong>{" "}
                      Scores span {selectedStats.minScore}/{selectedStats.scaleMax} to{" "}
                      {selectedStats.maxScore}/{selectedStats.scaleMax}.{" "}
                      {selectedPaper.decision === "Pending"
                        ? "Assign an extra reviewer to break the tie."
                        : "Decision already recorded."}
                    </div>
                    {selectedPaper.decision === "Pending" && (
                      <button
                        onClick={() => setTieBreakerModalPaper(selectedPaper)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-canvas hover:opacity-90 font-semibold transition cursor-pointer text-xs whitespace-nowrap shrink-0"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Assign Tie-Breaker
                      </button>
                    )}
                  </div>
                )}

                {/* Alert: Chair COI */}
                {selectedStats.isChairAuthor && (
                  <div className="px-3.5 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200">
                    <strong className="text-amber-300">Authorship COI Lock:</strong> You are listed
                    as an author ({selectedPaper.authors}).{" "}
                    <strong className="text-amber-300">You cannot see who is reviewing this paper</strong>{" "}
                    or its reviews and scores. An administrator assigns its reviewers and makes the
                    decision.
                  </div>
                )}

                {/* Alert: Incomplete Reviews */}
                {!selectedStats.isCompleted && !selectedStats.isChairAuthor && (
                  <div className="px-3.5 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200">
                    <strong className="text-amber-300">Waiting on reviews:</strong>{" "}
                    {selectedPaper.reviews.length} of {selectedStats.required} assigned reviews
                    completed. All assigned reviews are required before deciding.
                    {(selectedPaper.pendingReviewers?.length ?? 0) > 0 && (
                      <>
                        {" "}Still waiting on{" "}
                        <strong className="text-amber-300">
                          {selectedPaper.pendingReviewers!.map((r) => r.name).join(", ")}
                        </strong>
                        .
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* 3. Committee Evaluations */}
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-heading">
                    Committee Reviews{selectedStats.isChairAuthor ? "" : ` (${selectedPaper.reviews.length})`}
                  </h3>
                  <span className="text-[11px] text-muted">
                    Scale 1–{selectedStats.scaleMax}
                  </span>
                </div>

                {selectedStats.isChairAuthor ? (
                  <div className="py-8 px-4 text-center text-xs text-amber-200 border border-amber-500/30 bg-amber-500/10 rounded-xl">
                    <Lock className="w-4 h-4 text-amber-400 mx-auto mb-2" />
                    You cannot see who is reviewing this paper. You are one of its authors, so its
                    reviewers, reviews and scores stay hidden from you.
                  </div>
                ) : selectedPaper.reviews.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted">
                    No reviews submitted yet for this paper.
                  </div>
                ) : (
                  <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-subtle/40">
                    {selectedPaper.reviews.map((rev, idx) => (
                      <div
                        key={idx}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-raised/40 transition"
                      >
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-heading">
                              {rev.reviewer}
                            </span>
                            <span className="text-xs text-muted">{rev.inst}</span>
                            <Tag dark={rev.score >= selectedStats.scaleMax * 0.75}>
                              {rev.recommendation}
                            </Tag>
                            {rev.confidence && (
                              <span className="text-[11px] text-muted">
                                · Confidence {rev.confidence}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-copy/80 line-clamp-2">"{rev.summary}"</p>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted pt-0.5">
                            {rev.criterionScores && rev.criterionScores.length > 0 ? (
                              rev.criterionScores.map((cs) => (
                                <span key={cs.criterionId}>
                                  {cs.name}{" "}
                                  <strong className="text-heading">
                                    {cs.score}/{cs.maxScore}
                                  </strong>
                                </span>
                              ))
                            ) : (
                              <>
                                <span>
                                  Novelty{" "}
                                  <strong className="text-heading">{rev.rubric.novelty}</strong>
                                </span>
                                <span>
                                  Rigor <strong className="text-heading">{rev.rubric.rigor}</strong>
                                </span>
                                <span>
                                  Evaluation{" "}
                                  <strong className="text-heading">{rev.rubric.evaluation}</strong>
                                </span>
                                <span>
                                  Clarity{" "}
                                  <strong className="text-heading">{rev.rubric.clarity}</strong>
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <div className="text-xl font-semibold text-primary">
                            {rev.score}
                            <span className="text-xs font-normal text-muted">
                              /{selectedStats.scaleMax}
                            </span>
                          </div>
                          <button
                            onClick={() =>
                              setActiveReviewDetail({
                                paperTitle: selectedPaper.title,
                                scaleMax: selectedStats.scaleMax,
                                ...rev,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline text-xs text-heading hover:bg-raised transition cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5 text-muted" />
                            Full Review
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Assigned reviewers who have not submitted yet */}
                {!selectedStats.isChairAuthor && (selectedPaper.pendingReviewers?.length ?? 0) > 0 && (
                  <div className="space-y-2 pt-1">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                      Awaiting Review ({selectedPaper.pendingReviewers!.length})
                    </h4>
                    <div className="divide-y divide-line border border-amber-500/25 rounded-xl overflow-hidden bg-amber-500/5">
                      {selectedPaper.pendingReviewers!.map((r) => (
                        <div
                          key={r.reviewerId}
                          className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-heading">{r.name}</div>
                            <div className="text-xs text-muted truncate">
                              {[r.affiliation, r.email].filter(Boolean).join(" · ") || "Program Committee"}
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-300 shrink-0">
                            <Clock className="w-3.5 h-3.5" />
                            Review not submitted
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
