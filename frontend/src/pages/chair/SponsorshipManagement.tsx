import { useState } from "react";
import { Btn, Tag, Card, Table, Stat } from "@/components/ui";
import type {
  ConfSponsorshipPackage,
  ConfSponsorshipApplication,
} from "@/types/app";
import {
  defaultSponsorshipPackages,
  defaultSponsorshipApplications,
} from "@/data/mockData";

export interface SponsorshipsProps {
  conference?: string;
  packages?: ConfSponsorshipPackage[];
  setPackages?: React.Dispatch<React.SetStateAction<ConfSponsorshipPackage[]>>;
  applications?: ConfSponsorshipApplication[];
  setApplications?: React.Dispatch<React.SetStateAction<ConfSponsorshipApplication[]>>;
}

export const Sponsorships = ({
  conference = "SIGMOD 2026",
  packages: parentPackages,
  setPackages: parentSetPackages,
  applications: parentApplications,
  setApplications: parentSetApplications,
}: SponsorshipsProps) => {
  const [localPackages, setLocalPackages] = useState<ConfSponsorshipPackage[]>(defaultSponsorshipPackages);
  const [localApplications, setLocalApplications] = useState<ConfSponsorshipApplication[]>(defaultSponsorshipApplications);

  const packages = parentPackages || localPackages;
  const setPackages = parentSetPackages || setLocalPackages;

  const applications = parentApplications || localApplications;
  const setApplications = parentSetApplications || setLocalApplications;

  const [showAddModal, setShowAddModal] = useState(false);
  const [newTierName, setNewTierName] = useState("");
  const [newMinAmount, setNewMinAmount] = useState("");
  const [newBenefits, setNewBenefits] = useState("");
  const [newHasAwardNaming, setNewHasAwardNaming] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal state for Chair accepting offer and assigning candidate to a preferred track
  const [approvingApp, setApprovingApp] = useState<ConfSponsorshipApplication | null>(null);
  const [selectedAssignTrack, setSelectedAssignTrack] = useState<string>("");

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleOpenAssignModal = (app: ConfSponsorshipApplication) => {
    setApprovingApp(app);
    const initialTrack =
      app.assignedTrack ||
      (app.preferredTracks && app.preferredTracks.length > 0
        ? app.preferredTracks[0]
        : "Storage Systems");
    setSelectedAssignTrack(initialTrack);
  };

  const handleConfirmApproval = () => {
    if (!approvingApp || !selectedAssignTrack) return;

    setApplications((prev) =>
      prev.map((app) =>
        app.id === approvingApp.id
          ? {
              ...app,
              status: "Approved",
              assignedTrack: selectedAssignTrack,
              awardNamingCitation: app.hasAwardNamingRight
                ? `${app.company} Best Paper Award in ${selectedAssignTrack}`
                : app.awardNamingCitation,
            }
          : app
      )
    );

    showToast(
      `✓ Offer accepted! ${approvingApp.company} assigned to track "${selectedAssignTrack}".${
        approvingApp.hasAwardNamingRight
          ? ` Best Paper Award naming rights activated for ${selectedAssignTrack}.`
          : ""
      }`
    );
    setApprovingApp(null);
  };

  const handleReject = (appId: number) => {
    setApplications((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, status: "Rejected" } : app))
    );
    showToast("Sponsorship application rejected.");
  };

  const handleCreatePackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTierName || !newMinAmount) return;

    const newPkg: ConfSponsorshipPackage = {
      id: `pkg-${Date.now()}`,
      conference,
      tier: newTierName,
      minAmount: parseInt(newMinAmount, 10) || 5000,
      benefits: newBenefits || "Website logo, Proceedings mention, 1 attendee pass",
      spots: 5,
      confirmed: 0,
      hasAwardNamingRight: newHasAwardNaming,
      awardNaming: newHasAwardNaming
        ? "Official Naming Rights: 'Best Paper Award' for designated session"
        : "Standard tier (No award naming privilege)",
    };

    setPackages((prev) => [...prev, newPkg]);
    setNewTierName("");
    setNewMinAmount("");
    setNewBenefits("");
    setNewHasAwardNaming(false);
    setShowAddModal(false);
    showToast(
      `✓ Created package "${newPkg.tier}" (${newHasAwardNaming ? "With Award Naming Rights" : "Standard"}).`
    );
  };

  const totalRaised = applications
    .filter((a) => a.status === "Approved")
    .reduce((acc, curr) => acc + curr.amountPaid, 0);

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="p-4 rounded-xl border border-[#fcd386]/30 bg-[#fcd386]/10 text-xs text-[#fcd386] flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <span className="font-bold">✓</span>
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

      {/* Add Package Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={handleCreatePackage}
            className="relative w-full max-w-[520px] rounded-2xl border border-white/10 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-sm uppercase tracking-wider font-semibold text-[#f2e7d5]">
                  Create Sponsorship Package
                </h3>
                <p className="text-[11px] text-[#86868b]">Venue: {conference}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-[#86868b] hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5">
              <label className="block">
                <span className="block text-[11px] uppercase tracking-widest text-[#86868b] mb-1">
                  Package Tier Name
                </span>
                <input
                  required
                  placeholder="e.g. Platinum, Gold, Diamond, Tech Pioneer"
                  value={newTierName}
                  onChange={(e) => setNewTierName(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                />
              </label>

              <label className="block">
                <span className="block text-[11px] uppercase tracking-widest text-[#86868b] mb-1">
                  Minimum Contribution ($ USD)
                </span>
                <input
                  required
                  type="number"
                  min={1000}
                  step={500}
                  placeholder="e.g. 25000"
                  value={newMinAmount}
                  onChange={(e) => setNewMinAmount(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386] font-mono"
                />
              </label>

              <label className="block">
                <span className="block text-[11px] uppercase tracking-widest text-[#86868b] mb-1">
                  Package Benefits & Deliverables
                </span>
                <textarea
                  rows={3}
                  placeholder="e.g. Keynote acknowledgment, VIP booth space, complimentary attendee passes..."
                  value={newBenefits}
                  onChange={(e) => setNewBenefits(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                />
              </label>

              {/* Requirement 1: Interactive option to grant Best Paper Award naming rights */}
              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] cursor-pointer transition">
                <input
                  type="checkbox"
                  checked={newHasAwardNaming}
                  onChange={(e) => setNewHasAwardNaming(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-white/20 bg-black/40 text-[#fcd386] focus:ring-[#fcd386] cursor-pointer accent-[#fcd386]"
                />
                <div className="space-y-0.5 flex-1">
                  <div className="text-sm font-medium text-[#f2e7d5] flex items-center gap-1.5">
                    <span>🏆</span>
                    <span>Includes the Right to Name the Best Paper Award</span>
                  </div>
                  <div className="text-xs text-[#86868b] leading-relaxed">
                    When checked, this package grants the corporate sponsor the privilege of naming and funding the Best Paper Award for a session/track upon Chair approval.
                  </div>
                </div>
              </label>
            </div>

            <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
              <Btn onClick={() => setShowAddModal(false)}>Cancel</Btn>
              <button
                type="submit"
                className="px-4 py-2 text-sm rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold cursor-pointer hover:opacity-90 transition shadow-sm"
              >
                + Save Package
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Top Stats */}
      <div className="grid sm:grid-cols-4 gap-4">
        <Stat
          k="Confirmed Sponsorship"
          v={`$${(totalRaised / 1000).toFixed(0)}k`}
          s="Treasury intake"
        />
        <Stat
          k="Funding Progress"
          v={`${Math.min(100, Math.round((totalRaised / 60000) * 100))}%`}
          s="Covers conference awards"
        />
        <Stat k="Active Packages" v={`${packages.length}`} s="Tier offerings" />
        <Stat
          k="Pending Applications"
          v={`${applications.filter((a) => a.status === "Pending").length}`}
          s="Awaiting chair review"
        />
      </div>

      {/* Section 1: Sponsorship Packages */}
      <Card
        title="Sponsorship Packages & Tiers"
        action={
          <Btn solid onClick={() => setShowAddModal(true)}>
            + New Package
          </Btn>
        }
      >
        <p className="text-xs text-[#86868b] mb-4">
          Corporate packages define the minimum donation amount, deliverables, and award naming privileges provided to sponsors.
        </p>

        <Table
          head={["Tier", "Minimum Fee", "Benefits & Deliverables", "Award Naming Rights", "Spots Confirmed"]}
          rows={packages.map((pkg) => [
            <Tag dark={pkg.tier === "Platinum" || pkg.tier === "Gold"}>{pkg.tier}</Tag>,
            <span className="font-semibold text-sm text-[#f2e7d5]">
              ${pkg.minAmount.toLocaleString()}
            </span>,
            <span className="text-xs text-[#a0a0a5] max-w-md block">{pkg.benefits}</span>,
            pkg.hasAwardNamingRight ? (
              <span className="text-[11px] px-2.5 py-1 rounded-md bg-[#fcd386]/10 text-[#fcd386] border border-[#fcd386]/30 font-semibold flex items-center gap-1.5 w-fit">
                <span>🏆</span>
                <span>Award Naming Rights</span>
              </span>
            ) : (
              <span className="text-[11px] px-2 py-0.5 rounded bg-white/5 text-[#86868b]">
                Standard Tier
              </span>
            ),
            <span className="text-xs text-[#86868b]">
              {pkg.confirmed} / {pkg.spots} filled
            </span>,
          ])}
        />
      </Card>

      {/* Section 2: Sponsorship Applications & Approvals */}
      <Card
        title="Sponsorship Applications & Approvals"
        action={<Tag dark>{applications.length} Applications</Tag>}
      >
        <p className="text-xs text-[#86868b] mb-4">
          Review corporate sponsor applications and target track preferences. Approving an award-naming sponsor dynamically links their corporate brand to that session's Best Paper Award.
        </p>

        <Table
          head={[
            "Company",
            "Requested Tier",
            "Amount Paid / Offered",
            "Preferred Tracks",
            "Assigned Track",
            "Award Naming Privilege",
            "Status",
            "Action",
          ]}
          rows={applications.map((app) => {
            const pkg = packages.find((p) => p.tier === app.tier);
            const isBelowMin = pkg && app.amountPaid < pkg.minAmount;

            return [
              <div>
                <div className="font-medium text-sm text-[#f2e7d5]">{app.company}</div>
                <div className="text-[11px] text-[#86868b]">{app.notes}</div>
              </div>,
              <Tag dark={app.tier === "Gold" || app.tier === "Platinum"}>{app.tier}</Tag>,
              <div>
                <span
                  className={`font-semibold text-sm ${isBelowMin ? "text-[#e35d5b]" : "text-[#fcd386]"}`}
                >
                  ${app.amountPaid.toLocaleString()}
                </span>
                {isBelowMin && (
                  <div className="text-[10px] text-[#e35d5b]">
                    Min required: ${pkg.minAmount.toLocaleString()}
                  </div>
                )}
              </div>,
              <div className="flex flex-wrap gap-1">
                {app.preferredTracks && app.preferredTracks.length > 0 ? (
                  app.preferredTracks.map((t) => (
                    <Tag key={t} dark>
                      {t}
                    </Tag>
                  ))
                ) : (
                  <span className="text-xs text-[#86868b]">General / All</span>
                )}
              </div>,
              app.status === "Approved" && app.assignedTrack ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/30 flex items-center gap-1">
                    <span>🎯</span>
                    <span>{app.assignedTrack}</span>
                  </span>
                </div>
              ) : (
                <span className="text-xs text-[#86868b] italic">Pending assignment</span>
              ),
              app.hasAwardNamingRight ? (
                <div className="text-xs text-[#fcd386] font-medium flex items-center gap-1.5">
                  <span>🏆</span>
                  <span className="truncate max-w-[200px]" title={`${app.company} Best Paper Award in ${app.assignedTrack || "Pending"}`}>
                    {app.company} Best Paper Award {app.assignedTrack ? `in ${app.assignedTrack}` : "(Pending Track)"}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-[#86868b]">Track Co-Sponsor (No Naming Rights)</span>
              ),
              <Tag dark={app.status === "Approved"}>{app.status}</Tag>,
              <div className="flex items-center gap-2">
                {app.status === "Approved" ? (
                  <>
                    <span className="text-xs text-emerald-400 font-semibold">✓ Accepted</span>
                    <button
                      type="button"
                      onClick={() => handleOpenAssignModal(app)}
                      className="text-[11px] text-[#86868b] hover:text-[#fcd386] underline cursor-pointer transition"
                    >
                      Reassign
                    </button>
                  </>
                ) : (
                  <>
                    <Btn solid onClick={() => handleOpenAssignModal(app)}>
                      Accept Offer
                    </Btn>
                    <Btn onClick={() => handleReject(app.id)}>Reject</Btn>
                  </>
                )}
              </div>,
            ];
          })}
        />
      </Card>

      {/* ACCEPT SPONSORSHIP OFFER & ASSIGN TRACK MODAL */}
      {approvingApp && (() => {
        const isCandidateNaming = approvingApp.hasAwardNamingRight;
        const isSelectedTrackBlocked = isCandidateNaming && applications.some(
          (a) =>
            a.id !== approvingApp.id &&
            a.status === "Approved" &&
            a.hasAwardNamingRight &&
            a.assignedTrack?.toLowerCase() === selectedAssignTrack.toLowerCase()
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div className="relative w-full max-w-[580px] rounded-2xl border border-white/15 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-white/10 pb-4">
                <div>
                  <div className="text-[10px] tracking-widest uppercase text-[#fcd386] font-semibold mb-1">
                    Chair Decision · Sponsor Track Allocation
                  </div>
                  <h3 className="text-xl font-medium text-[#f2e7d5]">
                    Accept Offer: {approvingApp.company}
                  </h3>
                  <p className="text-xs text-[#86868b] mt-0.5">
                    {approvingApp.tier} Tier · ${approvingApp.amountPaid.toLocaleString()} USD ·{" "}
                    {isCandidateNaming ? "🏆 Package Includes Award Naming Rights" : "🤝 Standard Co-Sponsor"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setApprovingApp(null)}
                  className="text-sm text-[#86868b] hover:text-[#f2e7d5] cursor-pointer p-1 rounded-lg hover:bg-white/5"
                >
                  ✕
                </button>
              </div>

              {/* Policy Rule Reminder */}
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-[#86868b] flex items-center gap-2">
                <span className="text-[#fcd386] text-sm">ℹ</span>
                <span>
                  <strong>Policy:</strong> A track can have multiple sponsors, but <span className="text-[#fcd386] font-medium">only one sponsor can acquire naming rights</span> for that track's Best Paper Award.
                </span>
              </div>

              {/* Candidate Preferred Tracks Info */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#f2e7d5] font-semibold mb-1">
                    Assign to Candidate's Preferred Track
                  </label>
                  <p className="text-xs text-[#86868b] leading-relaxed">
                    Select one of the preferred tracks requested by {approvingApp.company}:
                  </p>
                </div>

                {/* Track selection options */}
                <div className="space-y-2 pt-1 max-h-[260px] overflow-y-auto">
                  {((approvingApp.preferredTracks && approvingApp.preferredTracks.length > 0)
                    ? approvingApp.preferredTracks
                    : [
                        "Storage Systems",
                        "Query Processing",
                        "Data Mining",
                        "Distributed Systems",
                        "Database Systems",
                        "Artificial Intelligence",
                      ]
                  ).map((trk) => {
                    const isSelected = selectedAssignTrack === trk;
                    // Find all approved sponsors on this track
                    const trackSponsors = applications.filter(
                      (a) =>
                        a.id !== approvingApp.id &&
                        a.status === "Approved" &&
                        a.assignedTrack?.toLowerCase() === trk.toLowerCase()
                    );
                    const existingNaming = trackSponsors.find((a) => a.hasAwardNamingRight);
                    const existingCoSponsors = trackSponsors.filter((a) => !a.hasAwardNamingRight);

                    // If candidate has naming rights and track already has naming sponsor, blocked!
                    const isBlocked = isCandidateNaming && !!existingNaming;

                    return (
                      <div
                        key={trk}
                        onClick={() => {
                          if (!isBlocked) {
                            setSelectedAssignTrack(trk);
                          }
                        }}
                        className={`p-3.5 rounded-xl border transition ${
                          isBlocked
                            ? "opacity-60 bg-red-500/[0.04] border-red-500/20 cursor-not-allowed"
                            : isSelected
                            ? "bg-[#fcd386]/10 border-[#fcd386] text-[#f2e7d5] cursor-pointer"
                            : "bg-white/[0.02] border-white/10 hover:border-white/20 text-[#86868b] hover:text-[#f2e7d5] cursor-pointer"
                        } flex items-center justify-between gap-3`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                              isBlocked
                                ? "border-red-400/50 bg-red-500/10"
                                : isSelected
                                ? "border-[#fcd386] bg-[#fcd386]"
                                : "border-white/30 bg-transparent"
                            }`}
                          >
                            {isSelected && !isBlocked && <span className="w-1.5 h-1.5 rounded-full bg-[#1d1d1f]" />}
                            {isBlocked && <span className="text-[10px] text-red-400">✕</span>}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className={`text-sm font-medium ${isSelected && !isBlocked ? "text-[#fcd386]" : ""}`}>
                                {trk}
                              </span>
                              {trackSponsors.length > 0 && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-[#86868b]">
                                  {trackSponsors.length} Active Sponsor{trackSponsors.length > 1 ? "s" : ""}
                                </span>
                              )}
                            </div>
                            {isBlocked ? (
                              <div className="text-[11px] text-red-400 mt-0.5">
                                ⛔ Naming rights already acquired by <strong className="text-red-300">{existingNaming.company}</strong>. Only 1 sponsor can hold naming rights per track.
                              </div>
                            ) : isCandidateNaming ? (
                              <div className="text-[11px] text-emerald-400 mt-0.5">
                                ✓ Naming rights available — Award will be named directly: <strong className="text-[#fcd386]">"{approvingApp.company} Best Paper Award in {trk}"</strong>
                              </div>
                            ) : (
                              <div className="text-[11px] text-emerald-400/90 mt-0.5">
                                ✓ Open for track co-sponsorship {existingNaming && `(Naming rights held by ${existingNaming.company})`}
                              </div>
                            )}
                            {existingCoSponsors.length > 0 && (
                              <div className="text-[10px] text-[#86868b] mt-0.5">
                                Current co-sponsors: {existingCoSponsors.map((s) => s.company).join(", ")}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0">
                          {isBlocked ? (
                            <span className="text-[10px] font-semibold text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/30">
                              Naming Taken
                            </span>
                          ) : isSelected ? (
                            <span className="text-[11px] font-semibold text-[#fcd386] bg-[#fcd386]/10 px-2 py-0.5 rounded border border-[#fcd386]/30">
                              Selected
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Direct Award Naming Display (No manual naming text field) */}
              {isCandidateNaming && selectedAssignTrack && !isSelectedTrackBlocked && (
                <div className="p-3.5 rounded-xl border border-[#fcd386]/30 bg-[#fcd386]/10 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#fcd386]">
                    <span>🏆</span>
                    <span>Direct Award Name Integration</span>
                  </div>
                  <div className="text-xs text-[#f2e7d5]/90 leading-relaxed">
                    {approvingApp.company} will acquire the exclusive naming rights for <span className="font-semibold text-white">{selectedAssignTrack}</span>. The award name is directly set using the company's name:
                  </div>
                  <div className="text-xs font-semibold text-[#fcd386] bg-black/40 px-3 py-2 rounded-lg border border-[#fcd386]/20 font-mono">
                    "{approvingApp.company} Best Paper Award in {selectedAssignTrack}"
                  </div>
                </div>
              )}

              {!isCandidateNaming && selectedAssignTrack && (
                <div className="p-3 rounded-xl border border-white/10 bg-white/[0.02] text-xs text-[#86868b] leading-relaxed">
                  {approvingApp.company} will be assigned as a co-sponsor for <span className="text-[#f2e7d5] font-medium">{selectedAssignTrack}</span>. (Tracks can have multiple co-sponsors).
                </div>
              )}

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setApprovingApp(null)}
                  className="px-4 py-2 text-xs rounded-xl hover:bg-white/5 cursor-pointer text-[#86868b]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!selectedAssignTrack || isSelectedTrackBlocked}
                  onClick={handleConfirmApproval}
                  className="px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#fcd386] text-[#1d1d1f] hover:opacity-90 cursor-pointer transition shadow disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isSelectedTrackBlocked
                    ? `Naming Taken on ${selectedAssignTrack}`
                    : `Accept Offer & Assign to ${selectedAssignTrack || "Track"}`}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
