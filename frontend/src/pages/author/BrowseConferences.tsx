import { CalendarDays, ChevronDown, Clock, Files, MapPin, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { conferenceApi, USE_PAPER_MOCK } from "@/api";
import { PdfFileInput } from "@/components/PdfFileInput";
import type { ConferenceSummaryDTO } from "@/types/models";
import React, { useState, useMemo, useEffect } from "react";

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
  conferenceId?: number;
  trackId?: number;
  conference: string;
  track: string;
  keywords: string;
  abstract: string;
  authors: CoAuthor[];
  fileName?: string;
  fileSize?: string;
  status: "Submitted" | "Under Review" | "Accepted" | "Rejected" | "Removed";
  version: string;
  submittedAt: string;
  isDeadlinePassed?: boolean;
  cameraReadyUploaded?: boolean;
  canUploadCameraReady?: boolean;
  cameraReadyDeadline?: string;
  cameraReadyFile?: string;
  reviewCount?: number;
  versions: { version: string; date: string; note: string; fileName?: string }[];
}

function openConference(c: ConferenceSummaryDTO) {
  const deadlineNotice = c.submissionDeadline.replace("T", " ") + " UTC";
  return {
    deadlineNotice, id: c.conferenceId, acronym: c.name, name: c.name, researchArea: c.researchArea || "General",
    city: c.locationCity || "", country: c.locationCountry || "",
    conferenceDates: c.startDate + " – " + c.endDate, season: c.startDate.slice(0, 7),
    daysLeft: c.daysLeft, maxSubmissionsPerAuthor: c.maxSubmissionsPerAuthor,
    tracks: c.tracks.map(t => ({ ...t, deadlineNotice })),
  };
}

const DEADLINE_FILTERS = [
  { id: "all", label: "All Deadlines" },
  { id: "closing_soon", label: "Closing Soon (< 30 days)" },
  { id: "next_60", label: "Open (< 60 days)" },
  { id: "later", label: "Later (> 60 days)" },
];

export interface BrowseConferencesProps {
  onSelectTrackToSubmit?: (conferenceName: string, trackName: string) => void;
  onPaperSubmitted?: (manuscript: AuthorManuscript, file?: File) => Promise<void>;
  onNavigateToDashboard?: () => void;
  existingManuscripts?: AuthorManuscript[];
}

