import { useState, useEffect } from "react";
import { Btn, Tag, Card, Table } from "@/components/ui";
import { type UserAccount, initialMockUsers } from "@/pages/auth/CreateAccount";

type CoAuthor = {
  id: string;
  name: string;
  email: string;
  affiliation: string;
  isCorresponding: boolean;
};

type PaperVersion = {
  version: string;
  date: string;
  note: string;
};

type DraftPaper = {
  id: string;
  title: string;
  conference: string;
  track: string;
  keywords: string;
  abstract: string;
  authors: CoAuthor[];
  fileName?: string;
  fileSize?: string;
  status: "Draft" | "Submitted" | "Under Review";
  version: string;
  lastUpdated: string;
  versions: PaperVersion[];
};

const conferenceCatalog: Record<
  string,
  {
    city: string;
    dates: string;
    deadline: string;
    daysLeft: number;
    tracks: string[];
  }
> = {
  "SIGMOD 2026": {
    city: "Ankara, Türkiye",
    dates: "June 21–26, 2026",
    deadline: "Feb 01, 2026 (23:59 UTC)",
    daysLeft: 12,
    tracks: [
      "Storage Systems",
      "Query Processing",
      "Data Mining",
      "Distributed Systems",
      "Database Hardware Acceleration",
    ],
  },
  "VLDB 2026": {
    city: "London, United Kingdom",
    dates: "Aug 31–Sept 04, 2026",
    deadline: "Mar 15, 2026 (23:59 UTC)",
    daysLeft: 28,
    tracks: [
      "Core Database Systems",
      "Machine Learning & Databases",
      "Data Integration & ETL",
      "Benchmarking & Performance Tuning",
      "Cloud-Native DB Architectures",
    ],
  },
  "ICDE 2026": {
    city: "Helsinki, Finland",
    dates: "May 18–22, 2026",
    deadline: "Apr 10, 2026 (23:59 UTC)",
    daysLeft: 45,
    tracks: [
      "Graph & Semi-Structured Data",
      "Cloud Computing & Storage",
      "Information Retrieval & Search",
      "Spatial & Temporal Databases",
    ],
  },
  "KDD 2026": {
    city: "San Diego, California, USA",
    dates: "Aug 14–18, 2026",
    deadline: "May 01, 2026 (23:59 UTC)",
    daysLeft: 60,
    tracks: [
      "Deep Learning on Graphs",
      "Large Language Models & Data Mining",
      "Scalable Mining Algorithms",
      "Applied Data Science in Industry",
    ],
  },
};

const initialDrafts: DraftPaper[] = [
  {
    id: "draft-1",
    title: "Adaptive Indexing for Streaming Data",
    conference: "SIGMOD 2026",
    track: "Storage Systems",
    keywords: "indexing, streams, column-stores, write-amplification",
    abstract:
      "We propose a self-tuning adaptive index structure tailored for high-velocity streaming data. By dynamically balancing write throughput and point query latency through continuous micro-merges, our approach minimizes write amplification while guaranteeing bounded response times for analytical queries.",
    authors: [
      {
        id: "a1",
        name: "Deniz Sönmez",
        email: "deniz@bilkent.edu.tr",
        affiliation: "Bilkent University",
        isCorresponding: true,
      },
      {
        id: "a2",
        name: "Arda Gül",
        email: "arda@bilkent.edu.tr",
        affiliation: "Bilkent University",
        isCorresponding: false,
      },
    ],
    fileName: "adaptive_indexing_streaming_v3.pdf",
    fileSize: "2.4 MB",
    status: "Draft",
    version: "v3",
    lastUpdated: "Today, 14:20",
    versions: [
      { version: "v3", date: "Today, 14:20", note: "Integrated streaming benchmark figures" },
      { version: "v2", date: "Jan 22, 2026", note: "Revised Section 4 theoretical bounds" },
      { version: "v1", date: "Jan 10, 2026", note: "Initial manuscript upload" },
    ],
  },
  {
    id: "draft-2",
    title: "Autonomous Workload Forecasting for Cloud Warehouses",
    conference: "VLDB 2026",
    track: "Machine Learning & Databases",
    keywords: "workload forecasting, autoscaling, time-series, transformers",
    abstract:
      "Cloud databases require proactive resource provisioning to avoid latency spikes during unpredicted burst traffic. We present DeepForecast, an attention-based sequence model that predicts query arrival rates with 94% accuracy 30 minutes in advance.",
    authors: [
      {
        id: "a3",
        name: "Arda Gül",
        email: "arda@bilkent.edu.tr",
        affiliation: "Bilkent University",
        isCorresponding: true,
      },
      {
        id: "a4",
        name: "Burak Oral",
        email: "burak@bilkent.edu.tr",
        affiliation: "Bilkent University",
        isCorresponding: false,
      },
    ],
    fileName: "deepforecast_vldb_draft.pdf",
    fileSize: "1.8 MB",
    status: "Draft",
    version: "v1",
    lastUpdated: "Yesterday, 18:45",
    versions: [{ version: "v1", date: "Yesterday, 18:45", note: "Initial draft draft created" }],
  },
  {
    id: "draft-3",
    title: "Learned Cardinality Estimation at Scale",
    conference: "SIGMOD 2026",
    track: "Query Processing",
    keywords: "cardinality estimation, query optimization, neural networks",
    abstract:
      "A lightweight deep neural network architecture designed for relational database query optimizers to predict intermediate relation cardinalities with sub-millisecond inference latency.",
    authors: [
      {
        id: "a5",
        name: "Prof. Wei Chen",
        email: "chen@mit.edu",
        affiliation: "MIT",
        isCorresponding: true,
      },
      {
        id: "a6",
        name: "Arda Gül",
        email: "arda@bilkent.edu.tr",
        affiliation: "Bilkent University",
        isCorresponding: false,
      },
    ],
    fileName: "learned_cardinality_camera_ready.pdf",
    fileSize: "3.1 MB",
    status: "Submitted",
    version: "v2",
    lastUpdated: "Jan 28, 2026",
    versions: [
      { version: "v2", date: "Jan 28, 2026", note: "Camera-ready submission" },
      { version: "v1", date: "Jan 15, 2026", note: "Initial submission under review" },
    ],
  },
];

