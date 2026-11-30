import React, { useState, useMemo } from "react";
import { type UserAccount, initialMockUsers } from "@/pages/auth/CreateAccount";

export interface CoAuthor {
  id: string;
  name: string;
  email: string;
  affiliation: string;
  isCorresponding?: boolean;
}

export interface AuthorManuscript {
  id: string;
  title: string;
  conference: string;
  track: string;
  keywords: string;
  abstract: string;
  authors: CoAuthor[];
  fileName?: string;
  fileSize?: string;
  status: "Submitted" | "Under Review" | "Accepted" | "Rejected";
  version: string;
  submittedAt: string;
  isDeadlinePassed?: boolean;
  cameraReadyUploaded?: boolean;
  cameraReadyFile?: string;
  versions: { version: string; date: string; note: string; fileName?: string }[];
}

export interface OpenConference {
  id: string;
  acronym: string;
  name: string;
  researchArea: string;
  city: string;
  country: string;
  locationRegion: "Europe" | "North America" | "Asia" | "Other";
  conferenceDates: string;
  season: "Spring 2026" | "Summer 2026" | "Fall 2026";
  submissionDeadline: string; // ISO date or readable string
  daysLeft: number;
  isOpen: boolean;
  maxSubmissionsPerAuthor: number;
  acceptanceRateGoal: string;
  tracks: {
    name: string;
    description: string;
    deadlineNotice: string;
  }[];
}

