import React, { useState } from "react";

export interface ResearchArea {
  id: string;
  name: string;
  description: string;
  activeConferencesCount: number;
  totalSubmissionsCount: number;
}

export interface ConferenceCreationRequest {
  id: string;
  acronym: string;
  title: string;
  requestedBy: {
    name: string;
    email: string;
    affiliation: string;
  };
  city: string;
  country: string;
  dates: string;
  researchArea: string;
  tracks: string[];
  maxSubmissionsPerAuthor: number;
  maxReviewerWorkload: number;
  status: "Pending Approval" | "Approved" | "Rejected";
  submittedAt: string;
}

export const initialResearchAreas: ResearchArea[] = [
  {
    id: "ra-1",
    name: "Database & Storage Systems",
    description: "Transaction processing, indexing structures, disk and NVRAM storage engines, column stores",
    activeConferencesCount: 2,
    totalSubmissionsCount: 420,
  },
  {
    id: "ra-2",
    name: "Machine Learning & Databases",
    description: "Learned database components, autonomous index tuning, ML model inference inside engines",
    activeConferencesCount: 3,
    totalSubmissionsCount: 310,
  },
  {
    id: "ra-3",
    name: "Data Mining & Analytics",
    description: "Scalable graph analytics, pattern discovery, clustering, time-series forecasting",
    activeConferencesCount: 2,
    totalSubmissionsCount: 265,
  },
  {
    id: "ra-4",
    name: "Distributed & Cloud Systems",
    description: "Consensus protocols, serverless databases, geo-replication, fault tolerance",
    activeConferencesCount: 1,
    totalSubmissionsCount: 190,
  },
];

export const initialConferenceRequests: ConferenceCreationRequest[] = [
  {
    id: "req-1",
    acronym: "PODS 2026",
    title: "ACM Symposium on Principles of Database Systems",
    requestedBy: {
      name: "Prof. Dan Suciu",
      email: "suciu@cs.washington.edu",
      affiliation: "University of Washington",
    },
    city: "San Francisco",
    country: "United States",
    dates: "July 12–16, 2026",
    researchArea: "Database & Storage Systems",
    tracks: ["Database Theory", "Query Complexity", "Logic & Finite Model Theory"],
    maxSubmissionsPerAuthor: 4,
    maxReviewerWorkload: 6,
    status: "Pending Approval",
    submittedAt: "Yesterday, 18:40",
  },
  {
    id: "req-2",
    acronym: "EDBT 2026",
    title: "International Conference on Extending Database Technology",
    requestedBy: {
      name: "Prof. Anastasia Ailamaki",
      email: "anastasia.ailamaki@epfl.ch",
      affiliation: "EPFL Switzerland",
    },
    city: "Rome",
    country: "Italy",
    dates: "Sept 20–24, 2026",
    researchArea: "Database & Storage Systems",
    tracks: ["Hardware Acceleration", "Graph Analytics", "Real-Time Systems"],
    maxSubmissionsPerAuthor: 3,
    maxReviewerWorkload: 5,
    status: "Pending Approval",
    submittedAt: "3 days ago",
  },
];

export interface AdminResearchAreasProps {
  mode?: "areas" | "requests";
}

