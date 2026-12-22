import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Btn, Tag, Card } from "@/components/ui";
import { CriterionScorePicker } from "@/components/CriterionScorePicker";
import { reviewerApi, USE_MOCK } from "@/api";
import { useConference } from "@/context/ConferenceContext";
import type {
  AssignedPaperReviewDTO,
  ConferenceCriterionDTO,
  CriterionScoreDTO,
} from "@/types/models";

const DEFAULT_MOCK_CRITERIA: ConferenceCriterionDTO[] = [
  { criterionId: -1, name: "Originality & Novelty", minScore: 1, maxScore: 10 },
  { criterionId: -2, name: "Technical Quality & Rigor", minScore: 1, maxScore: 10 },
  { criterionId: -3, name: "Empirical Evaluation", minScore: 1, maxScore: 10 },
  { criterionId: -4, name: "Clarity & Style", minScore: 1, maxScore: 10 },
];

function defaultScoreForCriterion(c: ConferenceCriterionDTO): number {
  return Math.min(c.maxScore, Math.max(c.minScore, Math.round((c.minScore + c.maxScore) / 2)));
}

function buildInitialCriterionMap(paper?: AssignedReviewPaper): Record<number, number> {
  const criteria = paper?.criteria && paper.criteria.length > 0 ? paper.criteria : DEFAULT_MOCK_CRITERIA;
  const savedById = new Map<number, number>();
  for (const cs of paper?.criterionScores || []) {
    savedById.set(cs.criterionId, cs.score);
  }
  const result: Record<number, number> = {};
  criteria.forEach((c, idx) => {
    if (savedById.has(c.criterionId)) {
      result[c.criterionId] = savedById.get(c.criterionId)!;
    } else if (c.criterionId < 0 && paper?.rubric) {
      const legacy = [
        paper.rubric.novelty,
        paper.rubric.rigor,
        paper.rubric.empirical,
        paper.rubric.clarity,
      ][idx];
      result[c.criterionId] = Math.min(c.maxScore, Math.max(c.minScore, legacy ?? defaultScoreForCriterion(c)));
    } else {
      result[c.criterionId] = defaultScoreForCriterion(c);
    }
  });
  return result;
}

function packComments(summary: string, strengths: string, weaknesses: string): string {
  const sections: string[] = [];
  if (summary.trim()) sections.push(`Summary:\n${summary.trim()}`);
  if (strengths.trim()) sections.push(`Strengths:\n${strengths.trim()}`);
  if (weaknesses.trim()) sections.push(`Weaknesses:\n${weaknesses.trim()}`);
  return sections.join("\n\n");
}

function unpackComments(comments?: string | null): {
  summary: string;
  strengths: string;
  weaknesses: string;
} {
  if (!comments) return { summary: "", strengths: "", weaknesses: "" };
  const sumMatch = comments.match(/Summary:\n([\s\S]*?)(?=\n\n(?:Strengths|Weaknesses):|$)/);
  const strMatch = comments.match(/Strengths:\n([\s\S]*?)(?=\n\nWeaknesses:|$)/);
  const wkMatch = comments.match(/Weaknesses:\n([\s\S]*)$/);
  if (!sumMatch && !strMatch && !wkMatch) {
    return { summary: comments, strengths: "", weaknesses: "" };
  }
  return {
    summary: sumMatch ? sumMatch[1].trim() : "",
    strengths: strMatch ? strMatch[1].trim() : "",
    weaknesses: wkMatch ? wkMatch[1].trim() : "",
  };
}

function mapConfidenceForDb(label: string): string {
  if (label.startsWith("5")) return "5 — Expert";
  if (label.startsWith("4")) return "4 — High";
  if (label.startsWith("3")) return "3 — Medium";
  if (label.startsWith("2")) return "2 — Low";
  if (label.startsWith("1")) return "1 — None";
  return label.slice(0, 30);
}

function mapConfidenceFromDb(value?: string | null): string {
  if (!value) return "4 — High (Very familiar with literature and baselines)";
  if (value.startsWith("5")) return "5 — Expert (I work in this exact sub-field)";
  if (value.startsWith("4")) return "4 — High (Very familiar with literature and baselines)";
  if (value.startsWith("3")) return "3 — Medium (Knowledgeable in this general area)";
  if (value.startsWith("2")) return "2 — Low (Basic understanding only)";
  if (value.startsWith("1")) return "1 — None (Outside my core area)";
  return "4 — High (Very familiar with literature and baselines)";
}