export const initialOpenConferences: OpenConference[] = [
  {
    id: "sigmod-2026",
    acronym: "SIGMOD 2026",
    name: "ACM International Conference on Management of Data",
    researchArea: "Database & Storage Systems",
    city: "Ankara",
    country: "Türkiye",
    locationRegion: "Europe",
    conferenceDates: "June 21–26, 2026",
    season: "Summer 2026",
    submissionDeadline: "2026-02-01T23:59:00Z",
    daysLeft: 12,
    isOpen: true,
    maxSubmissionsPerAuthor: 3,
    acceptanceRateGoal: "~25%",
    tracks: [
      {
        name: "Storage Systems",
        description: "LSM trees, NVRAM, flash storage, write-amplification minimization",
        deadlineNotice: "Feb 01, 2026 (12 days remaining)",
      },
      {
        name: "Query Processing",
        description: "Vectorized query execution, learned cardinality estimation, JIT compilation",
        deadlineNotice: "Feb 01, 2026 (12 days remaining)",
      },
      {
        name: "Data Mining",
        description: "Scalable graph analytics, pattern mining on large distributed datasets",
        deadlineNotice: "Feb 01, 2026 (12 days remaining)",
      },
      {
        name: "Distributed Systems",
        description: "Geo-distributed consensus, Raft variants, multi-leader replication",
        deadlineNotice: "Feb 01, 2026 (12 days remaining)",
      },
      {
        name: "Database Hardware Acceleration",
        description: "GPU acceleration, FPGA-accelerated query filters, CXL memory fabrics",
        deadlineNotice: "Feb 01, 2026 (12 days remaining)",
      },
    ],
  },
  {
    id: "vldb-2026",
    acronym: "VLDB 2026",
    name: "52nd International Conference on Very Large Data Bases",
    researchArea: "Machine Learning & Databases",
    city: "London",
    country: "United Kingdom",
    locationRegion: "Europe",
    conferenceDates: "Aug 31–Sept 04, 2026",
    season: "Summer 2026",
    submissionDeadline: "2026-03-15T23:59:00Z",
    daysLeft: 28,
    isOpen: true,
    maxSubmissionsPerAuthor: 4,
    acceptanceRateGoal: "~23%",
    tracks: [
      {
        name: "Core Database Systems",
        description: "Transaction processing, isolation levels, buffer management, recovery",
        deadlineNotice: "Mar 15, 2026 (28 days remaining)",
      },
      {
        name: "Machine Learning & Databases",
        description: "AI-driven autonomous index tuning, learned optimizers, vector embeddings",
        deadlineNotice: "Mar 15, 2026 (28 days remaining)",
      },
      {
        name: "Data Integration & ETL",
        description: "Schema mapping, real-time data ingestion pipelines, entity resolution",
        deadlineNotice: "Mar 15, 2026 (28 days remaining)",
      },
      {
        name: "Cloud-Native DB Architectures",
        description: "Serverless data stores, shared-storage disaggregation, autoscaling",
        deadlineNotice: "Mar 15, 2026 (28 days remaining)",
      },
    ],
  },
  {
    id: "icde-2026",
    acronym: "ICDE 2026",
    name: "42nd IEEE International Conference on Data Engineering",
    researchArea: "Database & Storage Systems",
    city: "Helsinki",
    country: "Finland",
    locationRegion: "Europe",
    conferenceDates: "May 18–22, 2026",
    season: "Spring 2026",
    submissionDeadline: "2026-04-10T23:59:00Z",
    daysLeft: 45,
    isOpen: true,
    maxSubmissionsPerAuthor: 3,
    acceptanceRateGoal: "~22%",
    tracks: [
      {
        name: "Graph & Semi-Structured Data",
        description: "Graph neural networks, RDF query processing, property graph stores",
        deadlineNotice: "Apr 10, 2026 (45 days remaining)",
      },
      {
        name: "Cloud Computing & Storage",
        description: "Cost-optimized data placement, cold storage tiers, object stores",
        deadlineNotice: "Apr 10, 2026 (45 days remaining)",
      },
      {
        name: "Information Retrieval & Search",
        description: "Hybrid vector-keyword search, BM25 indexing, neural reranking",
        deadlineNotice: "Apr 10, 2026 (45 days remaining)",
      },
    ],
  },
  {
    id: "kdd-2026",
    acronym: "KDD 2026",
    name: "ACM SIGKDD Conference on Knowledge Discovery and Data Mining",
    researchArea: "Data Mining & Analytics",
    city: "San Diego",
    country: "United States",
    locationRegion: "North America",
    conferenceDates: "Aug 14–18, 2026",
    season: "Summer 2026",
    submissionDeadline: "2026-05-01T23:59:00Z",
    daysLeft: 60,
    isOpen: true,
    maxSubmissionsPerAuthor: 5,
    acceptanceRateGoal: "~20%",
    tracks: [
      {
        name: "Deep Learning on Graphs",
        description: "Graph transformers, topological representation learning, link prediction",
        deadlineNotice: "May 01, 2026 (60 days remaining)",
      },
      {
        name: "Large Language Models & Data Mining",
        description: "LLM agents for data extraction, automated ontology generation",
        deadlineNotice: "May 01, 2026 (60 days remaining)",
      },
      {
        name: "Applied Data Science in Industry",
        description: "Production recommendation engines, anomaly detection in finance",
        deadlineNotice: "May 01, 2026 (60 days remaining)",
      },
    ],
  },
];

const RESEARCH_AREAS = [
  "All Areas",
  "Database & Storage Systems",
  "Machine Learning & Databases",
  "Data Mining & Analytics",
];

const DEADLINE_FILTERS = [
  { id: "all", label: "All Deadlines" },
  { id: "closing_soon", label: "Closing Soon (< 30 days)" },
  { id: "next_60", label: "Open (< 60 days)" },
];

const REGION_FILTERS = [
  { id: "all", label: "All Locations" },
  { id: "Europe", label: "Europe" },
  { id: "North America", label: "North America" },
  { id: "Asia", label: "Asia" },
];

const SEASON_FILTERS = [
  { id: "all", label: "All Dates" },
  { id: "Spring 2026", label: "Spring 2026" },
  { id: "Summer 2026", label: "Summer 2026" },
  { id: "Fall 2026", label: "Fall 2026" },
];

export interface BrowseConferencesProps {
  onSelectTrackToSubmit?: (conferenceName: string, trackName: string) => void;
  onPaperSubmitted?: (manuscript: AuthorManuscript) => void;
  onNavigateToDashboard?: () => void;
  registeredUsers?: UserAccount[];
  existingManuscripts?: AuthorManuscript[];
}