export const AdminResearchAreas: React.FC<AdminResearchAreasProps> = ({ mode = "areas" }) => {
  const [areas, setAreas] = useState<ResearchArea[]>(initialResearchAreas);
  const [requests, setRequests] = useState<ConferenceCreationRequest[]>(initialConferenceRequests);

  // New Research Area Form State
  const [showAddArea, setShowAddArea] = useState(false);
  const [newAreaName, setNewAreaName] = useState("");
  const [newAreaDesc, setNewAreaDesc] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleCreateArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAreaName.trim()) {
      showNotification("Please provide a research area name.");
      return;
    }
    const newArea: ResearchArea = {
      id: `ra-${Date.now()}`,
      name: newAreaName.trim(),
      description: newAreaDesc.trim() || "No description provided.",
      activeConferencesCount: 0,
      totalSubmissionsCount: 0,
    };
    setAreas([...areas, newArea]);
    setNewAreaName("");
    setNewAreaDesc("");
    setShowAddArea(false);
    showNotification(`✓ New research area "${newArea.name}" added to directory.`);
  };

  const handleApproveRequest = (reqId: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: "Approved" } : r))
    );
    showNotification("✓ Conference creation request approved! Venue is now active.");
  };

  const handleRejectRequest = (reqId: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: "Rejected" } : r))
    );
    showNotification("✕ Conference creation request rejected.");
  };

  const pendingRequestsCount = requests.filter((r) => r.status === "Pending Approval").length;

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="p-4 rounded-xl border border-[#fcd386]/30 bg-[#fcd386]/10 text-xs text-[#fcd386] flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">✓</span>
            <span>{toastMsg}</span>
          </div>
          <button
            onClick={() => setToastMsg(null)}
            className="cursor-pointer font-bold ml-4 hover:opacity-80"
          >
            ✕
          </button>
        </div>
      )}

      {/* VIEW 1: RESEARCH AREAS */}
      {mode === "areas" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div>
              <h3 className="text-sm font-semibold text-[#f2e7d5]">
                Platform Research Taxonomies ({areas.length} Areas)
              </h3>
              <p className="text-xs text-[#86868b] mt-0.5">
                Define and manage research categories for tracks and paper submissions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddArea(!showAddArea)}
              className="px-3.5 py-1.5 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90 transition shadow-sm self-start sm:self-auto"
            >
              {showAddArea ? "Cancel" : "+ Add Research Area"}
            </button>
          </div>

          {/* Add Area Form */}
          {showAddArea && (
            <form
              onSubmit={handleCreateArea}
              className="p-4 sm:p-5 rounded-xl border border-white/15 bg-white/[0.03] space-y-3"
            >
              <div className="text-xs font-semibold text-[#f2e7d5]">Define New Research Area</div>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">
                    Area Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Information Retrieval & Neural Search"
                    value={newAreaName}
                    onChange={(e) => setNewAreaName(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-[#86868b] block mb-1">
                    Scope & Topics
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dense retrieval, reranking, hybrid search, embedding stores"
                    value={newAreaDesc}
                    onChange={(e) => setNewAreaDesc(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddArea(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-white/10 text-xs text-[#86868b] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#fcd386] text-[#1d1d1f] text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  Save Research Area
                </button>
              </div>
            </form>
          )}

          {/* Areas Grid */}
          <div className="grid sm:grid-cols-2 gap-4">
            {areas.map((area) => (
              <div
                key={area.id}
                className="p-4 rounded-xl border border-white/10 bg-white/[0.02] space-y-2 hover:border-white/20 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium text-sm text-[#f2e7d5]">{area.name}</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[#fcd386]">
                    {area.id}
                  </span>
                </div>
                <p className="text-xs text-[#86868b] leading-relaxed">{area.description}</p>
                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-[#86868b]">
                  <span>Active Venues: <strong className="text-[#f2e7d5]">{area.activeConferencesCount}</strong></span>
                  <span>Manuscripts: <strong className="text-[#fcd386]">{area.totalSubmissionsCount}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 2: CONFERENCE CHARTER REQUESTS */}
      {mode === "requests" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div>
              <h3 className="text-sm font-semibold text-[#f2e7d5]">
                Conference Approval Queue
              </h3>
              <p className="text-xs text-[#86868b] mt-0.5">
                Review and approve or reject formal conference creation requests submitted by program chairs.
              </p>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-[#fcd386] border border-amber-500/30">
                {pendingRequestsCount} Pending Decisions
              </span>
            </div>
          </div>

          <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
            {requests.map((req) => (
              <div key={req.id} className="p-5 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#fcd386]/10 text-[#fcd386] border border-[#fcd386]/20 font-bold">
                        {req.acronym}
                      </span>
                      <h4 className="font-medium text-sm text-[#f2e7d5]">{req.title}</h4>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded border font-medium ${
                          req.status === "Approved"
                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                            : req.status === "Rejected"
                            ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                            : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                        }`}
                      >
                        ● {req.status}
                      </span>
                    </div>

                    <div className="text-xs text-[#86868b] flex flex-wrap items-center gap-3 pt-0.5">
                      <span>
                        Applicant: <strong className="text-[#f2e7d5]">{req.requestedBy.name}</strong> ({req.requestedBy.affiliation})
                      </span>
                      <span>·</span>
                      <span>Location: {req.city}, {req.country}</span>
                      <span>·</span>
                      <span>Dates: {req.dates}</span>
                      <span>·</span>
                      <span className="text-[#fcd386]">Area: {req.researchArea}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-[#86868b]">Proposed Tracks:</span>
                      {req.tracks.map((t) => (
                        <span key={t} className="px-2 py-0.5 rounded bg-black/30 border border-white/5 text-[11px] text-[#f2e7d5]">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  {req.status === "Pending Approval" ? (
                    <div className="flex items-center gap-2 shrink-0 self-start lg:self-auto">
                      <button
                        type="button"
                        onClick={() => handleRejectRequest(req.id)}
                        className="px-3.5 py-1.5 rounded-xl border border-white/10 text-xs text-[#86868b] hover:text-white hover:bg-white/5 cursor-pointer transition"
                      >
                        Reject Request
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproveRequest(req.id)}
                        className="px-4 py-1.5 rounded-xl bg-emerald-500 text-black font-semibold text-xs hover:bg-emerald-400 cursor-pointer transition shadow-sm"
                      >
                        ✓ Approve Conference
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-[#86868b] shrink-0">
                      Decided: {req.status}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminResearchAreas;

