import { useCallback, useEffect, useState } from "react";
import { USE_MOCK } from "@/api/client";
import { sponsorshipApi } from "@/api/sponsorshipApi";
import type { ConfSponsorshipApplication } from "@/types/app";

import type {
  PackageCatalogDto,
  SponsorPortfolioSummaryDto,
  SponsorshipOverviewDto,
  TrackOptionDto,
} from "@/types/sponsorship";

export interface SponsorPortalProps {
  tab: "apply" | "my_sponsorships";
  onTabChange: (tab: "apply" | "my_sponsorships") => void;
  companyName: string;
  sharedApplications?: ConfSponsorshipApplication[];
  onAddApplication?: (app: ConfSponsorshipApplication) => void;
}

const EMPTY_SUMMARY: SponsorPortfolioSummaryDto = {
  totalPledged: 0,
  approvedPackages: 0,
  pendingDecisions: 0,
  confirmedBooths: 0,
};

export const SponsorPortal = ({
                                tab,
                                onTabChange,
                                companyName,
                                onAddApplication,
                              }: SponsorPortalProps) => {
  const [activeCompanyName, setActiveCompanyName] = useState(companyName);

  useEffect(() => {
    if (companyName) {
      setActiveCompanyName(companyName);
    }
  }, [companyName]);

  const [packages, setPackages] = useState<PackageCatalogDto[]>([]);
  const [myApplications, setMyApplications] = useState<SponsorshipOverviewDto[]>([]);
  const [summary, setSummary] = useState<SponsorPortfolioSummaryDto>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(false);

  const [selectedConference, setSelectedConference] = useState<string>("All");
  const [selectedPackage, setSelectedPackage] = useState<PackageCatalogDto | null>(null);
  const [packageTracks, setPackageTracks] = useState<TrackOptionDto[]>([]);
  const [loadingTracks, setLoadingTracks] = useState(false);
  const [showFloorplanModal, setShowFloorplanModal] = useState(false);

  // Feedback banners
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  // Application form state inside modal
  const [applicantRep, setApplicantRep] = useState("");
  const [applicantEmail, setApplicantEmail] = useState("");
  const [pledgedAmount, setPledgedAmount] = useState<number>(35000);
  const [selectedTrackIds, setSelectedTrackIds] = useState<number[]>([]);
  const [boothNotes, setBoothNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [appSubmitted, setAppSubmitted] = useState(false);

  const showToast = (msg: string) => {
    setErrorMsg(null);
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const loadData = useCallback(async () => {
    if (USE_MOCK) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const [pkgList, portfolio, profile] = await Promise.all([
        sponsorshipApi.getCatalogPackages(),
        sponsorshipApi.getMyPortfolio(),
        sponsorshipApi.getSponsorProfile().catch(() => null),
      ]);
      setPackages(pkgList);
      setMyApplications(portfolio.applications);
      setSummary(portfolio.summary);

      if (profile) {
        setActiveCompanyName(profile.name);

        if (profile.emails.length > 0) {
          setApplicantEmail(profile.emails[0]);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load sponsorship data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleOpenPackageDetails = async (pkg: PackageCatalogDto) => {
    setSelectedPackage(pkg);
    setPledgedAmount(Number(pkg.packageCost));
    setSelectedTrackIds([]);
    setPackageTracks([]);
    setModalError(null);
    setAppSubmitted(false);

    if (USE_MOCK) return;

    setLoadingTracks(true);
    try {
      const tracks = await sponsorshipApi.getPackageTracks(pkg.packageId);
      setPackageTracks(tracks);
      const firstOpen = tracks.find((t) => !(pkg.hasNamingRights && t.namingTaken)) ?? tracks[0];

      if (firstOpen) {
        setSelectedTrackIds([firstOpen.trackId]);
      }
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Failed to load conference tracks");
    } finally {
      setLoadingTracks(false);
    }
  };

  const toggleTrackId = (trackId: number) => {
    setSelectedTrackIds((prev) => {
      if (prev.includes(trackId)) {

        if (prev.length === 1) return prev; // Keep at least one selected
        return prev.filter((id) => id !== trackId);
      }
      return [...prev, trackId];
    });
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPackage) return;

    setSubmitting(true);
    setModalError(null);
    try {
      const created = await sponsorshipApi.submitSponsorshipDto({
        packageId: selectedPackage.packageId,
        offeredAmount: pledgedAmount,
        contactName: applicantRep.trim(),
        contactEmail: applicantEmail.trim(),
        notes: boothNotes.trim() || undefined,
        preferredTrackIds: selectedTrackIds,
      });

      if (onAddApplication) {
        onAddApplication({
          id: created.sponsorshipId,
          company: created.sponsorName,
          conference: created.conferenceName,
          tier: created.packageType,
          amountPaid: Number(created.offeredAmount),
          contact: created.contactEmail || applicantEmail,
          status: created.status,
          date: created.contractDate,
          notes: created.notes || "",
          preferredTracks: created.preferredTracks,
          hasAwardNamingRight: created.hasNamingRights,
        });
      }

      setAppSubmitted(true);
      await loadData();
      showToast(
          `Application for ${created.packageType} (${created.conferenceName}) submitted to Chair!`,
      );
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Failed to submit application");
    } finally {
      setSubmitting(false);
    }
  };

  const conferenceNames = ["All", ...Array.from(new Set(packages.map((p) => p.conferenceName)))];

  const filteredPackages = packages.filter((pkg) => {
    if (selectedConference === "All") return true;
    return pkg.conferenceName === selectedConference;
  });

  const getTierBadgeStyle = (tier: string) => {
    switch (tier) {
      case "Platinum":
        return "bg-gradient-to-r from-slate-200 to-indigo-200 text-slate-900 border-white/40 shadow-sm font-semibold";
      case "Titanium Premier":
      case "Diamond":
        return "bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 border-cyan-300 font-semibold";
      case "Gold":
      case "Gold Executive":
        return "bg-[#fcd386] text-[#1d1d1f] font-semibold border-[#fcd386]/50";
      case "Silver":
        return "bg-slate-300 text-slate-900 font-semibold border-slate-200";
      case "Bronze":
        return "bg-amber-700/80 text-amber-100 font-medium border-amber-600/50";
      default:
        return "bg-white/10 text-white";
    }
  };

  return (
      <div className="space-y-6">
        {/* Success Toast */}
        {toastMsg && (
            <div className="p-4 rounded-xl border border-[#fcd386]/40 bg-[#fcd386]/10 text-xs text-[#fcd386] flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-2">
                <span>✨</span>
                <span className="font-medium">{toastMsg}</span>
              </div>
              <button
                  type="button"
                  onClick={() => setToastMsg(null)}
                  className="cursor-pointer font-bold ml-4 hover:opacity-80"
              >
                ✕
              </button>
            </div>
        )}

        {/* Page-level Error Banner */}
        {errorMsg && (
            <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-300 flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-2">
                <span className="font-bold">⛔</span>
                <span>{errorMsg}</span>
              </div>
              <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="cursor-pointer font-bold ml-4"
              >
                ✕
              </button>
            </div>
        )}

        {/* VIEW: APPLY (Package Catalog) */}
        {tab === "apply" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <div className="text-xs tracking-widest uppercase mb-1.5 text-[#fcd386]">
                    Chair-Created Packages · Live PackageCatalog View
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#f2e7d5]">
                    Apply for Sponsorship Packages
                  </h1>
                  <p className="text-xs text-[#86868b] mt-1 max-w-2xl leading-relaxed">
                    Explore live sponsorship packages created by conference chairs. Click any package
                    below to inspect included benefits, check open track availability, and submit your
                    pledge as <span className="text-[#f2e7d5] font-medium">{activeCompanyName}</span>.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-[#86868b]">Conference:</span>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
                    {conferenceNames.map((conf) => (
                        <button
                            key={conf}
                            type="button"
                            onClick={() => setSelectedConference(conf)}
                            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                                selectedConference === conf
                                    ? "bg-[#fcd386] text-[#1d1d1f] font-semibold shadow-sm"
                                    : "text-[#86868b] hover:text-[#f2e7d5] hover:bg-white/5"
                            }`}
                        >
                          {conf}
                        </button>
                    ))}
                  </div>
                </div>
              </div>

              {loading ? (
                  <div className="p-8 text-center text-xs text-[#86868b] rounded-2xl border border-white/10 bg-white/[0.02]">
                    Loading sponsorship packages from database...
                  </div>
              ) : filteredPackages.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#86868b] rounded-2xl border border-white/10 bg-white/[0.02]">
                    No active sponsorship packages available.
                  </div>
              ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredPackages.map((pkg) => {
                      const benefitList = pkg.benefits
                          ? pkg.benefits.split(",").map((b) => b.trim()).filter(Boolean)
                          : [];

                      return (
                          <div
                              key={pkg.packageId}
                              onClick={() => void handleOpenPackageDetails(pkg)}
                              className="group relative rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] p-5 sm:p-6 transition cursor-pointer flex flex-col justify-between hover:border-white/20 hover:shadow-xl"
                          >
                            <div className="space-y-3">
                              {/* Top line: Conference & Live Spots */}
                              <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[#f2e7d5] font-medium">
                          {pkg.conferenceName}
                        </span>
                                <span className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                  {pkg.spotsRemaining !== null
                                      ? `${pkg.spotsRemaining} naming track${pkg.spotsRemaining === 1 ? "" : "s"} left`
                                      : "Open for applications"}
                        </span>
                              </div>

                              {/* Tier Title & Min Pledge */}
                              <div className="flex items-start justify-between gap-4 pt-1">
                                <div>
                                  <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                            <span
                                className={`inline-block text-[11px] px-2.5 py-0.5 rounded-full border ${getTierBadgeStyle(
                                    pkg.packageType,
                                )}`}
                            >
                              {pkg.packageType} Tier
                            </span>
                                    {pkg.hasNamingRights && (
                                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-[#fcd386]/10 text-[#fcd386] border border-[#fcd386]/30 font-medium">
                                🏆 Award Naming Rights
                              </span>
                                    )}
                                  </div>
                                  <h3 className="text-xl font-medium text-[#f2e7d5] group-hover:text-[#fcd386] transition">
                                    {pkg.packageType} Sponsorship
                                  </h3>
                                  <p className="text-[11px] text-[#86868b] mt-0.5">
                                    {pkg.startDate} → {pkg.endDate} · {pkg.approvedSponsors} approved sponsor
                                    {pkg.approvedSponsors === 1 ? "" : "s"}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <div className="text-2xl font-bold text-[#fcd386]">
                                    ${Number(pkg.packageCost).toLocaleString()}
                                  </div>
                                  <div className="text-[10px] text-[#86868b] uppercase tracking-wider">
                                    Min. Pledge
                                  </div>
                                </div>
                              </div>

                              <p className="text-xs text-[#86868b] leading-relaxed pt-1 line-clamp-2">
                                {pkg.description || "Conference sponsorship package."}
                              </p>

                              {/* Included Benefits from SQL GROUP_CONCAT */}
                              {benefitList.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {benefitList.map((b) => (
                                        <span
                                            key={b}
                                            className="text-[10px] px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/10 text-[#f2e7d5]/85"
                                        >
                              ✓ {b}
                            </span>
                                    ))}
                                  </div>
                              )}
                            </div>

                            <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-[#86868b]">
                        {pkg.hasNamingRights ? "Includes Best Paper Award Naming" : "Track Co-Sponsorship"}
                      </span>
                              <span className="font-semibold text-[#fcd386] group-hover:translate-x-0.5 transition flex items-center gap-1">
                        Inspect Details & Apply <span>→</span>
                      </span>
                            </div>
                          </div>
                      );
                    })}
                  </div>
              )}
            </div>
        )}

        {/* VIEW: MY SPONSORSHIPS TAB */}
        {tab === "my_sponsorships" && (
            <div className="space-y-6">
              <div className="border-b border-white/10 pb-5">
                <div className="text-xs tracking-widest uppercase mb-1.5 text-[#fcd386]">
                  Corporate Portfolio · {activeCompanyName}
                </div>
                <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#f2e7d5]">
                  My Sponsorships
                </h1>
                <p className="text-xs text-[#86868b] mt-1 max-w-2xl leading-relaxed">
                  Live conference sponsorships, chair approval decisions, assigned tracks, and derived
                  award naming citations from the SponsorshipOverview SQL view.
                </p>
              </div>

              {/* Metrics summary cards from SQL aggregation */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
                  <div className="text-[11px] text-[#86868b] uppercase tracking-wider">
                    Total Pledged
                  </div>
                  <div className="text-xl font-bold text-[#fcd386] mt-1">
                    ${Number(summary.totalPledged).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-[#86868b] mt-0.5">Active & pending offers</div>
                </div>
                <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
                  <div className="text-[11px] text-[#86868b] uppercase tracking-wider">
                    Approved Packages
                  </div>
                  <div className="text-xl font-bold text-emerald-400 mt-1">
                    {summary.approvedPackages} Active
                  </div>
                  <div className="text-[10px] text-[#86868b] mt-0.5">Chair confirmed</div>
                </div>
                <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
                  <div className="text-[11px] text-[#86868b] uppercase tracking-wider">
                    Pending Decisions
                  </div>
                  <div className="text-xl font-bold text-amber-400 mt-1">
                    {summary.pendingDecisions} Awaiting
                  </div>
                  <div className="text-[10px] text-[#86868b] mt-0.5">Under chair evaluation</div>
                </div>
                <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
                  <div className="text-[11px] text-[#86868b] uppercase tracking-wider">
                    Exhibition Booths
                  </div>
                  <div className="text-xl font-bold text-[#f2e7d5] mt-1">
                    {summary.confirmedBooths} Confirmed
                  </div>
                  <div className="text-[10px] text-[#86868b] mt-0.5">Approved packages w/ booth</div>
                </div>
              </div>

              {/* Sponsorship applications list */}
              {myApplications.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-white/10 bg-white/[0.02] space-y-3">
                    <p className="text-sm text-[#f2e7d5]">No sponsorship applications yet.</p>
                    <p className="text-xs text-[#86868b]">
                      Browse open packages and submit your first conference sponsorship offer.
                    </p>
                    <button
                        type="button"
                        onClick={() => onTabChange("apply")}
                        className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90"
                    >
                      Browse Packages →
                    </button>
                  </div>
              ) : (
                  <div className="space-y-4">
                    {myApplications.map((app) => (
                        <div
                            key={app.sponsorshipId}
                            className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6 space-y-4"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-semibold text-[#f2e7d5]">
                          {app.conferenceName} · {app.packageType} Sponsorship
                        </span>
                                <span
                                    className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${
                                        app.status === "Approved"
                                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                            : app.status === "Pending"
                                                ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                                                : "bg-red-500/15 text-red-400 border-red-500/30"
                                    }`}
                                >
                          {app.status === "Approved"
                              ? "✓ Approved by Chair"
                              : app.status === "Pending"
                                  ? "⏳ Pending Chair Review"
                                  : "✕ Rejected"}
                        </span>
                              </div>
                              <div className="text-xs text-[#86868b]">
                                Date: {app.contractDate}
                                {app.contactEmail ? ` · Contact: ${app.contactEmail}` : ""}
                              </div>
                              {app.assignedTrackName && app.status === "Approved" && (
                                  <div className="flex items-center gap-1.5 pt-1">
                                    <span className="text-[11px] text-[#86868b]">Chair Assigned Track:</span>
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-semibold flex items-center gap-1">
                            <span>🎯</span>
                            <span>{app.assignedTrackName}</span>
                          </span>
                                  </div>
                              )}
                              {app.preferredTracks.length > 0 && (
                                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                    <span className="text-[11px] text-[#86868b]">Preferred Tracks:</span>
                                    {app.preferredTracks.map((tr) => (
                                        <span
                                            key={tr}
                                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                                                app.assignedTrackName === tr
                                                    ? "bg-[#fcd386]/15 text-[#fcd386] border-[#fcd386]/40 font-semibold"
                                                    : "bg-white/5 text-[#86868b] border-white/10"
                                            }`}
                                        >
                              {tr} {app.assignedTrackName === tr && "★ (Assigned)"}
                            </span>
                                    ))}
                                  </div>
                              )}
                            </div>
                            <div className="text-right">
                              <div className="text-2xl font-bold text-[#fcd386]">
                                ${Number(app.offeredAmount).toLocaleString()}
                              </div>
                              <div className="text-[10px] text-[#86868b] uppercase tracking-wider">
                                {app.status === "Approved" ? "Approved Pledge" : "Offered Amount"}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div className="p-3 rounded-xl bg-white/[0.01] border border-white/5 space-y-1">
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
                                🎪 Exhibition Booth
                              </div>
                              <div className="text-[#f2e7d5] font-medium">
                                {app.status === "Approved"
                                    ? "Confirmed in Main Exhibition Hall"
                                    : "Assigned upon Chair approval"}
                              </div>
                              {app.status === "Approved" && (
                                  <button
                                      type="button"
                                      onClick={() => setShowFloorplanModal(true)}
                                      className="text-[11px] text-[#fcd386] hover:underline cursor-pointer pt-0.5"
                                  >
                                    View Booth Floorplan →
                                  </button>
                              )}
                            </div>

                            <div className="p-3 rounded-xl bg-white/[0.01] border border-white/5 space-y-1">
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
                                🏆 Award Naming Rights
                              </div>
                              <div className="text-[#f2e7d5] font-medium">
                                {app.awardTitle
                                    ? app.awardTitle
                                    : app.hasNamingRights
                                        ? `${app.sponsorName} Best Paper Award (Pending Track Assignment)`
                                        : "Track Co-Sponsor (No Naming Rights)"}
                              </div>
                              <div className="text-[11px] text-[#86868b]">
                                {app.awardTitle ? "Official citation in program" : "Computed on approval"}
                              </div>
                            </div>

                            <div className="p-3 rounded-xl bg-white/[0.01] border border-white/5 space-y-1">
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
                                📋 Package Tier Minimum
                              </div>
                              <div className="text-[#f2e7d5] font-medium">
                                ${Number(app.packageCost).toLocaleString()} USD ({app.packageType})
                              </div>
                              <div className="text-[11px] text-[#86868b]">
                                Verified by MySQL trigger policy
                              </div>
                            </div>
                          </div>

                          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="text-[11px] text-[#86868b]">
                              Notes:{" "}
                              <span className="text-[#f2e7d5]">{app.notes || "No special notes"}</span>
                            </div>
                            {app.status === "Approved" && (
                                <button
                                    type="button"
                                    onClick={() => setShowFloorplanModal(true)}
                                    className="px-3.5 py-1.5 rounded-lg bg-[#fcd386] text-[#1d1d1f] font-semibold hover:opacity-90 cursor-pointer transition"
                                >
                                  Inspect Booth Specs
                                </button>
                            )}
                          </div>
                        </div>
                    ))}
                  </div>
              )}
            </div>
        )}

        {/* PACKAGE DETAILS & APPLICATION MODAL */}
        {selectedPackage && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
              <div className="relative w-full max-w-[720px] max-h-[92vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#1e1e1f] p-6 sm:p-8 text-[#86868b] shadow-2xl space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full border ${getTierBadgeStyle(
                          selectedPackage.packageType,
                      )}`}
                  >
                    {selectedPackage.packageType} Tier
                  </span>
                      <span className="text-xs text-[#86868b]">{selectedPackage.conferenceName}</span>
                      <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                    {selectedPackage.spotsRemaining !== null
                        ? `${selectedPackage.spotsRemaining} naming tracks open`
                        : "Unlimited spots"}
                  </span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-medium text-[#f2e7d5]">
                      {selectedPackage.packageType} Sponsorship Details
                    </h2>
                    <p className="text-xs text-[#86868b] mt-0.5">
                      {selectedPackage.startDate} → {selectedPackage.endDate}
                    </p>
                  </div>
                  <button
                      type="button"
                      onClick={() => setSelectedPackage(null)}
                      className="text-sm text-[#86868b] hover:text-[#f2e7d5] cursor-pointer p-1 rounded-lg hover:bg-white/5"
                  >
                    ✕ Close
                  </button>
                </div>

                {/* Financial & Benefits Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/5">
                  <div>
                    <div className="text-[10px] text-[#86868b] uppercase tracking-wider">
                      Required Minimum Pledge
                    </div>
                    <div className="text-xl font-bold text-[#fcd386] mt-0.5">
                      ${Number(selectedPackage.packageCost).toLocaleString()} USD
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#86868b] uppercase tracking-wider">
                      Included Benefits
                    </div>
                    <div className="text-xs font-medium text-[#f2e7d5] mt-1">
                      {selectedPackage.benefits || selectedPackage.description || "Standard benefits"}
                    </div>
                  </div>
                </div>

                {/* Modal Error Banner (surfaces MySQL Trigger #1 409 messages) */}
                {modalError && (
                    <div className="p-3.5 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-300 flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <span className="font-bold">⛔</span>
                        <span>{modalError}</span>
                      </div>
                      <button
                          type="button"
                          onClick={() => setModalError(null)}
                          className="cursor-pointer font-bold"
                      >
                        ✕
                      </button>
                    </div>
                )}

                {/* Application Form */}
                <div className="border-t border-white/10 pt-5 space-y-4">
                  {appSubmitted ? (
                      <div className="p-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-3 text-center">
                        <div className="text-emerald-400 font-semibold text-base">
                          ✓ Sponsorship Application Submitted!
                        </div>
                        <p className="text-xs text-emerald-300 max-w-md mx-auto leading-relaxed">
                          Your {selectedPackage.packageType} application for{" "}
                          {selectedPackage.conferenceName} has been recorded in MySQL and is now awaiting
                          Chair approval.
                        </p>
                        <div className="flex justify-center gap-3 pt-1">
                          <button
                              type="button"
                              onClick={() => {
                                setSelectedPackage(null);
                                onTabChange("my_sponsorships");
                              }}
                              className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90"
                          >
                            View in &quot;My Sponsorships&quot; →
                          </button>
                          <button
                              type="button"
                              onClick={() => setSelectedPackage(null)}
                              className="px-4 py-2 rounded-xl border border-white/10 text-xs text-[#86868b] hover:text-[#f2e7d5] cursor-pointer"
                          >
                            Browse More Packages
                          </button>
                        </div>
                      </div>
                  ) : (
                      <form onSubmit={handleApplySubmit} className="space-y-4 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] uppercase tracking-wider mb-1 text-[#86868b]">
                              Organization / Company Name
                            </label>
                            <input
                                type="text"
                                disabled
                                value={activeCompanyName}
                                className="w-full rounded-xl border border-white/10 bg-white/5 text-[#f2e7d5] px-3.5 py-2.5 outline-none font-medium"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] uppercase tracking-wider mb-1 text-[#86868b]">
                              Corporate Contact Email
                            </label>
                            <input
                                type="email"
                                required
                                placeholder="partnerships@company.com"
                                value={applicantEmail}
                                onChange={(e) => setApplicantEmail(e.target.value)}
                                className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 outline-none focus:border-[#fcd386]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] uppercase tracking-wider mb-1 text-[#86868b]">
                              Partnership Lead / Representative Name
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Jane Doe"
                                value={applicantRep}
                                onChange={(e) => setApplicantRep(e.target.value)}
                                className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 outline-none focus:border-[#fcd386]"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-[11px] uppercase tracking-wider text-[#86868b]">
                                Offered Amount ($ USD)
                              </label>
                              <span className="text-[10px] text-[#fcd386]">
                          Min: ${Number(selectedPackage.packageCost).toLocaleString()}
                        </span>
                            </div>
                            <input
                                type="number"
                                min={1}
                                step={500}
                                required
                                value={pledgedAmount}
                                onChange={(e) => setPledgedAmount(Number(e.target.value) || 0)}
                                className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 outline-none focus:border-[#fcd386] font-mono text-sm"
                            />
                          </div>
                        </div>

                        {/* Live Conference Tracks Selector */}
                        <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div>
                              <label className="block text-[11px] uppercase tracking-wider text-[#f2e7d5] font-semibold">
                                Preferred Tracks ({selectedPackage.conferenceName})
                              </label>
                              <p className="text-[11px] text-[#86868b] mt-0.5">
                                Select one or more tracks in this conference.
                              </p>
                            </div>
                            <span className="text-[10px] font-mono text-[#fcd386] bg-[#fcd386]/10 px-2 py-0.5 rounded border border-[#fcd386]/20 font-semibold">
                        {selectedTrackIds.length} Selected
                      </span>
                          </div>

                          {loadingTracks ? (
                              <p className="text-xs text-[#86868b]">Loading tracks...</p>
                          ) : (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {packageTracks.map((trk) => {
                                  const isSelected = selectedTrackIds.includes(trk.trackId);
                                  return (
                                      <button
                                          key={trk.trackId}
                                          type="button"
                                          onClick={() => toggleTrackId(trk.trackId)}
                                          className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${
                                              isSelected
                                                  ? "bg-[#fcd386] text-[#1d1d1f] border-[#fcd386] font-semibold shadow-sm"
                                                  : "bg-white/[0.03] text-[#86868b] border-white/10 hover:border-white/20 hover:text-[#f2e7d5]"
                                          }`}
                                      >
                                        <span>{isSelected ? "✓" : "+"}</span>
                                        <span>{trk.name}</span>
                                        {selectedPackage.hasNamingRights && trk.namingTaken && (
                                            <span
                                                className={`text-[9px] px-1.5 py-0.2 rounded ${
                                                    isSelected
                                                        ? "bg-black/20 text-[#1d1d1f]"
                                                        : "bg-red-500/20 text-red-300"
                                                }`}
                                            >
                                  Naming Taken
                                </span>
                                        )}
                                      </button>
                                  );
                                })}
                              </div>
                          )}

                          {selectedPackage.hasNamingRights && (
                              <div className="p-3 rounded-lg border border-[#fcd386]/30 bg-[#fcd386]/10 flex items-start gap-2.5 text-xs">
                                <span className="text-base">🏆</span>
                                <div className="space-y-1">
                                  <div className="font-semibold text-[#fcd386]">
                                    Includes the Right to Name the Best Paper Award
                                  </div>
                                  <p className="text-[#f2e7d5]/90 text-[11px] leading-relaxed">
                                    Upon approval, the award will be named:{" "}
                                    <span className="font-semibold text-[#fcd386]">
                              &quot;{activeCompanyName} Best Paper Award in [Assigned Track]&quot;
                            </span>
                                    .
                                  </p>
                                </div>
                              </div>
                          )}
                        </div>

                        {/* Warning if below minimum (still submittable so DB trigger can be demoed!) */}
                        {pledgedAmount < Number(selectedPackage.packageCost) && (
                            <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 text-[11px] flex items-start gap-2">
                              <span>⚠️</span>
                              <span>
                        Offered amount (${pledgedAmount.toLocaleString()}) is below the package
                        minimum (${Number(selectedPackage.packageCost).toLocaleString()}).
                        Submitting will be rejected by MySQL trigger{" "}
                                <code>check_sponsorship_application</code>.
                      </span>
                            </div>
                        )}

                        <div>
                          <label className="block text-[11px] uppercase tracking-wider mb-1 text-[#86868b]">
                            Booth Specifications & Logistics Notes
                          </label>
                          <textarea
                              rows={2}
                              value={boothNotes}
                              onChange={(e) => setBoothNotes(e.target.value)}
                              placeholder="Specify display preferences, power requirements, demo network..."
                              className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 outline-none focus:border-[#fcd386]"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2">
                          <button
                              type="button"
                              onClick={() => setSelectedPackage(null)}
                              className="px-4 py-2.5 text-xs rounded-xl hover:bg-white/5 cursor-pointer text-[#86868b]"
                          >
                            Cancel
                          </button>
                          <button
                              type="submit"
                              disabled={submitting || selectedTrackIds.length === 0}
                              className="px-6 py-2.5 text-xs font-semibold rounded-xl bg-[#fcd386] text-[#1d1d1f] hover:opacity-90 cursor-pointer transition shadow disabled:opacity-50"
                          >
                            {submitting ? "Submitting..." : "Submit Sponsorship Application"}
                          </button>
                        </div>
                      </form>
                  )}
                </div>
              </div>
            </div>
        )}

        {/* BOOTH FLOORPLAN BLUEPRINT MODAL */}
        {showFloorplanModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <div className="relative w-full max-w-[680px] rounded-2xl border border-white/10 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#f2e7d5]">
                      Exhibition Floorplan · Main Exhibition Hall
                    </h3>
                    <p className="text-xs text-[#86868b]">
                      Assigned Space:{" "}
                      <span className="text-[#fcd386] font-semibold">
                    Booth #B-104 ({activeCompanyName})
                  </span>
                    </p>
                  </div>
                  <button
                      type="button"
                      onClick={() => setShowFloorplanModal(false)}
                      className="text-xs text-[#86868b] hover:text-[#f2e7d5] cursor-pointer"
                  >
                    ✕ Close
                  </button>
                </div>

                <div className="p-4 rounded-xl border border-white/10 bg-black/30 space-y-3">
                  <div className="text-center text-[11px] font-mono text-[#86868b] border-b border-dashed border-white/10 pb-2">
                    ▲ MAIN GRAND BALLROOM & KEYNOTE AUDITORIUM ENTRANCE ▲
                  </div>
                  <div className="grid grid-cols-4 gap-3 py-4 text-center text-xs">
                    <div className="p-4 rounded-lg border border-white/10 bg-white/[0.02] text-[#86868b]">
                      <div className="font-mono text-[10px]">#B-101</div>
                      <div className="text-[11px] font-medium text-white/70">ASELSAN</div>
                    </div>
                    <div className="p-4 rounded-lg border border-white/10 bg-white/[0.02] text-[#86868b]">
                      <div className="font-mono text-[10px]">#B-102</div>
                      <div className="text-[11px] font-medium text-white/70">Orbit Labs AI</div>
                    </div>
                    <div className="p-4 rounded-lg border border-white/10 bg-white/[0.02] text-[#86868b]">
                      <div className="font-mono text-[10px]">#B-103</div>
                      <div className="text-[11px] font-medium text-white/70">Reserved</div>
                    </div>
                    <div className="p-4 rounded-lg border-2 border-[#fcd386] bg-[#fcd386]/10 text-[#fcd386] shadow-lg relative">
                      <div className="absolute -top-2 right-2 px-1.5 py-0.2 rounded bg-[#fcd386] text-[#1d1d1f] text-[9px] font-bold">
                        YOUR BOOTH
                      </div>
                      <div className="font-mono text-[10px] font-bold">#B-104</div>
                      <div className="text-[11px] font-bold text-white mt-0.5">{activeCompanyName}</div>
                      <div className="text-[9px] opacity-80">Prime Location</div>
                    </div>
                  </div>
                  <div className="text-center text-[10px] font-mono text-[#86868b] border-t border-dashed border-white/10 pt-2">
                    ▼ POSTER SESSIONS & NETWORKING LOUNGE ▼
                  </div>
                </div>

                <div className="text-xs text-[#86868b] flex justify-end pt-2">
                  <button
                      type="button"
                      onClick={() => setShowFloorplanModal(false)}
                      className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-medium cursor-pointer"
                  >
                    Close Plan
                  </button>
                </div>
              </div>
            </div>
        )}
      </div>
  );
};