export const BrowseConferences: React.FC<BrowseConferencesProps> = ({
  onPaperSubmitted,
  onNavigateToDashboard,
  registeredUsers = initialMockUsers,
  existingManuscripts = [],
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArea, setSelectedArea] = useState("All Areas");
  const [selectedDeadline, setSelectedDeadline] = useState("all");
  const [selectedRegion, setSelectedRegion] = useState("all");
  const [selectedSeason, setSelectedSeason] = useState("all");
  const [expandedConference, setExpandedConference] = useState<string | null>("sigmod-2026");

  // In-place Submission Modal State
  const [submittingTrack, setSubmittingTrack] = useState<{
    confAcronym: string;
    confName: string;
    trackName: string;
    maxSubmissions: number;
    deadlineNotice: string;
    daysLeft: number;
  } | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newKeywords, setNewKeywords] = useState("");
  const [newAbstract, setNewAbstract] = useState("");
  const [newAuthors, setNewAuthors] = useState<CoAuthor[]>([
    {
      id: "lead-author",
      name: "Arda Gül",
      email: "arda@bilkent.edu.tr",
      affiliation: "Bilkent University",
      isCorresponding: true,
    },
  ]);
  const [newFileName, setNewFileName] = useState("adaptive_systems_manuscript.pdf");
  const [newFileSize, setNewFileSize] = useState("2.4 MB");
  const [showAddCoAuthor, setShowAddCoAuthor] = useState(false);
  const [selectedUserEmail, setSelectedUserEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const usersList = registeredUsers || initialMockUsers;

  // Check submissions count for the selected conference
  const conferenceSubmissionsCount = submittingTrack
    ? existingManuscripts.filter(
        (m) =>
          m.conference === submittingTrack.confAcronym &&
          m.authors.some((a) => a.email.toLowerCase() === "arda@bilkent.edu.tr")
      ).length
    : 0;

  const isQuotaExceeded = submittingTrack
    ? conferenceSubmissionsCount >= submittingTrack.maxSubmissions
    : false;

  const handleOpenSubmitModal = (
    confAcronym: string,
    confName: string,
    trackName: string,
    maxSubmissions: number,
    deadlineNotice: string,
    daysLeft: number
  ) => {
    setSubmittingTrack({
      confAcronym,
      confName,
      trackName,
      maxSubmissions,
      deadlineNotice,
      daysLeft,
    });
    setNewTitle("");
    setNewKeywords("");
    setNewAbstract("");
    setFormError(null);
    setShowAddCoAuthor(false);
    setSelectedUserEmail("");
  };

  const handleAddCoAuthor = () => {
    if (!selectedUserEmail) return;
    const found = usersList.find((u) => u.email === selectedUserEmail);
    if (!found) return;

    if (newAuthors.some((a) => a.email.toLowerCase() === found.email.toLowerCase())) {
      setFormError(`Author ${found.email} is already in the co-author list.`);
      return;
    }

    const newAuthor: CoAuthor = {
      id: `ca-${Date.now()}`,
      name: `${found.name.first_name} ${found.name.last_name}`,
      email: found.email,
      affiliation: found.affiliation,
      isCorresponding: false,
    };

    setNewAuthors([...newAuthors, newAuthor]);
    setSelectedUserEmail("");
    setShowAddCoAuthor(false);
    setFormError(null);
  };

  const moveAuthor = (index: number, direction: number) => {
    const target = index + direction;
    if (target < 0 || target >= newAuthors.length) return;
    const updated = [...newAuthors];
    const [moved] = updated.splice(index, 1);
    updated.splice(target, 0, moved);
    setNewAuthors(updated);
  };

  const removeAuthor = (id: string) => {
    setNewAuthors(newAuthors.filter((a) => a.id !== id));
  };

  const handleSubmitPaper = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingTrack) return;

    if (isQuotaExceeded) {
      setFormError(`Cannot submit: Conference submission limit of ${submittingTrack.maxSubmissions} reached.`);
      return;
    }

    if (!newTitle.trim()) {
      setFormError("Please enter a manuscript title.");
      return;
    }

    if (!newAbstract.trim()) {
      setFormError("Please provide an abstract for your manuscript.");
      return;
    }

    const createdPaper: AuthorManuscript = {
      id: `m-${Date.now()}`,
      title: newTitle.trim(),
      conference: submittingTrack.confAcronym,
      track: submittingTrack.trackName,
      keywords: newKeywords.trim() || "systems, database architecture, stream processing",
      abstract: newAbstract.trim(),
      authors: [...newAuthors],
      fileName: newFileName,
      fileSize: newFileSize,
      status: "Submitted",
      isDeadlinePassed: false,
      version: "v1",
      submittedAt: "Just now",
      cameraReadyUploaded: false,
      versions: [
        {
          version: "v1",
          date: "Just now",
          note: "Initial manuscript submission",
          fileName: newFileName,
        },
      ],
    };

    onPaperSubmitted?.(createdPaper);
    setSubmittingTrack(null);
    onNavigateToDashboard?.();
  };

  const filteredConferences = useMemo(() => {
    return initialOpenConferences.filter((conf) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = conf.name.toLowerCase().includes(q);
        const matchesAcronym = conf.acronym.toLowerCase().includes(q);
        const matchesCity = conf.city.toLowerCase().includes(q);
        const matchesCountry = conf.country.toLowerCase().includes(q);
        const matchesTrack = conf.tracks.some((t) => t.name.toLowerCase().includes(q));
        if (!matchesName && !matchesAcronym && !matchesCity && !matchesCountry && !matchesTrack) {
          return false;
        }
      }

      // 2. Research Area Filter
      if (selectedArea !== "All Areas" && conf.researchArea !== selectedArea) {
        return false;
      }

      // 3. Submission Deadline Filter
      if (selectedDeadline === "closing_soon" && conf.daysLeft > 30) {
        return false;
      }
      if (selectedDeadline === "next_60" && conf.daysLeft > 60) {
        return false;
      }

      // 4. Location Filter
      if (selectedRegion !== "all" && conf.locationRegion !== selectedRegion) {
        return false;
      }

      // 5. Conference Dates / Season Filter
      if (selectedSeason !== "all" && conf.season !== selectedSeason) {
        return false;
      }

      return true;
    });
  }, [searchQuery, selectedArea, selectedDeadline, selectedRegion, selectedSeason]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedArea("All Areas");
    setSelectedDeadline("all");
    setSelectedRegion("all");
    setSelectedSeason("all");
  };

  const hasActiveFilters =
    searchQuery ||
    selectedArea !== "All Areas" ||
    selectedDeadline !== "all" ||
    selectedRegion !== "all" ||
    selectedSeason !== "all";

  return (
    <div className="space-y-6">
      {/* Top Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/10">
        <p className="text-xs text-[#86868b]">
          Select an open research track below to begin your manuscript submission.
        </p>
        <span className="px-3 py-1 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#fcd386] font-mono whitespace-nowrap self-start sm:self-auto">
          {filteredConferences.length} Conferences Open
        </span>
      </div>

      {/* Multi-Attribute Filters */}
      <div className="p-4 sm:p-5 rounded-2xl border border-white/10 bg-white/[0.02] space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-white/5 pb-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#fcd386] flex items-center gap-2">
            <span>🔍 Filter Open Venues</span>
          </div>
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="text-xs text-[#86868b] hover:text-[#fcd386] cursor-pointer underline transition"
            >
              Reset all filters
            </button>
          )}
        </div>

        {/* Search input */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search conference name, acronym, city, or track keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#fcd386] placeholder:text-[#666]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#86868b] hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        {/* Structured Filter Rows */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Research Area Filter */}
          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block">
              Research Area
            </label>
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#fcd386] cursor-pointer"
            >
              {RESEARCH_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>

          {/* Submission Deadline Filter */}
          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block">
              Submission Deadline
            </label>
            <select
              value={selectedDeadline}
              onChange={(e) => setSelectedDeadline(e.target.value)}
              className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#fcd386] cursor-pointer"
            >
              {DEADLINE_FILTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          {/* Location Filter */}
          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block">
              Location (Region)
            </label>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#fcd386] cursor-pointer"
            >
              {REGION_FILTERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Conference Dates Filter */}
          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block">
              Conference Dates
            </label>
            <select
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(e.target.value)}
              className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-xs outline-none focus:border-[#fcd386] cursor-pointer"
            >
              {SEASON_FILTERS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Conferences List */}
      <div className="space-y-4">
        {filteredConferences.length === 0 ? (
          <div className="p-10 rounded-2xl border border-white/10 bg-white/[0.01] text-center space-y-3">
            <div className="text-2xl">🔍</div>
            <div className="text-sm text-[#f2e7d5] font-medium">No conferences match your filters</div>
            <p className="text-xs text-[#86868b]">
              Try resetting one or more criteria to browse other open academic venues.
            </p>
            <button
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90 transition"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredConferences.map((conf) => {
            const isExpanded = expandedConference === conf.id;
            return (
              <div
                key={conf.id}
                className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 transition space-y-4 hover:border-white/20"
              >
                {/* Conference Primary Card Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#fcd386]/15 text-[#fcd386] text-xs font-semibold border border-[#fcd386]/30">
                        {conf.acronym}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-white/5 text-[#f2e7d5] text-xs border border-white/10">
                        {conf.researchArea}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium">
                        ● Open for Submissions ({conf.daysLeft} days left)
                      </span>
                    </div>

                    <h2 className="text-lg font-medium text-[#f2e7d5] tracking-tight">
                      {conf.name}
                    </h2>

                    {/* Metadata Row: Location, Dates, Deadline, Limits */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs text-[#86868b]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-white/60">📍</span>
                        <span>
                          {conf.city}, {conf.country}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-white/60">📅</span>
                        <span>{conf.conferenceDates}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#fcd386]">⏳</span>
                        <span>
                          Deadline: <strong className="text-[#f2e7d5]">Feb 01, 2026</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-white/60">🛡️</span>
                        <span>
                          Quota: {(() => {
                            const count = existingManuscripts.filter(
                              (m) =>
                                m.conference === conf.acronym &&
                                m.authors.some((a) => a.email.toLowerCase() === "arda@bilkent.edu.tr")
                            ).length;
                            return count === 0
                              ? `0/${conf.maxSubmissionsPerAuthor} (Empty Quota)`
                              : `${count}/${conf.maxSubmissionsPerAuthor} used`;
                          })()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Toggle Tracks Button */}
                  <div className="shrink-0 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedConference(isExpanded ? null : conf.id)
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-2 ${
                        isExpanded
                          ? "bg-[#fcd386] text-[#1d1d1f]"
                          : "border border-white/15 bg-white/5 text-[#f2e7d5] hover:bg-white/10"
                      }`}
                    >
                      <span>{isExpanded ? "Hide Tracks" : `Explore Tracks (${conf.tracks.length})`}</span>
                      <span>{isExpanded ? "▲" : "▼"}</span>
                    </button>
                  </div>
                </div>

                {/* Tracks Expandable List: Yazarın track seçip submit'e geçmesi (PDF 1.a) */}
                {isExpanded && (
                  <div className="border-t border-white/5 pt-4 space-y-3">
                    <div className="flex items-center justify-between text-xs text-[#86868b]">
                      <span className="font-semibold uppercase tracking-wider text-[#fcd386]">
                        Available Submission Tracks · Select a Track to Submit
                      </span>
                      <span>Pick a track to pre-fill your manuscript workspace</span>
                    </div>

                    <div className="divide-y divide-white/5 rounded-xl border border-white/5 bg-black/20 overflow-hidden">
                      {conf.tracks.map((track) => (
                        <div
                          key={track.name}
                          className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition"
                        >
                          <div className="space-y-0.5 flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm text-[#f2e7d5]">
                                {track.name}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                                Submissions Open
                              </span>
                            </div>
                            <p className="text-xs text-[#86868b] leading-relaxed">
                              {track.description}
                            </p>
                            <div className="text-[11px] text-[#86868b] font-mono pt-0.5">
                              Track Deadline: {track.deadlineNotice}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              handleOpenSubmitModal(
                                conf.acronym,
                                conf.name,
                                track.name,
                                conf.maxSubmissionsPerAuthor,
                                track.deadlineNotice,
                                conf.daysLeft
                              );
                            }}
                            className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90 transition shadow-sm flex items-center gap-1.5 self-start sm:self-auto shrink-0"
                          >
                            <span>Submit to Track</span>
                            <span className="font-bold">→</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* IN-PLACE SUBMISSION OVERLAY MODAL */}
      {submittingTrack && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#1c1c1e] text-[#86868b] shadow-2xl p-5 sm:p-7 space-y-5 my-auto">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-[#fcd386]/20 text-[#fcd386] border border-[#fcd386]/30 font-bold">
                    {submittingTrack.confAcronym}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-white/5 text-[#f2e7d5] text-xs border border-white/10 font-medium">
                    {submittingTrack.trackName}
                  </span>
                  <span className="text-[11px] text-emerald-400 font-medium">● Submissions Open</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-medium text-[#f2e7d5] tracking-tight pt-1">
                  Submit Paper to {submittingTrack.trackName}
                </h2>
                <p className="text-xs text-[#86868b]">
                  Target venue: <strong className="text-[#f2e7d5]">{submittingTrack.confName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmittingTrack(null)}
                className="text-[#86868b] hover:text-white p-1 text-lg leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Relational Check Banner */}
            <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className={isQuotaExceeded ? "text-rose-400 font-bold" : "text-emerald-400 font-bold"}>
                  {isQuotaExceeded ? "✕" : "✓"}
                </span>
                <span>
                  Author Submission Quota:{" "}
                  <strong className={isQuotaExceeded ? "text-rose-400" : "text-[#fcd386]"}>
                    {conferenceSubmissionsCount === 0
                      ? `0 of ${submittingTrack.maxSubmissions} used (${submittingTrack.maxSubmissions} slots available · Empty Quota)`
                      : isQuotaExceeded
                      ? `${conferenceSubmissionsCount} of ${submittingTrack.maxSubmissions} used (Quota Full · Limit Reached)`
                      : `${conferenceSubmissionsCount} of ${submittingTrack.maxSubmissions} used (${submittingTrack.maxSubmissions - conferenceSubmissionsCount} slots remaining)`}
                  </strong>
                </span>
              </div>
              <div className="text-[11px] text-[#86868b] font-mono">
                Cutoff: {submittingTrack.deadlineNotice}
              </div>
            </div>

            {isQuotaExceeded && (
              <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300">
                ⚠️ You have already reached the maximum allowed submissions ({submittingTrack.maxSubmissions} papers) for {submittingTrack.confAcronym}.
              </div>
            )}

            {formError && (
              <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300">
                {formError}
              </div>
            )}

            {/* Form Inputs */}
            <form onSubmit={handleSubmitPaper} className="space-y-4 text-xs">
              {/* Title */}
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block mb-1.5">
                  Paper Title *
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Adaptive Indexing for High-Throughput Streaming Data"
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#fcd386]"
                />
              </div>

              {/* Keywords */}
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block mb-1.5">
                  Keywords / Research Topics (Comma separated) *
                </label>
                <input
                  type="text"
                  value={newKeywords}
                  onChange={(e) => setNewKeywords(e.target.value)}
                  placeholder="e.g. storage engines, index tuning, query performance, cloud databases"
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#fcd386]"
                />
              </div>

              {/* Abstract */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium">
                    Abstract *
                  </label>
                  <span className="text-[10px] text-[#86868b]">
                    {newAbstract.trim() ? newAbstract.trim().split(/\s+/).length : 0} words
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={newAbstract}
                  onChange={(e) => setNewAbstract(e.target.value)}
                  placeholder="Provide a comprehensive summary of problem statement, methodology, experimental results, and main contributions..."
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white p-3 text-xs outline-none focus:border-[#fcd386] resize-none"
                />
              </div>

              {/* Co-Authors Management (In Author Order) */}
              <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#fcd386] font-semibold block">
                      Author List & Order
                    </span>
                    <span className="text-[10px] text-[#86868b]">
                      Must be registered Convene users. First author is lead author.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddCoAuthor(!showAddCoAuthor)}
                    className="px-2.5 py-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs text-[#f2e7d5] cursor-pointer"
                  >
                    {showAddCoAuthor ? "Cancel" : "+ Add Registered Co-Author"}
                  </button>
                </div>

                {/* Quick Registered User Picker */}
                {showAddCoAuthor && (
                  <div className="p-3 rounded-lg border border-white/10 bg-black/40 space-y-2">
                    <span className="text-[10px] text-[#86868b] block">Select registered user to add:</span>
                    <div className="flex gap-2">
                      <select
                        value={selectedUserEmail}
                        onChange={(e) => setSelectedUserEmail(e.target.value)}
                        className="flex-1 rounded-lg border border-[#4d4d4d] bg-[#2d2d2d] text-white px-2.5 py-1.5 text-xs outline-none focus:border-[#fcd386]"
                      >
                        <option value="">-- Choose registered author --</option>
                        {usersList
                          .filter((u) => !newAuthors.some((a) => a.email.toLowerCase() === u.email.toLowerCase()))
                          .map((u) => (
                            <option key={u.user_id} value={u.email}>
                              {u.name.first_name} {u.name.last_name} ({u.affiliation}) - {u.email}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddCoAuthor}
                        className="px-3 py-1.5 rounded-lg bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}

                {/* Authors in Order */}
                <div className="space-y-1.5">
                  {newAuthors.map((author, index) => (
                    <div
                      key={author.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-black/30 border border-white/5 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-[#fcd386]">
                          #{index + 1}
                        </span>
                        <span className="font-medium text-[#f2e7d5]">{author.name}</span>
                        <span className="text-[10px] text-[#86868b]">({author.affiliation})</span>
                        {author.isCorresponding && (
                          <span className="text-[10px] text-emerald-400 font-mono">Lead / Submitter</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => moveAuthor(index, -1)}
                            className="px-1.5 py-0.5 rounded text-[10px] hover:bg-white/10 text-[#86868b] hover:text-white cursor-pointer"
                            title="Move Up"
                          >
                            ▲
                          </button>
                        )}
                        {index < newAuthors.length - 1 && (
                          <button
                            type="button"
                            onClick={() => moveAuthor(index, 1)}
                            className="px-1.5 py-0.5 rounded text-[10px] hover:bg-white/10 text-[#86868b] hover:text-white cursor-pointer"
                            title="Move Down"
                          >
                            ▼
                          </button>
                        )}
                        {!author.isCorresponding && (
                          <button
                            type="button"
                            onClick={() => removeAuthor(author.id)}
                            className="px-1.5 py-0.5 rounded text-[10px] hover:bg-rose-500/20 text-rose-400 ml-1 cursor-pointer"
                            title="Remove"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* PDF File Upload */}
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium block mb-1.5">
                  Manuscript PDF File *
                </label>
                <div className="p-4 rounded-xl border border-dashed border-white/20 bg-black/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">📄</span>
                    <div>
                      <div className="text-[#f2e7d5] font-medium">{newFileName}</div>
                      <div className="text-[11px] text-[#86868b]">{newFileSize} · Validated PDF format</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNewFileName(`paper_submission_${Date.now().toString().slice(-4)}.pdf`);
                      setNewFileSize("2.8 MB");
                    }}
                    className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-[#f2e7d5] text-xs cursor-pointer self-start sm:self-auto"
                  >
                    Choose File
                  </button>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setSubmittingTrack(null)}
                  className="px-4 py-2 rounded-xl border border-white/15 hover:bg-white/5 text-xs text-[#86868b] hover:text-white cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isQuotaExceeded}
                  className={`px-5 py-2.5 rounded-xl font-semibold text-xs transition shadow-sm flex items-center gap-1.5 ${
                    isQuotaExceeded
                      ? "bg-white/10 text-[#86868b] cursor-not-allowed opacity-50"
                      : "bg-[#fcd386] text-[#1d1d1f] hover:opacity-90 cursor-pointer"
                  }`}
                >
                  <span>Submit Paper to Track</span>
                  <span className="font-bold">→</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default BrowseConferences;