function dtoToAssignedPaper(dto: AssignedPaperReviewDTO): AssignedReviewPaper {
  const parsed = unpackComments(dto.comments);
  const draftAvgScore =
    dto.score == null && dto.criterionScores && dto.criterionScores.length > 0
      ? Number(
          (
            dto.criterionScores.reduce((acc, c) => acc + c.score, 0) /
            dto.criterionScores.length
          ).toFixed(2),
        )
      : null;
  return {
    id: dto.paperId,
    reviewId: dto.reviewId ?? null,
    title: dto.title,
    track: dto.trackName,
    authors: dto.authors || "Anonymous Authors",
    institutions: dto.institutions || "—",
    abstract: dto.abstractText || "No abstract provided.",
    status: dto.reviewStatus,
    score: dto.score != null ? Number(dto.score) : draftAvgScore,
    recommendation: dto.recommendation || "",
    confidence: mapConfidenceFromDb(dto.confidence),
    summary: parsed.summary,
    strengths: parsed.strengths,
    weaknesses: parsed.weaknesses,
    chairComments: dto.confidentialComments || "",
    pdfFileName: dto.hasAttachment ? `review_paper_${dto.paperId}.pdf` : undefined,
    pdfFileSize: dto.hasAttachment ? "Stored in DB" : undefined,
    reviewDeadline: dto.reviewDeadline ?? null,
    latestVersion: dto.latestVersion ?? 0,
    submissionDeadline: dto.submissionDeadline ?? null,
    manuscriptAvailable: dto.manuscriptAvailable ?? USE_MOCK,
    criteria: dto.criteria && dto.criteria.length > 0 ? dto.criteria : DEFAULT_MOCK_CRITERIA,
    criterionScores: dto.criterionScores || [],
    rubric: {
      novelty: dto.originalityScore ?? 4,
      rigor: dto.technicalQualityScore ?? 4,
      empirical: dto.evaluationScore ?? 4,
      clarity: dto.clarityScore ?? 4,
    },
  };
}

type AssignedReviewPaper = {
  id: number;
  reviewId?: number | null;
  title: string;
  track: string;
  authors: string;
  institutions: string;
  abstract: string;
  status: "Draft Saved" | "Pending Review" | "Completed";
  score: number | null;
  recommendation: string;
  confidence?: string;
  summary: string;
  strengths: string;
  weaknesses: string;
  chairComments: string;
  pdfFileName?: string;
  pdfFileSize?: string;
  reviewDeadline?: string | null;
  latestVersion?: number;
  submissionDeadline?: string | null;
  manuscriptAvailable?: boolean;
  criteria?: ConferenceCriterionDTO[];
  criterionScores?: CriterionScoreDTO[];
  rubric: {
    novelty: number;
    rigor: number;
    empirical: number;
    clarity: number;
  };
};

const initialReviewPapersCatalog: Record<string, AssignedReviewPaper[]> = {
  "SIGMOD 2026": [
    {
      id: 1,
      title: "Adaptive Indexing for Streaming Data",
      track: "Storage Systems",
      authors: "E. Ceran, A. Gül",
      institutions: "Bilkent University",
      abstract:
        "A self-tuning adaptive index structure tailored for high-velocity streaming data, dynamically balancing write throughput and point query latency through continuous micro-merges.",
      status: "Draft Saved",
      score: 8,
      recommendation: "Accept",
      summary:
        "Strong contribution on incremental adaptive indexing with rigorous streaming throughput benchmarks on real-world financial streams.",
      strengths:
        "Addresses write amplification in streaming memory; benchmarks demonstrate 2.4x throughput over B+ tree baselines.",
      weaknesses:
        "Memory footprint under burst write spikes could be analyzed in greater detail. Section 4 lacks hardware memory bus measurements.",
      chairComments:
        "Solid work. Author appears to be from Bilkent; confirmed no conflict of interest with my current lab.",
      pdfFileName: "adaptive_indexing_annotated_review.pdf",
      pdfFileSize: "1.8 MB",
      rubric: { novelty: 8, rigor: 8, empirical: 9, clarity: 8 },
    },
    {
      id: 2,
      title: "Learned Cardinality Estimation at Scale",
      track: "Query Processing",
      authors: "D. Sönmez, B. Oral",
      institutions: "Bilkent University",
      abstract:
        "Lightweight neural networks for query optimization that estimate join sizes with sub-millisecond inference and robustness under heavy transactional updates.",
      status: "Pending Review",
      score: 7,
      recommendation: "Weak Accept",
      summary:
        "Applies deep neural networks to join cardinality estimation inside relational database optimizers.",
      strengths: "Sub-millisecond inference time; lightweight model architecture.",
      weaknesses: "Requires frequent retraining when data distribution shifts significantly.",
      chairComments: "",
      pdfFileName: undefined,
      pdfFileSize: undefined,
      rubric: { novelty: 8, rigor: 7, empirical: 7, clarity: 7 },
    },
    {
      id: 3,
      title: "Transactional Memory in Column Stores",
      track: "Storage Systems",
      authors: "K. Lindholm, J. Doe",
      institutions: "ETH Zurich",
      abstract:
        "Hardware transactional memory concurrency control guaranteeing strict serializability with zero locking overhead on modern multi-core processors.",
      status: "Pending Review",
      score: null,
      recommendation: "",
      summary: "",
      strengths: "",
      weaknesses: "",
      chairComments: "",
      pdfFileName: undefined,
      pdfFileSize: undefined,
      rubric: { novelty: 8, rigor: 7, empirical: 8, clarity: 8 },
    },
    {
      id: 4,
      title: "Graph Pattern Mining on Distributed Stores",
      track: "Data Mining",
      authors: "S. Öz, M. Tan",
      institutions: "METU",
      abstract:
        "Parallel subgraph isomorphism search algorithm with adaptive edge partitioning for billion-edge distributed graph databases.",
      status: "Completed",
      score: 9,
      recommendation: "Strong Accept",
      summary:
        "Comprehensive theoretical bounds and distributed graph benchmark results on 100M-node graphs.",
      strengths: "Novel edge-partitioning heuristics; extensive ablation studies against GraphX.",
      weaknesses: "Minor typographical errors on page 5 in Theorem 3.",
      chairComments: "Highly recommended for presentation.",
      pdfFileName: "graph_mining_full_evaluation.pdf",
      pdfFileSize: "2.4 MB",
      rubric: { novelty: 9, rigor: 9, empirical: 9, clarity: 9 },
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
      status: "Pending Review",
      score: 8,
      recommendation: "Accept",
      summary:
        "Proposes transformer-based time series prediction for proactive serverless warehouse autoscaling.",
      strengths: "High prediction accuracy on production traces.",
      weaknesses: "Training resource overhead during continuous online fine-tuning.",
      chairComments: "",
      pdfFileName: undefined,
      pdfFileSize: undefined,
      rubric: { novelty: 8, rigor: 8, empirical: 8, clarity: 8 },
    },
  ],
  "ICDE 2026": [
    {
      id: 21,
      title: "Spatial-Temporal Trajectory Indexing in Cloud Storage",
      track: "Spatial & Temporal Databases",
      authors: "H. Tanaka, Y. Sato",
      institutions: "University of Tokyo",
      abstract:
        "Hierarchical Hilbert curve spatial hashing optimizing range and k-NN queries over petabyte-scale geospatial telemetry.",
      status: "Pending Review",
      score: null,
      recommendation: "",
      summary: "",
      strengths: "",
      weaknesses: "",
      chairComments: "",
      pdfFileName: undefined,
      pdfFileSize: undefined,
      rubric: { novelty: 7, rigor: 7, empirical: 7, clarity: 7 },
    },
  ],
};