export const BrowseConferences: React.FC<BrowseConferencesProps> = ({
  onPaperSubmitted,
  onNavigateToDashboard,
  existingManuscripts = [],
}) => {
  const { currentUser } = useAuth();
  const [catalog, setCatalog] = useState<ReturnType<typeof openConference>[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    conferenceApi.listOpenConferences()
      .then(rows => { if (live) setCatalog(rows.map(openConference)); })
      .catch(() => { if (live) setFailed(true); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);
  const areas = ["All Areas", ...new Set(catalog.map(c => c.researchArea))];
  const countries = [...new Set(catalog.map(c => c.country).filter(Boolean))];
  const months = [...new Set(catalog.map(c => c.season))].sort();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArea, setSelectedArea] = useState("All Areas");
  const [selectedDeadline, setSelectedDeadline] = useState("all");
  const [selectedRegion, setSelectedRegion] = useState("all");
  const [selectedSeason, setSelectedSeason] = useState("all");
  const [expandedConference, setExpandedConference] = useState<number | null>(null);

  // In-place Submission Modal State
  const [submittingTrack, setSubmittingTrack] = useState<{
    conferenceId: number;
    trackId: number;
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
  const lead: CoAuthor = {
    id: String(currentUser?.user_id), name: [currentUser?.name.first_name, currentUser?.name.last_name].join(" "),
    email: currentUser?.email ?? "", affiliation: currentUser?.affiliation ?? "", isCorresponding: true,
  };
  const [newAuthors, setNewAuthors] = useState<CoAuthor[]>([lead]);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const newFileName = file?.name ?? "";
  const newFileSize = file ? (file.size / 1048576).toFixed(2) + " MB" : "";
  const [showAddCoAuthor, setShowAddCoAuthor] = useState(false);
  const [selectedUserEmail, setSelectedUserEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [lookingUp, setLookingUp] = useState(false);

  // Check submissions count for the selected conference
  const conferenceSubmissionsCount = submittingTrack
    ? existingManuscripts.filter(
        (m) =>
          m.conferenceId === submittingTrack.conferenceId &&
          m.authors.some((a) => a.email.toLowerCase() === lead.email.toLowerCase())
      ).length
    : 0;

  const isQuotaExceeded = submittingTrack
    ? conferenceSubmissionsCount >= submittingTrack.maxSubmissions
    : false;

  const handleOpenSubmitModal = (
    conferenceId: number, trackId: number,
    confAcronym: string,
    confName: string,
    trackName: string,
    maxSubmissions: number,
    deadlineNotice: string,
    daysLeft: number
  ) => {
    setFile(null);
    setNewAuthors([lead]);
    setSubmittingTrack({
      conferenceId, trackId,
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

  const handleAddCoAuthor = async () => {
    if (!selectedUserEmail.trim() || lookingUp) return;
    setLookingUp(true);
    try {
      const found = await conferenceApi.author(selectedUserEmail.trim());
      const id = String(found.user_id);
      if (newAuthors.some(a => a.id === id)) {
        setFormError("That author is already listed.");
        return;
      }
      setNewAuthors(authors => [...authors, { id, name: found.name, email: found.email, affiliation: found.affiliation }]);
      setSelectedUserEmail("");
      setShowAddCoAuthor(false);
      setFormError(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not find that author.");
    } finally {
      setLookingUp(false);
    }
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

  const handleSubmitPaper = async (e: React.FormEvent) => {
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

    if (!newKeywords.trim()) {
      setFormError("Please provide at least one keyword (comma-separated).");
      return;
    }

    if (!newAbstract.trim()) {
      setFormError("Please provide an abstract for your manuscript.");
      return;
    }

    if (!file) {
      setFormError("Please choose the manuscript PDF file.");
      return;
    }

    const createdPaper: AuthorManuscript = {
      id: `m-${Date.now()}`,
      title: newTitle.trim(),
      conferenceId: submittingTrack.conferenceId, trackId: submittingTrack.trackId,
      conference: submittingTrack.confAcronym,
      track: submittingTrack.trackName,
      keywords: newKeywords.trim(),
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

    setSaving(true);
    try {
      await onPaperSubmitted?.(createdPaper, file ?? undefined);
      setSubmittingTrack(null);
      onNavigateToDashboard?.();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSaving(false);
    }
  };

  const filteredConferences = useMemo(() => {
    return catalog.filter((conf) => {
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
      if (selectedDeadline === "later" && conf.daysLeft <= 60) {
        return false;
      }

      // 4. Location Filter
      if (selectedRegion !== "all" && conf.country !== selectedRegion) {
        return false;
      }

      // 5. Conference Dates / Season Filter
      if (selectedSeason !== "all" && conf.season !== selectedSeason) {
        return false;
      }

      return true;
    });
  }, [catalog, searchQuery, selectedArea, selectedDeadline, selectedRegion, selectedSeason]);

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
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span role="status">
            {!loading && !failed && (filteredConferences.length + (filteredConferences.length === 1 ? " conference found" : " conferences found"))}
          </span>
          {hasActiveFilters && <button className="auth-link" onClick={resetFilters}>Clear filters</button>}
        </div>

        <div className="relative">
          <input
            type="text"
            aria-label="Search conferences" placeholder="Search by conference, city or track"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-outline bg-raised text-copy px-3.5 py-2.5 text-xs outline-none focus:border-primary placeholder:text-muted"
          />
          {searchQuery && (
            <button
              aria-label="Clear search" onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 hover:text-heading">
              <X size={16} />
            </button>
          )}
        </div>

        {/* Structured Filter Rows */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Research Area Filter */}
          <div className="space-y-1">
            <label className="text-xs text-muted block">
              Research Area
            </label>
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full rounded-lg border border-outline bg-raised text-copy px-3 py-2 text-xs outline-none focus:border-primary cursor-pointer"
            >
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>

          {/* Submission Deadline Filter */}
          <div className="space-y-1">
            <label className="text-xs text-muted block">
              Submission Deadline
            </label>
            <select
              value={selectedDeadline}
              onChange={(e) => setSelectedDeadline(e.target.value)}
              className="w-full rounded-lg border border-outline bg-raised text-copy px-3 py-2 text-xs outline-none focus:border-primary cursor-pointer"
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
            <label className="text-xs text-muted block">
              Country
            </label>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full rounded-lg border border-outline bg-raised text-copy px-3 py-2 text-xs outline-none focus:border-primary cursor-pointer"
            >
              {[{ id: "all", label: "All countries" }, ...countries.map(id => ({ id, label: id }))].map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Conference Dates Filter */}
          <div className="space-y-1">
            <label className="text-xs text-muted block">
              Conference Dates
            </label>
            <select
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(e.target.value)}
              className="w-full rounded-lg border border-outline bg-raised text-copy px-3 py-2 text-xs outline-none focus:border-primary cursor-pointer"
            >
              {[{ id: "all", label: "All months" }, ...months.map(id => ({ id, label: id }))].map((s) => (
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
        {loading ? <p>Loading conferences…</p> : failed ? <p role="alert">Unable to load open conferences.</p> : filteredConferences.length === 0 ? (
          <p className="py-10 text-center text-sm">
            {hasActiveFilters ? "No conferences match your filters." : "No conferences are open for submissions."}
          </p>
        ) : (
          filteredConferences.map((conf) => {
            const isExpanded = expandedConference === conf.id;
            return (
              <div
                key={conf.id}
                className="border-t border-line py-5 space-y-4"
              >
                {/* Conference Primary Card Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted">{conf.researchArea}</span>
                      <span className="text-xs text-accent">{conf.daysLeft} days left</span>
                    </div>

                    <h2 className="text-lg font-medium text-heading tracking-tight">
                      {conf.name}
                    </h2>

                    {/* Metadata Row: Location, Dates, Deadline, Limits */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs text-muted">
                      <div className="flex items-center gap-1.5">
                        <MapPin size={15} />
                        <span>
                          {[conf.city, conf.country].filter(Boolean).join(", ") || "TBD"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CalendarDays size={15} />
                        <span>{conf.conferenceDates}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock size={15} />
                        <span>
                          Deadline: <strong className="text-heading">{conf.deadlineNotice}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Files size={15} />
                        <span>
                          Quota: {(() => {
                            const count = existingManuscripts.filter(
                              (m) =>
                                m.conferenceId === conf.id &&
                                m.authors.some((a) => a.email.toLowerCase() === lead.email.toLowerCase())
                            ).length;
                            return count + "/" + conf.maxSubmissionsPerAuthor + " used";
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
                      aria-expanded={isExpanded} className="action">
                      Tracks ({conf.tracks.length})
                      <ChevronDown className={isExpanded ? "rotate-180" : ""} />
                    </button>
                  </div>
                </div>

                {/* Expandable tracks list: author selects a track to submit a paper (PDF 1.a) */}
                {isExpanded && (
                  <div className="border-t border-white/5 pt-4 space-y-3">
                    <div className="divide-y divide-line">
                      {conf.tracks.map((track) => (
                        <div
                          key={track.name}
                          className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition"
                        >
                          <div className="space-y-0.5 flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm text-heading">
                                {track.name}
                              </span>

                            </div>
                            <p className="text-xs text-muted leading-relaxed">
                              {track.description}
                            </p>

                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              handleOpenSubmitModal(
                                conf.id, track.trackId, conf.acronym,
                                conf.name,
                                track.name,
                                conf.maxSubmissionsPerAuthor,
                                track.deadlineNotice,
                                conf.daysLeft
                              );
                            }}
                            className="action primary self-start sm:self-auto">
                            Submit to track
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
                    <span className="text-[10px] text-[#86868b] block">Registered author email</span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        inputMode="email"
                        value={selectedUserEmail}
                        aria-label="Registered author email"
                        placeholder="author@university.edu"
                        onChange={e => setSelectedUserEmail(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleAddCoAuthor();
                          }
                        }}
                        className="flex-1 rounded-lg border border-[#4d4d4d] bg-[#2d2d2d] text-white px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={lookingUp} onClick={handleAddCoAuthor}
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
                <PdfFileInput file={file} onChange={setFile} />
                {USE_PAPER_MOCK && <p>Paper submission is in demo mode. This file will not be uploaded.</p>}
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
                  disabled={isQuotaExceeded || saving || lookingUp}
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