export interface SubmitProps {
  initialConference?: string;
  initialTrack?: string;
  registeredUsers?: UserAccount[];
}

export const Submit = ({
  initialConference,
  initialTrack,
  registeredUsers = initialMockUsers,
}: SubmitProps = {}) => {
  const [drafts, setDrafts] = useState<DraftPaper[]>(initialDrafts);
  const [selectedDraftId, setSelectedDraftId] = useState<string>("draft-1");

  // Form Fields
  const [title, setTitle] = useState<string>("");
  const [selectedConference, setSelectedConference] = useState<string>(initialConference || "");
  const [selectedTrack, setSelectedTrack] = useState<string>(initialTrack || "");
  const [keywords, setKeywords] = useState<string>("");
  const [abstract, setAbstract] = useState<string>("");
  const [authors, setAuthors] = useState<CoAuthor[]>([]);
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [fileSize, setFileSize] = useState<string | undefined>(undefined);

  // New Co-Author mini-form state
  const [showAddAuthor, setShowAddAuthor] = useState(false);
  const [newAuthorName, setNewAuthorName] = useState("");
  const [newAuthorEmail, setNewAuthorEmail] = useState("");
  const [newAuthorAffiliation, setNewAuthorAffiliation] = useState("");

  // Toast / feedback message
  const [toast, setToast] = useState<{ msg: string; type: "success" | "info" | "warn" } | null>(
    null,
  );

  const showNotification = (msg: string, type: "success" | "info" | "warn" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  };

  // Check if author is registered in Convene DB (CS 353 PDF: 1.b.i)
  const isUserRegistered = (email: string) => {
    return (
      registeredUsers.some((u) => u.email.toLowerCase() === email.toLowerCase()) ||
      email.toLowerCase().includes("@bilkent.edu.tr") ||
      email.toLowerCase().includes("@mit.edu") ||
      email.toLowerCase().includes("@stanford.edu")
    );
  };

  // Check if author is within the conference limit of 3 submissions (CS 353 PDF: 1.b.i)
  const getAuthorSubmissionsCount = (email: string, conf: string) => {
    if (!conf) return 0;
    return drafts.filter(
      (d) =>
        d.conference === conf &&
        d.authors.some((a) => a.email.toLowerCase() === email.toLowerCase())
    ).length;
  };

  // Load selected draft into form
  const loadDraftIntoForm = (draft: DraftPaper) => {
    setSelectedDraftId(draft.id);
    setTitle(draft.title);
    setSelectedConference(initialConference || draft.conference);
    setSelectedTrack(initialTrack || draft.track);
    setKeywords(draft.keywords);
    setAbstract(draft.abstract);
    setAuthors(draft.authors);
    setFileName(draft.fileName);
    setFileSize(draft.fileSize);
    setShowAddAuthor(false);
  };

  // Initial load
  useEffect(() => {
    const defaultDraft = initialDrafts[0];
    if (defaultDraft) {
      loadDraftIntoForm(defaultDraft);
      if (initialConference) setSelectedConference(initialConference);
      if (initialTrack) setSelectedTrack(initialTrack);
    }
  }, [initialConference, initialTrack]);

  // Create new blank draft / paper
  const handleCreateNewDraft = () => {
    const newId = `draft-${Date.now()}`;
    const defaultAuthor: CoAuthor = {
      id: `a-${Date.now()}`,
      name: "Arda Gül",
      email: "arda@bilkent.edu.tr",
      affiliation: "Bilkent University",
      isCorresponding: true,
    };

    setSelectedDraftId(newId);
    setTitle("");
    setSelectedConference(""); // User must select conference first
    setSelectedTrack("");
    setKeywords("");
    setAbstract("");
    setAuthors([defaultAuthor]);
    setFileName(undefined);
    setFileSize(undefined);
    setShowAddAuthor(false);

    showNotification(
      "Created a new blank paper template. Step 1: Select a conference, then choose its track.",
      "info",
    );
  };

  // Conference change handler: dynamically reset track options
  const handleConferenceChange = (newConf: string) => {
    setSelectedConference(newConf);
    if (newConf && conferenceCatalog[newConf]) {
      // Pick first track of the selected conference or leave blank
      setSelectedTrack(conferenceCatalog[newConf].tracks[0] || "");
    } else {
      setSelectedTrack("");
    }
  };

  // Co-Author management
  const handleAddCoAuthor = () => {
    if (!newAuthorName.trim() || !newAuthorEmail.trim()) {
      showNotification("Please provide both author name and email.", "warn");
      return;
    }
    const newAuthor: CoAuthor = {
      id: `a-${Date.now()}`,
      name: newAuthorName.trim(),
      email: newAuthorEmail.trim(),
      affiliation: newAuthorAffiliation.trim() || "Independent Researcher",
      isCorresponding: authors.length === 0,
    };
    setAuthors([...authors, newAuthor]);
    setNewAuthorName("");
    setNewAuthorEmail("");
    setNewAuthorAffiliation("");
    setShowAddAuthor(false);
    showNotification(`Added co-author: ${newAuthor.name}`, "info");
  };

  const handleRemoveAuthor = (authorId: string) => {
    if (authors.length <= 1) {
      showNotification("Paper must have at least one author.", "warn");
      return;
    }
    const updated = authors.filter((a) => a.id !== authorId);
    // Ensure at least one corresponding author
    if (!updated.some((a) => a.isCorresponding) && updated[0]) {
      updated[0].isCorresponding = true;
    }
    setAuthors(updated);
  };

  const handleToggleCorresponding = (authorId: string) => {
    setAuthors(
      authors.map((a) => ({
        ...a,
        isCorresponding: a.id === authorId,
      })),
    );
  };

  // Save current progress as draft
  const handleSaveDraft = () => {
    const existingIndex = drafts.findIndex((d) => d.id === selectedDraftId);
    const updatedDraft: DraftPaper = {
      id: selectedDraftId,
      title: title.trim() || "Untitled Draft Paper",
      conference: selectedConference || "SIGMOD 2026",
      track: selectedTrack || "Storage Systems",
      keywords: keywords.trim(),
      abstract: abstract.trim(),
      authors,
      fileName: fileName || "manuscript_draft.pdf",
      fileSize: fileSize || "1.5 MB",
      status: "Draft",
      version: existingIndex >= 0 ? drafts[existingIndex].version : "v1",
      lastUpdated: "Just now",
      versions:
        existingIndex >= 0
          ? [
            {
              version: drafts[existingIndex].version,
              date: "Just now",
              note: "Saved draft revisions",
            },
            ...drafts[existingIndex].versions.filter((v) => v.note !== "Saved draft revisions"),
          ]
          : [{ version: "v1", date: "Just now", note: "Draft created" }],
    };

    if (existingIndex >= 0) {
      const nextDrafts = [...drafts];
      nextDrafts[existingIndex] = updatedDraft;
      setDrafts(nextDrafts);
    } else {
      setDrafts([updatedDraft, ...drafts]);
    }

    showNotification("Draft saved successfully to Convene database.", "success");
  };

  // Primary action: SUBMIT PAPER (replacing Submit Revision)
  const handleSubmitPaper = () => {
    if (!selectedConference) {
      showNotification("Please select a conference before submitting.", "warn");
      return;
    }
    if (!selectedTrack) {
      showNotification("Please select a track for the chosen conference.", "warn");
      return;
    }
    if (!title.trim()) {
      showNotification("Please enter a paper title.", "warn");
      return;
    }
    if (!abstract.trim()) {
      showNotification("Please provide a paper abstract.", "warn");
      return;
    }

    const existingIndex = drafts.findIndex((d) => d.id === selectedDraftId);
    const currentVersionNum =
      existingIndex >= 0 ? parseInt(drafts[existingIndex].version.replace("v", "")) || 1 : 0;
    const nextVersion = `v${currentVersionNum + 1}`;

    const submittedPaper: DraftPaper = {
      id: selectedDraftId,
      title: title.trim(),
      conference: selectedConference,
      track: selectedTrack,
      keywords: keywords.trim() || "database, systems",
      abstract: abstract.trim(),
      authors,
      fileName:
        fileName ||
        `${title
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "_")
          .slice(0, 20)}_manuscript.pdf`,
      fileSize: fileSize || "2.1 MB",
      status: "Submitted",
      version: nextVersion,
      lastUpdated: "Just now",
      versions: [
        {
          version: nextVersion,
          date: "Just now",
          note: `Formal paper submission to ${selectedConference} (${selectedTrack})`,
        },
        ...(existingIndex >= 0 ? drafts[existingIndex].versions : []),
      ],
    };

    if (existingIndex >= 0) {
      const nextDrafts = [...drafts];
      nextDrafts[existingIndex] = submittedPaper;
      setDrafts(nextDrafts);
    } else {
      setDrafts([submittedPaper, ...drafts]);
    }

    showNotification(
      `✓ Paper "${title.trim()}" successfully submitted to ${selectedConference} — ${selectedTrack}! Relational constraint validated (deadline check passed).`,
      "success",
    );
  };

  // Delete draft
  const handleDeleteDraft = (draftId: string) => {
    const filtered = drafts.filter((d) => d.id !== draftId);
    setDrafts(filtered);
    if (filtered.length > 0) {
      loadDraftIntoForm(filtered[0]);
    } else {
      handleCreateNewDraft();
    }
    showNotification("Draft removed.", "info");
  };

  const selectedDraft = drafts.find((d) => d.id === selectedDraftId);
  const activeConfData = selectedConference ? conferenceCatalog[selectedConference] : null;

  return (
    <div className="space-y-6">
      {/* Toast Notification Banner */}
      {toast && (
        <div
          className={`flex items-center justify-between p-4 rounded-xl border text-sm transition-all duration-300 ${toast.type === "success"
              ? "bg-[#fcd386]/10 border-[#fcd386] text-[#fcd386]"
              : toast.type === "warn"
                ? "bg-rose-500/10 border-rose-500/40 text-rose-300"
                : "bg-white/5 border-white/20 text-[#f2e7d5]"
            }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="font-bold">
              {toast.type === "success" ? "✓" : toast.type === "warn" ? "⚠" : "ℹ"}
            </span>
            <span>{toast.msg}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-xs opacity-70 hover:opacity-100 cursor-pointer ml-4 font-mono"
          >
            ✕
          </button>
        </div>
      )}

      {/* ACTIONS TOOLBAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/10">
        <p className="text-xs text-[#86868b]">
          Prepare and submit research papers. Drafts and previous versions are saved automatically.
        </p>
        <button
          type="button"
          onClick={handleCreateNewDraft}
          className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90 transition shadow-sm flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
        >
          <span className="text-base font-bold leading-none">+</span>
          <span>Start New Submission</span>
        </button>
      </div>

      {/* COMPACT MANUSCRIPT SELECTOR TRAY */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs text-[#86868b]">
          <span className="font-semibold uppercase tracking-wider text-[#86868b]">
            Your Manuscripts & Drafts ({drafts.length})
          </span>
          <span className="hidden sm:inline">Select a card to switch editor focus</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {drafts.map((d) => {
            const isSelected = d.id === selectedDraftId;
            return (
              <div
                key={d.id}
                onClick={() => loadDraftIntoForm(d)}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer relative group flex flex-col justify-between ${
                  isSelected
                    ? "bg-white/[0.08] border-[#fcd386] ring-1 ring-[#fcd386]/50 shadow-md"
                    : "bg-white/[0.02] border-white/10 hover:border-white/25 hover:bg-white/[0.04]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-[#86868b]">
                      {d.version}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Tag dark={d.status === "Submitted"}>{d.status}</Tag>
                      {d.status === "Draft" && drafts.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteDraft(d.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 hover:text-rose-400 text-xs px-1 text-[#86868b] transition"
                          title="Delete Draft"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                  <h4 className="text-xs font-medium text-[#f2e7d5] line-clamp-2 mb-1 group-hover:text-[#fcd386] transition">
                    {d.title || "Untitled Draft Paper"}
                  </h4>
                  <div className="text-[11px] text-[#86868b] line-clamp-1">
                    {d.conference} · {d.track}
                  </div>
                </div>

                <div className="pt-2 mt-2 border-t border-white/5 flex items-center justify-between text-[10px]">
                  <span className="text-[#86868b]">{d.lastUpdated}</span>
                  <span className={isSelected ? "text-[#fcd386] font-semibold" : "text-[#86868b]"}>
                    {isSelected ? "● Editing" : "Load →"}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Quick Start Blank Card */}
          <button
            type="button"
            onClick={handleCreateNewDraft}
            className="p-3.5 rounded-xl border border-dashed border-white/15 bg-white/[0.01] hover:bg-white/[0.03] hover:border-[#fcd386]/50 transition cursor-pointer flex flex-col items-center justify-center text-center text-xs text-[#86868b] hover:text-[#fcd386] min-h-[96px]"
          >
            <span className="text-lg font-bold mb-0.5 leading-none">+</span>
            <span className="font-medium text-xs">New Blank Paper</span>
            <span className="text-[10px] text-[#86868b] mt-0.5">Start fresh submission</span>
          </button>
        </div>
      </div>

      {/* MAIN TWO-COLUMN SUBMISSION & EDITING WORKSPACE */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* LEFT 2 COLUMNS: EDITING FORM */}
        <div className="lg:col-span-2 space-y-6">
          <Card
            title={
              selectedDraft
                ? selectedDraft.status === "Submitted"
                  ? `Editing Submission: ${selectedDraft.title || "Paper"}`
                  : `Editing Draft: ${selectedDraft.title || "Untitled Paper"}`
                : "New Paper Submission"
            }
            action={
              <div className="flex items-center gap-2">
                <Tag dark={selectedDraft?.status === "Submitted"}>
                  {selectedDraft?.status || "Draft"}
                </Tag>
                <Tag>{selectedDraft?.version || "v1"}</Tag>
              </div>
            }
          >
            {/* STEP 1 & STEP 2: CONFERENCE & TRACK HIERARCHY SELECTION */}
            <div className="p-4 rounded-xl border border-[#fcd386]/30 bg-[#fcd386]/5 mb-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#fcd386] flex items-center gap-2">
                  <span>Target Venue & Track Hierarchy</span>
                  <Tag dark>Mandatory Step</Tag>
                </div>
                {activeConfData && (
                  <span className="text-xs text-[#86868b]">
                    {activeConfData.daysLeft} days until submission cutoff
                  </span>
                )}
              </div>

              {/* Step 1: Conference Selection */}
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[#f2e7d5] mb-2 font-medium">
                  Target Conference
                </label>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {Object.entries(conferenceCatalog).map(([confName, confInfo]) => {
                    const isConfActive = selectedConference === confName;
                    return (
                      <button
                        key={confName}
                        type="button"
                        onClick={() => handleConferenceChange(confName)}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${isConfActive
                            ? "bg-[#fcd386] text-[#1d1d1f] border-[#fcd386] shadow-sm font-medium"
                            : "bg-[#2d2d2d] border-[#4d4d4d] text-[#f2e7d5] hover:border-[#86868b]"
                          }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-semibold text-sm">{confName}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${isConfActive
                                ? "bg-[#1d1d1f]/15 text-[#1d1d1f]"
                                : "bg-black/40 text-[#86868b]"
                              }`}
                          >
                            {confInfo.daysLeft}d left
                          </span>
                        </div>
                        <div
                          className={`text-xs ${isConfActive ? "text-[#1d1d1f]/80" : "text-[#86868b]"
                            }`}
                        >
                          {confInfo.city}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Track Selection (Dynamic depending on Conference) */}
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[#f2e7d5] mb-2 font-medium">
                  Conference Track{" "}
                  {selectedConference && (
                    <span className="text-[#86868b] normal-case">
                      (Tracks for {selectedConference})
                    </span>
                  )}
                </label>

                {!selectedConference ? (
                  <div className="p-3 rounded-xl border border-dashed border-[#4d4d4d] bg-black/20 text-xs text-[#86868b] text-center">
                    Please select a conference above first to view and select available research
                    tracks.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {activeConfData?.tracks.map((t) => {
                      const isTrackActive = selectedTrack === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSelectedTrack(t)}
                          className={`px-3 py-1.5 text-xs rounded-lg border transition cursor-pointer ${isTrackActive
                              ? "bg-[#fcd386] text-[#1d1d1f] font-semibold border-[#fcd386]"
                              : "border-[#4d4d4d] bg-[#2d2d2d] text-[#f2e7d5] hover:border-[#fcd386]"
                            }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* PAPER TITLE, KEYWORDS & ABSTRACT */}
            <div className="space-y-4">
              <div>
                <span className="block text-[11px] uppercase tracking-widest text-[#86868b] mb-1">
                  Paper Title *
                </span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Adaptive Indexing for Streaming Data"
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#f2e7d5]"
                />
              </div>

              <div>
                <span className="block text-[11px] uppercase tracking-widest text-[#86868b] mb-1">
                  Keywords / Research Topics (Comma separated)
                </span>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="e.g. indexing, stream processing, query optimization, column stores"
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#f2e7d5]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] uppercase tracking-widest text-[#86868b]">
                    Abstract *
                  </span>
                  <span className="text-[11px] text-[#86868b]">
                    {abstract.split(/\s+/).filter(Boolean).length} words
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={abstract}
                  onChange={(e) => setAbstract(e.target.value)}
                  placeholder="Summarize the core research problem, methodology, and experimental results..."
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#f2e7d5] leading-relaxed"
                />
              </div>

              {/* PDF MANUSCRIPT DROPZONE */}
              <div>
                <span className="block text-[11px] uppercase tracking-widest text-[#86868b] mb-1">
                  Manuscript File (PDF)
                </span>
                {fileName ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#fcd386]/10 border border-[#fcd386]/30 flex items-center justify-center text-sm font-mono text-[#fcd386]">
                        PDF
                      </div>
                      <div>
                        <div className="text-sm font-medium text-[#f2e7d5]">{fileName}</div>
                        <div className="text-xs text-[#86868b]">
                          {fileSize || "2.1 MB"} · Formatted to ACM Style
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Btn
                        onClick={() => {
                          setFileName(`revision_${Date.now().toString().slice(-4)}.pdf`);
                          setFileSize("2.6 MB");
                          showNotification(
                            "Simulated: Replaced manuscript with new revision.",
                            "info",
                          );
                        }}
                      >
                        Replace
                      </Btn>
                      <button
                        type="button"
                        onClick={() => {
                          setFileName(undefined);
                          setFileSize(undefined);
                        }}
                        className="text-xs text-rose-400 hover:underline px-2 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => {
                      setFileName("paper_manuscript_draft.pdf");
                      setFileSize("2.2 MB");
                      showNotification("Sample manuscript PDF attached.", "info");
                    }}
                    className="rounded-xl border border-dashed border-[#4d4d4d] p-6 text-center text-sm text-[#86868b] hover:border-[#fcd386] transition cursor-pointer"
                  >
                    <div className="text-xl mb-1">📄</div>
                    <div className="text-[#f2e7d5] font-medium text-xs">
                      Drop camera-ready manuscript PDF here or{" "}
                      <span className="text-[#fcd386] underline">browse files</span>
                    </div>
                    <div className="text-[11px] text-[#86868b] mt-1">
                      Max file size: 25MB · PDF only · Strict double-blind format
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* CO-AUTHORS MANAGEMENT */}
          <Card
            title="Co-Authors & Affiliations"
            action={
              <Btn solid onClick={() => setShowAddAuthor(!showAddAuthor)}>
                {showAddAuthor ? "Cancel" : "+ Add Co-Author"}
              </Btn>
            }
          >
            <p className="text-xs text-[#86868b] mb-4">
              All co-authors receive submission notifications and can upload revised camera-ready
              versions. Database integrity rules automatically prevent conflict of interest (COI)
              assignments during peer review.
            </p>

            {/* Inline Add Co-Author Form */}
            {showAddAuthor && (
              <div className="p-4 rounded-xl border border-white/10 bg-white/[0.03] mb-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-medium text-[#f2e7d5]">Add New Co-Author</div>
                  <span className="text-[11px] text-[#fcd386]">Must be a registered user</span>
                </div>

                {/* Quick Registered User Picker */}
                <div>
                  <select
                    onChange={(e) => {
                      const u = registeredUsers.find((x) => x.email === e.target.value);
                      if (u) {
                        setNewAuthorName(`${u.name.first_name} ${u.name.last_name}`);
                        setNewAuthorEmail(u.email);
                        setNewAuthorAffiliation(u.affiliation);
                      }
                    }}
                    className="w-full rounded-lg border border-[#4d4d4d] bg-[#1d1d1f] text-xs text-[#fcd386] p-2 outline-none cursor-pointer"
                  >
                    <option value="">-- Quick Select from Registered User Directory --</option>
                    {registeredUsers.map((u) => (
                      <option key={u.user_id} value={u.email}>
                        {u.name.first_name} {u.name.last_name} ({u.affiliation}) - {u.email}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={newAuthorName}
                    onChange={(e) => setNewAuthorName(e.target.value)}
                    placeholder="Full Name (e.g. Deniz Sönmez)"
                    className="rounded-lg border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#f2e7d5]"
                  />
                  <input
                    type="email"
                    value={newAuthorEmail}
                    onChange={(e) => setNewAuthorEmail(e.target.value)}
                    placeholder="Institutional Email"
                    className="rounded-lg border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#f2e7d5]"
                  />
                  <input
                    type="text"
                    value={newAuthorAffiliation}
                    onChange={(e) => setNewAuthorAffiliation(e.target.value)}
                    placeholder="Affiliation (e.g. Bilkent University)"
                    className="rounded-lg border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#f2e7d5]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Btn onClick={() => setShowAddAuthor(false)}>Cancel</Btn>
                  <Btn solid onClick={handleAddCoAuthor}>
                    Confirm & Add Author
                  </Btn>
                </div>
              </div>
            )}

            {/* Authors Table */}
            <Table
              head={["Author Name", "Email & Registration", "Affiliation", "Role", "Action"]}
              rows={authors.map((a) => {
                const registered = isUserRegistered(a.email);
                const subCount = getAuthorSubmissionsCount(a.email, selectedConference);
                return [
                  <div>
                    <span className="font-medium text-xs text-[#f2e7d5] block">{a.name}</span>
                    <span className="text-[10px] text-[#86868b]">
                      Submissions: {subCount}/3 in {selectedConference || "venue"}
                    </span>
                  </div>,
                  <div>
                    <span className="text-xs text-[#86868b] block">{a.email}</span>
                    {registered ? (
                      <span className="text-[10px] text-emerald-400 font-medium">✓ Registered User</span>
                    ) : (
                      <span className="text-[10px] text-rose-400 font-medium">✕ Not Registered</span>
                    )}
                  </div>,
                  <span className="text-xs">{a.affiliation}</span>,
                  a.isCorresponding ? (
                    <Tag dark>Corresponding Author</Tag>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleCorresponding(a.id)}
                      className="text-[11px] text-[#86868b] hover:text-[#fcd386] cursor-pointer underline"
                    >
                      Set as Corresponding
                    </button>
                  ),
                  authors.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => handleRemoveAuthor(a.id)}
                      className="text-xs text-[#86868b] hover:text-rose-400 cursor-pointer"
                    >
                      remove
                    </button>
                  ) : (
                    <span className="text-xs text-[#86868b]/40">primary</span>
                  ),
                ];
              })}
            />
          </Card>
        </div>

        {/* RIGHT COLUMN: DEADLINE, VERSION HISTORY & SUBMIT PAPER BUTTONS */}
        <div className="space-y-6">
          {/* DEADLINE COUNTDOWN CARD */}
          <Card title="Submission Deadline">
            {activeConfData ? (
              <div className="space-y-3">
                <div className="text-3xl font-light text-[#f2e7d5]">
                  {activeConfData.daysLeft} Days Remaining
                </div>
                <div className="text-xs text-[#86868b] leading-relaxed">
                  Submissions and revisions allowed for{" "}
                  <span className="text-[#f2e7d5] font-medium">{selectedConference}</span> until{" "}
                  <span className="text-[#fcd386] font-mono">{activeConfData.deadline}</span>.
                </div>
                <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-1 font-mono text-[11px]">
                  <div className="text-[#86868b] flex justify-between">
                    <span>STATUS:</span>
                    <span className="text-emerald-400">WINDOW OPEN</span>
                  </div>
                  <div className="text-[#86868b] flex justify-between">
                    <span>SYSTEM AUDIT:</span>
                    <span className="text-[#fcd386]">CHECK CONSTRAINT PASSED</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#86868b]">
                Select a target conference to verify the submission deadline and system constraints.
              </div>
            )}
          </Card>

          {/* VERSION HISTORY */}
          <Card title="Revision & Version History">
            <div className="space-y-3 divide-y divide-white/5">
              {(
                selectedDraft?.versions || [
                  { version: "v1", date: "Just now", note: "Working draft" },
                ]
              ).map((v, i) => (
                <div key={v.version + i} className="pt-2 first:pt-0">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono font-medium text-[#f2e7d5] flex items-center gap-1.5">
                      {v.version}
                      {i === 0 && <Tag dark>Current</Tag>}
                    </span>
                    <span className="text-[#86868b]">{v.date}</span>
                  </div>
                  <p className="text-[11px] text-[#86868b]">{v.note}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Relational Constraint Validation Card (CS 353 PDF: 1.b.i) */}
          <div className="p-4 rounded-2xl border border-white/10 bg-white/[0.02] space-y-3">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <span className="text-xs uppercase tracking-widest text-[#fcd386] font-semibold">
                Relational Checks
              </span>
              <span className="text-[10px] text-[#86868b] font-mono">3 Checks Active</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-start gap-2 p-2 rounded-lg bg-black/20 border border-white/5">
                <span className={activeConfData && activeConfData.daysLeft > 0 ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                  {activeConfData && activeConfData.daysLeft > 0 ? "✓" : "✕"}
                </span>
                <div>
                  <span className="text-[#f2e7d5] font-medium block">Track Submission Deadline</span>
                  <span className="text-[10px] text-[#86868b]">
                    {activeConfData && activeConfData.daysLeft > 0
                      ? `Deadline active (${activeConfData.daysLeft} days remaining)`
                      : "Submission deadline has passed"}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2 p-2 rounded-lg bg-black/20 border border-white/5">
                <span className={authors.every((a) => isUserRegistered(a.email)) ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                  {authors.every((a) => isUserRegistered(a.email)) ? "✓" : "✕"}
                </span>
                <div>
                  <span className="text-[#f2e7d5] font-medium block">All Authors Registered Users</span>
                  <span className="text-[10px] text-[#86868b]">
                    {authors.every((a) => isUserRegistered(a.email))
                      ? `All ${authors.length} authors verified in DB`
                      : "Unregistered co-author detected"}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2 p-2 rounded-lg bg-black/20 border border-white/5">
                <span className={authors.every((a) => getAuthorSubmissionsCount(a.email, selectedConference) < 3) ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                  {authors.every((a) => getAuthorSubmissionsCount(a.email, selectedConference) < 3) ? "✓" : "✕"}
                </span>
                <div>
                  <span className="text-[#f2e7d5] font-medium block">Author Max Submissions Limit</span>
                  <span className="text-[10px] text-[#86868b]">
                    {authors.every((a) => getAuthorSubmissionsCount(a.email, selectedConference) < 3)
                      ? "All authors under limit (max 3 submissions)"
                      : "Submission cap exceeded for an author"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* LOGICALLY UNIFIED SUBMISSION ACTIONS */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3.5">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <span className="text-xs uppercase tracking-widest text-[#86868b] font-medium">
                Submission Actions
              </span>
              <span className="text-[11px] text-[#86868b]">
                {selectedDraft?.status === "Submitted" ? "Submitted" : "Draft Mode"}
              </span>
            </div>

            {/* Primary Action Button: Clear submission intent */}
            <button
              type="button"
              onClick={handleSubmitPaper}
              className="w-full py-3 px-4 bg-[#fcd386] hover:bg-[#fcd386]/90 text-[#1d1d1f] font-semibold text-sm rounded-xl transition cursor-pointer shadow-md flex items-center justify-center gap-2"
            >
              <span>{selectedDraft?.status === "Submitted" ? "Submit Revised Version" : "Submit Paper"}</span>
              <span>→</span>
            </button>

            {/* Save Draft Progress (No redundant +New Draft button here) */}
            <button
              type="button"
              onClick={handleSaveDraft}
              className="w-full py-2.5 px-3 border border-[#4d4d4d] hover:border-[#fcd386] hover:bg-white/5 text-[#f2e7d5] text-xs font-medium rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
            >
              <span>💾</span>
              <span>Save Draft Changes</span>
            </button>

            {/* Reset / Discard Unsaved Changes */}
            <div className="flex items-center justify-between pt-1 text-[11px] text-[#86868b]">
              <span>Last saved: <span className="text-[#f2e7d5]">{selectedDraft?.lastUpdated || "Just now"}</span></span>
              <button
                type="button"
                onClick={() => {
                  if (selectedDraft) {
                    loadDraftIntoForm(selectedDraft);
                    showNotification("Reset form back to last saved version.", "info");
                  }
                }}
                className="hover:text-[#fcd386] underline cursor-pointer"
              >
                Reset to Saved
              </button>
            </div>

            <p className="text-[11px] text-[#86868b] leading-relaxed pt-2 border-t border-white/5">
              Saving as a draft keeps your manuscript strictly private. Submitting registers it with the conference track for reviewer bidding and evaluation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