export const Review = ({ conference = "SIGMOD 2026" }: { conference?: string }) => {
  const { activeReviewerId } = useConference();
  const [searchParams] = useSearchParams();
  const requestedPaperId = Number(searchParams.get("paperId")) || null;
  const conferenceTarget: number | string = activeReviewerId ?? conference;
  const [papersList, setPapersList] = useState<AssignedReviewPaper[]>(
    USE_MOCK
      ? initialReviewPapersCatalog[conference] || initialReviewPapersCatalog["SIGMOD 2026"]
      : [],
  );
  const [selectedPaperId, setSelectedPaperId] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [loadingList, setLoadingList] = useState<boolean>(!USE_MOCK);
  const [pdfBase64, setPdfBase64] = useState<string | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Form Fields for Current Selected Review
  const activePaper =
    papersList.find((p) => p.id === selectedPaperId) ||
    papersList[0] ||
    ({} as AssignedReviewPaper);

  const activeCriteria =
    activePaper.criteria && activePaper.criteria.length > 0
      ? activePaper.criteria
      : DEFAULT_MOCK_CRITERIA;

  const [criterionValues, setCriterionValues] = useState<Record<number, number>>(() =>
    buildInitialCriterionMap(activePaper),
  );

  const avgMinScale =
    activeCriteria.reduce((acc, c) => acc + c.minScore, 0) / activeCriteria.length;
  const avgMaxScale =
    activeCriteria.reduce((acc, c) => acc + c.maxScore, 0) / activeCriteria.length;
  const score = Number(
    (
      activeCriteria.reduce(
        (acc, c) => acc + (criterionValues[c.criterionId] ?? defaultScoreForCriterion(c)),
        0,
      ) / activeCriteria.length
    ).toFixed(2),
  );

  const suggestRecommendation = (avg: number, minScale: number, maxScale: number): string => {
    const ratio = maxScale > minScale ? (avg - minScale) / (maxScale - minScale) : 0.5;
    if (ratio >= 0.85) return "Strong Accept";
    if (ratio >= 0.68) return "Accept";
    if (ratio >= 0.54) return "Weak Accept";
    if (ratio >= 0.42) return "Borderline";
    if (ratio >= 0.25) return "Weak Reject";
    return "Reject";
  };

  const handleCriterionChange = (criterionId: number, nextScore: number) => {
    const updatedMap = { ...criterionValues, [criterionId]: nextScore };
    setCriterionValues(updatedMap);
    const nextAvg =
      activeCriteria.reduce(
        (acc, c) => acc + (updatedMap[c.criterionId] ?? defaultScoreForCriterion(c)),
        0,
      ) / activeCriteria.length;
    setRecommendation(suggestRecommendation(nextAvg, avgMinScale, avgMaxScale));
  };
  const [confidenceLevel, setConfidenceLevel] = useState<string>(
    activePaper.confidence || "4 — High (Very familiar with literature and baselines)",
  );
  const [recommendation, setRecommendation] = useState<string>(
    activePaper.recommendation || "Accept",
  );
  const [summary, setSummary] = useState<string>(activePaper.summary || "");
  const [strengths, setStrengths] = useState<string>(activePaper.strengths || "");
  const [weaknesses, setWeaknesses] = useState<string>(activePaper.weaknesses || "");
  const [chairComments, setChairComments] = useState<string>(activePaper.chairComments || "");
  const [pdfFileName, setPdfFileName] = useState<string | undefined>(activePaper.pdfFileName);
  const [pdfFileSize, setPdfFileSize] = useState<string | undefined>(activePaper.pdfFileSize);
  const [attachmentRemoved, setAttachmentRemoved] = useState<boolean>(false);

  const [showAbstract, setShowAbstract] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showNotification = (msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMsg(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 5000);
  };

  const applyPaperToForm = (paper: AssignedReviewPaper) => {
    setSelectedPaperId(paper.id);
    const nextCriteria =
      paper.criteria && paper.criteria.length > 0 ? paper.criteria : DEFAULT_MOCK_CRITERIA;
    const nextMap = buildInitialCriterionMap(paper);
    setCriterionValues(nextMap);
    const nextMin = nextCriteria.reduce((acc, c) => acc + c.minScore, 0) / nextCriteria.length;
    const nextMax = nextCriteria.reduce((acc, c) => acc + c.maxScore, 0) / nextCriteria.length;
    const nextAvg =
      nextCriteria.reduce((acc, c) => acc + (nextMap[c.criterionId] ?? c.minScore), 0) /
      nextCriteria.length;
    setConfidenceLevel(
      paper.confidence || "4 — High (Very familiar with literature and baselines)",
    );
    setRecommendation(paper.recommendation || suggestRecommendation(nextAvg, nextMin, nextMax));
    setSummary(paper.summary || "");
    setStrengths(paper.strengths || "");
    setWeaknesses(paper.weaknesses || "");
    setChairComments(paper.chairComments || "");
    setPdfFileName(paper.pdfFileName);
    setPdfFileSize(paper.pdfFileSize);
    setPdfBase64(undefined);
    setAttachmentRemoved(false);
    setShowAbstract(false);
  };

  useEffect(() => {
    if (USE_MOCK) {
      const mockList =
        initialReviewPapersCatalog[conference] || initialReviewPapersCatalog["SIGMOD 2026"];
      setPapersList(mockList);
      if (mockList[0]) applyPaperToForm(mockList[0]);
      setLoadingList(false);
      return;
    }

    if (!conferenceTarget) {
      setPapersList([]);
      setLoadingList(false);
      return;
    }

    let cancelled = false;
    setLoadingList(true);
    reviewerApi
      .listAssignedPapers(conferenceTarget)
      .then((rows) => {
        if (cancelled) return;
        const mapped = rows.map(dtoToAssignedPaper);
        setPapersList(mapped);
        const initial =
          (requestedPaperId ? mapped.find((p) => p.id === requestedPaperId) : undefined) || mapped[0];
        if (initial) applyPaperToForm(initial);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          showNotification(`Error loading assignments: ${err.message}`);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });

    return () => {
      cancelled = true;
    };
  }, [conference, conferenceTarget, requestedPaperId]);

  // Switch active paper
  const handleSelectPaper = (paper: AssignedReviewPaper) => {
    applyPaperToForm(paper);
  };

  const handleFilePick = (file?: File) => {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      showNotification("Only PDF files (.pdf) can be attached to a review.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showNotification("Review PDF attachment exceeds the 20 MB limit.");
      return;
    }
    setPdfFileName(file.name);
    setPdfFileSize(`${(file.size / (1024 * 1024)).toFixed(2)} MB`);
    setAttachmentRemoved(false);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPdfBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
    showNotification(`Attached review PDF: ${file.name}`);
  };

  const recommendationDescriptions: Record<string, string> = {
    "Strong Accept": "Definite accept — strong novelty, technical depth, and evaluation",
    Accept: "Solid technical contribution with sound methodology",
    "Weak Accept": "Leaning accept — minor clarifications or polish needed",
    Borderline: "Mixed strengths and weaknesses — needs committee discussion",
    "Weak Reject": "Leaning reject — missing baselines or evaluation gaps",
    Reject: "Significant technical flaws or insufficient contribution",
    "Strong Reject": "Fundamental flaws, out of scope, or clearly below bar",
  };

  const buildCriterionPayload = () =>
    activeCriteria
      .filter((c) => c.criterionId > 0)
      .map((c) => ({
        criterionId: c.criterionId,
        score: criterionValues[c.criterionId] ?? defaultScoreForCriterion(c),
      }));

  const buildCriterionScoresSnapshot = (): CriterionScoreDTO[] =>
    activeCriteria.map((c) => ({
      ...c,
      score: criterionValues[c.criterionId] ?? defaultScoreForCriterion(c),
    }));

  // Save as Draft
  const handleSaveDraft = async () => {
    if (!activePaper.id) return;
    setSubmitting(true);
    try {
      const criterionPayload = buildCriterionPayload();
      await reviewerApi.saveReviewDraft({
        paperId: activePaper.id,
        criterionScores: criterionPayload.length > 0 ? criterionPayload : undefined,
        score,
        confidence: mapConfidenceForDb(confidenceLevel),
        recommendation,
        comments: packComments(summary, strengths, weaknesses),
        confidentialComments: chairComments,
        attachmentBase64: attachmentRemoved ? undefined : pdfBase64,
        clearAttachment: attachmentRemoved || undefined,
      });
      setAttachmentRemoved(false);

      const snapshot = buildCriterionScoresSnapshot();
      const updated = papersList.map((p) => {
        if (p.id === activePaper.id) {
          return {
            ...p,
            status: "Draft Saved" as const,
            score,
            recommendation,
            confidence: confidenceLevel,
            summary,
            strengths,
            weaknesses,
            chairComments,
            pdfFileName,
            pdfFileSize,
            criterionScores: snapshot,
          };
        }
        return p;
      });
      setPapersList(updated);
      showNotification(`✓ Review draft saved for "#P-${activePaper.id}: ${activePaper.title}".`);
    } catch (err) {
      showNotification(`✕ Failed to save draft: ${(err as Error).message}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Review Action
  const handleSubmitReview = async () => {
    if (!activePaper.id) return;
    if (!summary.trim() && !strengths.trim() && !weaknesses.trim()) {
      showNotification("Please provide written feedback comments before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const criterionPayload = buildCriterionPayload();
      const submitted = await reviewerApi.submitFinalReview({
        paperId: activePaper.id,
        criterionScores: criterionPayload.length > 0 ? criterionPayload : undefined,
        score,
        confidence: mapConfidenceForDb(confidenceLevel),
        recommendation,
        comments: packComments(summary, strengths, weaknesses),
        confidentialComments: chairComments,
        attachmentBase64: attachmentRemoved ? undefined : pdfBase64,
        clearAttachment: attachmentRemoved || undefined,
      });
      setAttachmentRemoved(false);

      const snapshot = buildCriterionScoresSnapshot();
      const updated = papersList.map((p) => {
        if (p.id === activePaper.id) {
          return {
            ...p,
            reviewId: submitted?.reviewId ?? p.reviewId ?? null,
            status: "Completed" as const,
            score,
            recommendation,
            confidence: confidenceLevel,
            summary,
            strengths,
            weaknesses,
            chairComments,
            criterionScores: snapshot,
            pdfFileName:
              pdfFileName ||
              (USE_MOCK
                ? `${activePaper.title
                    .toLowerCase()
                    .replace(/[^a-z0-9]/g, "_")
                    .slice(0, 18)}_review.pdf`
                : undefined),
            pdfFileSize: pdfFileSize || (USE_MOCK ? "1.6 MB" : undefined),
          };
        }
        return p;
      });
      setPapersList(updated);

      showNotification(
        `✓ Review successfully submitted for "#P-${activePaper.id}: ${activePaper.title}"! (Composite Score: ${score.toFixed(2)}/${Number(avgMaxScale.toFixed(2))}, ${recommendation}).`,
      );
    } catch (err) {
      showNotification(`✕ Review submission rejected: ${(err as Error).message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const completedCount = papersList.filter((p) => p.status === "Completed").length;
  const draftCount = papersList.filter((p) => p.status === "Draft Saved").length;
  const pendingCount = papersList.filter((p) => p.status === "Pending Review").length;

  const reviewDeadlineStr = activePaper.reviewDeadline || papersList[0]?.reviewDeadline || null;
  const normalizedReviewDeadline =
    reviewDeadlineStr && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(reviewDeadlineStr)
      ? `${reviewDeadlineStr}Z`
      : reviewDeadlineStr;
  const reviewDeadlineDate = normalizedReviewDeadline ? new Date(normalizedReviewDeadline) : null;
  const isReviewDeadlinePassed =
    reviewDeadlineDate != null && !Number.isNaN(reviewDeadlineDate.getTime())
      ? reviewDeadlineDate.getTime() < Date.now()
      : false;
  const formattedReviewDeadline =
    reviewDeadlineDate != null && !Number.isNaN(reviewDeadlineDate.getTime())
      ? `${reviewDeadlineDate.toLocaleString("en-GB", {
          timeZone: "UTC",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })} UTC`
      : null;

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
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

      {/* Reviewer Workload Context Banner */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-[#86868b] mb-1">
              Venue: {conference}
            </div>
            <div className="text-sm font-medium text-[#f2e7d5]">
              Evaluation rubrics, qualitative comments & recommendations
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {formattedReviewDeadline && (
              <span
                className={`inline-block text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${
                  isReviewDeadlinePassed
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                    : "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                }`}
              >
                {isReviewDeadlinePassed
                  ? `⏰ Review Deadline Passed (${formattedReviewDeadline})`
                  : `🕒 Review Deadline: ${formattedReviewDeadline}`}
              </span>
            )}
            <Tag dark>
              {completedCount} of {papersList.length} Completed
            </Tag>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-white/5">
          <span className="text-emerald-400 font-mono">● {completedCount} Completed</span>
          <span className="text-[#fcd386] font-mono">● {draftCount} Drafts Saved</span>
          <span className="text-[#86868b] font-mono">● {pendingCount} Pending</span>
        </div>
      </div>

      {/* Two Column Layout: Left Assignments list, Right Submit Review form */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Column: Assigned Papers */}
        <div className="lg:col-span-4 space-y-4">
          <Card
            title={`Assigned Papers (${papersList.length})`}
            action={<Tag dark>{conference}</Tag>}
          >
            <p className="text-xs text-[#86868b] mb-3">
              Select an assigned paper to evaluate its score, write qualitative feedback comments,
              and attach an annotated PDF review report.
            </p>

            <div className="space-y-2">
              {papersList.map((p) => {
                const isSelected = p.id === activePaper.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => handleSelectPaper(p)}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${isSelected
                        ? "bg-white/[0.08] border-[#fcd386] ring-1 ring-[#fcd386]/40 shadow-sm"
                        : "bg-white/[0.02] border-white/10 hover:border-white/20 hover:bg-white/[0.04]"
                      }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <Tag>{p.track}</Tag>
                        <Tag dark={p.status === "Completed"}>{p.status}</Tag>
                      </div>
                      <h5 className="text-xs font-medium text-[#f2e7d5] line-clamp-2 mb-1">
                        {p.title}
                      </h5>
                      <div className="text-[11px] text-[#86868b]">{p.authors}</div>
                    </div>

                    <div className="pt-2.5 mt-2 border-t border-white/5 flex items-center justify-between text-[11px]">
                      <span className="text-[#86868b]">
                        Score:{" "}
                        <strong className="text-[#fcd386]">
                          {p.score != null
                            ? `${Number(p.score).toFixed(2)}/${
                                p.criteria && p.criteria.length > 0
                                  ? Number(
                                      (
                                        p.criteria.reduce((acc, c) => acc + c.maxScore, 0) /
                                        p.criteria.length
                                      ).toFixed(2),
                                    )
                                  : 10
                              }`
                            : "Not scored"}
                        </strong>
                      </span>
                      <span className="text-[#fcd386] font-medium">
                        {isSelected ? "Active Review" : "Open →"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right Column: Submit Review Form (Score, Comments, and PDF) */}
        <div className="lg:col-span-8 space-y-6">
          {!activePaper?.id ? (
            <Card title="Review Form">
              <div className="py-12 text-center text-xs text-[#86868b]">
                {loadingList
                  ? "Loading your assigned papers..."
                  : "No papers are assigned to you for this conference yet."}
              </div>
            </Card>
          ) : (
          <Card
            title={`Review Form · #P-${activePaper.id}`}
            action={
              <div className="flex items-center gap-2">
                <Tag dark>{activePaper.status}</Tag>
                <Tag>{activePaper.track}</Tag>
              </div>
            }
          >
            {/* Paper Header & Metadata */}
            <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02] space-y-2 mb-6">
              <h3 className="text-base font-medium text-[#f2e7d5]">{activePaper.title}</h3>
              <div className="text-xs text-[#86868b] flex flex-wrap items-center gap-3">
                <span>
                  Authors: <strong className="text-[#f2e7d5]/90">{activePaper.authors}</strong>
                </span>
                <span>·</span>
                <span>Affiliation: {activePaper.institutions}</span>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setShowAbstract(!showAbstract)}
                  className="text-[#fcd386] underline hover:opacity-80 cursor-pointer"
                >
                  {showAbstract ? "Hide Abstract" : "Read Manuscript Abstract"}
                </button>
              </div>

              {/* Manuscript: only the latest version, and only after the submission deadline */}
              {!USE_MOCK && (activePaper.manuscriptAvailable ? (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      reviewerApi
                        .downloadManuscript(activePaper.id, activePaper.latestVersion ?? 1)
                        .catch(() => showNotification("Could not download the manuscript."));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs hover:opacity-90 cursor-pointer"
                  >
                    Download Manuscript (v{activePaper.latestVersion}) ↓
                  </button>
                  <span className="text-[11px] text-[#86868b]">
                    Final version submitted by the authors before the submission deadline.
                  </span>
                </div>
              ) : activePaper.status !== "Completed" ? (
                <div className="mt-1 px-3 py-2 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200">
                  🔒 The manuscript opens after the submission deadline
                  {activePaper.submissionDeadline
                    ? ` (${activePaper.submissionDeadline.replace("T", " ").slice(0, 16)})`
                    : ""}
                  . Until then the authors can still upload new versions, so you will review their latest one.
                  You can save a draft, but the final review can be submitted only after that date.
                </div>
              ) : null)}

              {showAbstract && (
                <div className="p-3 mt-2 rounded-lg bg-black/40 border border-white/5 text-xs text-[#86868b] leading-relaxed">
                  <strong className="text-[#f2e7d5] block mb-1">Abstract:</strong>
                  {activePaper.abstract}
                </div>
              )}
            </div>

            {isReviewDeadlinePassed && activePaper.status !== "Completed" ? (
              <div className="p-6 rounded-2xl border border-rose-500/30 bg-rose-500/[0.06] text-center space-y-3">
                <div className="text-2xl">🔒</div>
                <div className="text-sm font-semibold text-rose-200">
                  Review Submission Closed
                </div>
                <p className="text-xs text-[#d0d0d5] max-w-md mx-auto leading-relaxed">
                  The review deadline{" "}
                  {formattedReviewDeadline && (
                    <strong className="text-rose-200">({formattedReviewDeadline})</strong>
                  )}{" "}
                  for <strong className="text-[#f2e7d5]">{conference}</strong> has passed. New
                  reviews and draft edits are no longer accepted. Please contact the Program Chair
                  if an extension is required.
                </p>
                {activePaper.status === "Draft Saved" && (
                  <div className="inline-block text-[11px] px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[#86868b]">
                    An unsubmitted draft was saved before the deadline.
                  </div>
                )}
              </div>
            ) : (
            <div className="space-y-6">
              {isReviewDeadlinePassed && activePaper.status === "Completed" && (
                <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200 flex items-center gap-2">
                  <span>🔒</span>
                  <span>
                    Review window closed ({formattedReviewDeadline}) — displaying a read-only view
                    of your submitted evaluation.
                  </span>
                </div>
              )}

              <div className={isReviewDeadlinePassed || activePaper.status === "Completed" ? "space-y-6 pointer-events-none opacity-85" : "space-y-6"}>
              {/* 1. DYNAMIC CONFERENCE CRITERIA SCORING (CS 353 PDF: 1.1.e & 1.2.a) */}
              <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02] space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <span className="text-[11px] uppercase tracking-widest text-[#fcd386] font-semibold">
                    1. Conference Review Criteria Evaluation ({activeCriteria.length}{" "}
                    {activeCriteria.length === 1 ? "Criterion" : "Criteria"}) *
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  {activeCriteria.map((criterion) => (
                    <CriterionScorePicker
                      key={criterion.criterionId}
                      criterion={criterion}
                      value={
                        criterionValues[criterion.criterionId] ??
                        defaultScoreForCriterion(criterion)
                      }
                      onChange={(nextVal) => handleCriterionChange(criterion.criterionId, nextVal)}
                    />
                  ))}
                </div>
              </div>

              {/* 2. OVERALL SCORE & CONFIDENCE LEVEL (CS 353 PDF: 1.e) */}
              <div className="grid sm:grid-cols-2 gap-4">
                {/* Confidence Level */}
                <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02] space-y-2 text-xs">
                  <span className="text-[11px] uppercase tracking-widest text-[#86868b] font-medium block">
                    Reviewer Confidence Level *
                  </span>
                  <select
                    value={confidenceLevel}
                    onChange={(e) => setConfidenceLevel(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#fcd386] cursor-pointer"
                  >
                    <option value="5 — Expert (I work in this exact sub-field)">5 — Expert (I work in this exact sub-field)</option>
                    <option value="4 — High (Very familiar with literature and baselines)">4 — High (Very familiar with literature and baselines)</option>
                    <option value="3 — Medium (Knowledgeable in this general area)">3 — Medium (Knowledgeable in this general area)</option>
                    <option value="2 — Low (Basic understanding only)">2 — Low (Basic understanding only)</option>
                    <option value="1 — None (Outside my core area)">1 — None (Outside my core area)</option>
                  </select>
                  <p className="text-[11px] text-[#86868b]">
                    Confidence weights are evaluated during chair program decisions.
                  </p>
                </div>

                {/* Overall Score (auto-computed from conference criteria) & Recommendation */}
                <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-widest text-[#86868b] font-medium">
                      Overall Score &amp; Recommendation *
                    </span>
                    <span className="text-sm font-bold text-[#fcd386] font-mono">
                      {score.toFixed(2)} / {Number(avgMaxScale.toFixed(2))}
                    </span>
                  </div>
                  <select
                    value={recommendation}
                    onChange={(e) => setRecommendation(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#fcd386] cursor-pointer"
                  >
                    <option value="Strong Accept">Strong Accept</option>
                    <option value="Accept">Accept</option>
                    <option value="Weak Accept">Weak Accept</option>
                    <option value="Borderline">Borderline</option>
                    <option value="Weak Reject">Weak Reject</option>
                    <option value="Reject">Reject</option>
                    <option value="Strong Reject">Strong Reject</option>
                  </select>
                  <p className="text-[11px] text-[#86868b]">
                    Auto-averaged across all {activeCriteria.length} conference criteria:{" "}
                    <strong className="text-[#f2e7d5]">
                      {recommendationDescriptions[recommendation] || recommendation}
                    </strong>
                  </p>
                </div>
              </div>

              {/* 3. COMMENTS SUBMISSION (Authors vs Chair) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <span className="text-[11px] uppercase tracking-widest text-[#86868b] font-medium">
                    3. Qualitative Written Comments *
                  </span>
                  <span className="text-[11px] text-emerald-400">Visible to Authors After Decision</span>
                </div>

                {/* Summary */}
                <div>
                  <span className="block text-xs font-medium text-[#f2e7d5] mb-1">
                    Summary of Paper & Technical Contribution (Public to Authors)
                  </span>
                  <textarea
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Summarize the core research claim, theoretical methodology, and empirical setup..."
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#f2e7d5] leading-relaxed"
                  />
                </div>

                {/* Strengths */}
                <div>
                  <span className="block text-xs font-medium text-[#f2e7d5] mb-1">
                    Strengths & Novelty (Public to Authors)
                  </span>
                  <textarea
                    rows={3}
                    value={strengths}
                    onChange={(e) => setStrengths(e.target.value)}
                    placeholder="Detail the technical strengths, rigorous proofs, and benchmark improvements..."
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#f2e7d5] leading-relaxed"
                  />
                </div>

                {/* Weaknesses & Questions */}
                <div>
                  <span className="block text-xs font-medium text-[#f2e7d5] mb-1">
                    Weaknesses & Rebuttal Questions (Public to Authors)
                  </span>
                  <textarea
                    rows={3}
                    value={weaknesses}
                    onChange={(e) => setWeaknesses(e.target.value)}
                    placeholder="Point out missing baselines, theoretical gaps, or questions the authors should answer in rebuttal..."
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#f2e7d5] leading-relaxed"
                  />
                </div>

                {/* Confidential to Chair */}
                <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/[0.03] space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-rose-300">
                    <span>🔒</span>
                    <span>Confidential Comments to the PC Chair (Strictly Hidden from Authors)</span>
                  </div>
                  <input
                    type="text"
                    value={chairComments}
                    onChange={(e) => setChairComments(e.target.value)}
                    placeholder="Private notes for program committee chairs (ethical doubts, borderline decisions)..."
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                  />
                </div>
              </div>

              {/* 4. PDF SUBMISSION & ATTACHMENT */}
              <div className="space-y-2">
                <span className="block text-[11px] uppercase tracking-widest text-[#86868b] font-medium">
                  4. Attach Review PDF / Annotated Manuscript (Optional)
                </span>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    handleFilePick(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />

                {pdfFileName ? (
                  <div className="p-4 rounded-xl border border-white/10 bg-white/[0.03] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#fcd386]/10 border border-[#fcd386]/30 flex items-center justify-center text-sm font-mono text-[#fcd386]">
                        PDF
                      </div>
                      <div>
                        <div className="text-xs font-medium text-[#f2e7d5]">{pdfFileName}</div>
                        <div className="text-[11px] text-[#86868b]">
                          {pdfFileSize || "1.8 MB"} · Attached Review Document
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pointer-events-auto">
                      {!USE_MOCK && activePaper.status === "Completed" && activePaper.reviewId ? (
                        <Btn
                          onClick={() => {
                            reviewerApi
                              .downloadReviewAttachment(activePaper.reviewId!)
                              .catch(() => showNotification("Could not download the review attachment."));
                          }}
                        >
                          Download PDF ↓
                        </Btn>
                      ) : activePaper.status !== "Completed" ? (
                        <>
                          <Btn
                            onClick={() => {
                              if (!USE_MOCK && fileInputRef.current) {
                                fileInputRef.current.click();
                                return;
                              }
                              setPdfFileName(`annotated_review_${Date.now().toString().slice(-4)}.pdf`);
                              setPdfFileSize("2.1 MB");
                              showNotification(
                                "Simulated: Replaced review PDF with new annotation file.",
                              );
                            }}
                          >
                            Replace PDF
                          </Btn>
                          <button
                            type="button"
                            onClick={() => {
                              setPdfFileName(undefined);
                              setPdfFileSize(undefined);
                              setPdfBase64(undefined);
                              setAttachmentRemoved(true);
                            }}
                            className="text-xs text-rose-400 hover:underline px-2 cursor-pointer"
                          >
                            Remove
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => {
                      if (!USE_MOCK && fileInputRef.current) {
                        fileInputRef.current.click();
                        return;
                      }
                      setPdfFileName(
                        `${(activePaper.title || "paper")
                          .toLowerCase()
                          .replace(/[^a-z0-9]/g, "_")
                          .slice(0, 18)}_annotated.pdf`,
                      );
                      setPdfFileSize("1.7 MB");
                      showNotification("Attached review PDF document.");
                    }}
                    className="rounded-xl border border-dashed border-[#4d4d4d] p-6 text-center text-xs text-[#86868b] hover:border-[#fcd386] transition cursor-pointer"
                  >
                    <div className="text-xl mb-1">📑</div>
                    <div className="text-[#f2e7d5] font-medium">
                      Drop annotated manuscript PDF or review report here, or{" "}
                      <span className="text-[#fcd386] underline">browse files</span>
                    </div>
                    <div className="text-[10px] text-[#86868b] mt-1">
                      PDF only · Max 20MB · Reviewer annotations & formal reports
                    </div>
                  </div>
                )}
              </div>
              </div>

              {/* ACTION BUTTONS (SUBMIT REVIEW & SAVE DRAFT) */}
              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-[11px] text-[#86868b]">
                  Overall score is automatically averaged from all conference review criteria.
                </div>
                <div className="flex items-center gap-2.5">
                  <Btn onClick={handleSaveDraft} disabled={submitting || loadingList || isReviewDeadlinePassed || activePaper.status === "Completed"}>
                    {submitting ? "Saving..." : "Save Draft"}
                  </Btn>
                  <Btn
                    solid
                    onClick={handleSubmitReview}
                    disabled={submitting || loadingList || isReviewDeadlinePassed || activePaper.status === "Completed" || (!USE_MOCK && !activePaper.manuscriptAvailable)}
                  >
                    {activePaper.status === "Completed" ? "Submitted ✓" : submitting ? "Submitting..." : "Submit Review →"}
                  </Btn>
                </div>
              </div>
            </div>
            )}
          </Card>
          )}
        </div>
      </div>
    </div>
  );
};
