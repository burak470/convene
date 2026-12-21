import { useCallback, useEffect, useState } from "react";
import { Btn, Tag, Card, Table, Stat } from "@/components/ui";
import { USE_MOCK } from "@/api/client";
import { sponsorshipApi } from "@/api/sponsorshipApi";
import { useConference } from "@/context/ConferenceContext";

import type {
    ConfSponsorshipPackage,
    ConfSponsorshipApplication,
} from "@/types/app";

import type {
    BenefitDto,
    PackageCatalogDto,
    SponsorshipOverviewDto,
    TrackOptionDto,
} from "@/types/sponsorship";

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
                                 conference = "SIGMOD 2027",
                             }: SponsorshipsProps) => {
    const { activeChairId, chairCatalog } = useConference();
    const activeConf = chairCatalog.find((c) => c.conferenceId === activeChairId);
    const conferenceId = USE_MOCK ? 1 : activeChairId;
    const conferenceDisplayName = activeConf?.name || conference;

    const [packages, setPackages] = useState<PackageCatalogDto[]>([]);
    const [applications, setApplications] = useState<SponsorshipOverviewDto[]>([]);
    const [benefits, setBenefits] = useState<BenefitDto[]>([]);
    const [loading, setLoading] = useState(false);

    // Create Package Modal state
    const [showAddModal, setShowAddModal] = useState(false);
    const [newTierName, setNewTierName] = useState("");
    const [newMinAmount, setNewMinAmount] = useState("");
    const [newBenefitsText, setNewBenefitsText] = useState("");
    const [newHasAwardNaming, setNewHasAwardNaming] = useState(false);
    const [selectedBenefitIds, setSelectedBenefitIds] = useState<number[]>([]);
    const [submitting, setSubmitting] = useState(false);

    // Feedback banners
    const [toastMsg, setToastMsg] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Accept Offer / Reassign Track Modal state
    const [approvingApp, setApprovingApp] = useState<SponsorshipOverviewDto | null>(null);
    const [trackOptions, setTrackOptions] = useState<TrackOptionDto[]>([]);
    const [loadingTracks, setLoadingTracks] = useState(false);
    const [selectedTrackId, setSelectedTrackId] = useState<number | null>(null);

    const showToast = (msg: string) => {
        setErrorMsg(null);
        setToastMsg(msg);
        setTimeout(() => setToastMsg(null), 4000);
    };

    const showError = (err: unknown) => {
        setToastMsg(null);
        const msg = err instanceof Error ? err.message : "Operation failed";
        setErrorMsg(msg);
    };

    const loadData = useCallback(async () => {
        if (USE_MOCK) {
            const mockConfId = conferenceId ?? 1;
            setPackages(
                defaultSponsorshipPackages.map((p, i) => ({
                    packageId: i + 1,
                    packageType: p.tier,
                    description: p.benefits,
                    packageCost: p.minAmount,
                    conferenceId: mockConfId,
                    conferenceName: conferenceDisplayName,
                    startDate: "2027-06-21",
                    endDate: "2027-06-26",
                    hasNamingRights: p.hasAwardNamingRight,
                    benefits: p.benefits,
                    approvedSponsors: p.confirmed,
                    spotsRemaining: p.hasAwardNamingRight ? Math.max(0, p.spots - p.confirmed) : null,
                })),
            );
            setApplications(
                defaultSponsorshipApplications.map((a) => ({
                    sponsorshipId: a.id,
                    sponsorId: a.id,
                    sponsorName: a.company,
                    status: a.status === "Below Minimum" ? "Pending" : a.status,
                    contractDate: a.date,
                    offeredAmount: a.amountPaid,
                    contactName: null,
                    contactEmail: a.contact,
                    notes: a.notes,
                    packageId: 1,
                    packageType: a.tier,
                    packageCost: a.amountPaid,
                    hasNamingRights: a.hasAwardNamingRight,
                    conferenceId: mockConfId,
                    conferenceName: conferenceDisplayName,
                    assignedTrackId: a.assignedTrack ? 1 : null,
                    assignedTrackName: a.assignedTrack || null,
                    awardTitle: a.awardNamingCitation || null,
                    preferredTracks: a.preferredTracks,
                })),
            );
            return;
        }

        if (conferenceId === undefined) {
            setPackages([]);
            setApplications([]);
            return;
        }

        setLoading(true);
        setErrorMsg(null);
        try {
            const [pkgList, appList, benefitList] = await Promise.all([
                sponsorshipApi.getCatalogPackages(conferenceId, true),
                sponsorshipApi.getChairApplications(conferenceId),
                sponsorshipApi.getBenefits(),
            ]);
            setPackages(pkgList);
            setApplications(appList);
            setBenefits(benefitList);
        } catch (err) {
            showError(err);
        } finally {
            setLoading(false);
        }
    }, [conferenceDisplayName, conferenceId]);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const toggleBenefitId = (id: number) => {
        setSelectedBenefitIds((prev) =>
            prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id],
        );
    };

    const handleOpenAssignModal = async (app: SponsorshipOverviewDto) => {
        setApprovingApp(app);
        setTrackOptions([]);
        setSelectedTrackId(app.assignedTrackId);
        setErrorMsg(null);

        if (USE_MOCK) return;

        setLoadingTracks(true);
        try {
            const options = await sponsorshipApi.getTrackOptions(app.sponsorshipId);
            setTrackOptions(options);
            const firstAvailable = options.find((t) => !(app.hasNamingRights && t.namingTaken));
            setSelectedTrackId(app.assignedTrackId ?? firstAvailable?.trackId ?? null);
        } catch (err) {
            showError(err);
        } finally {
            setLoadingTracks(false);
        }
    };

    const handleConfirmApproval = async () => {
        if (!approvingApp || selectedTrackId === null) return;
        setSubmitting(true);
        try {
            const updated = await sponsorshipApi.decideSponsorship(approvingApp.sponsorshipId, {
                status: "Approved",
                assignedTrackId: selectedTrackId,
            });
            setApprovingApp(null);
            await loadData();
            showToast(
                updated.awardTitle
                    ? `Offer approved! Naming rights activated: "${updated.awardTitle}".`
                    : `Offer approved! ${updated.sponsorName} assigned to "${updated.assignedTrackName}".`,
            );
        } catch (err) {
            showError(err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleReject = async (appId: number) => {
        setSubmitting(true);
        try {
            await sponsorshipApi.decideSponsorship(appId, { status: "Rejected" });
            await loadData();
            showToast("Sponsorship application rejected.");
        } catch (err) {
            showError(err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCreatePackage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTierName.trim() || !newMinAmount || conferenceId === undefined) return;

        setSubmitting(true);
        try {
            const created = await sponsorshipApi.createPackageDto({
                conferenceId,
                packageType: newTierName.trim(),
                packageCost: Number(newMinAmount),
                description: newBenefitsText.trim() || undefined,
                hasNamingRights: newHasAwardNaming,
                benefitIds: selectedBenefitIds,
            });

            setNewTierName("");
            setNewMinAmount("");
            setNewBenefitsText("");
            setNewHasAwardNaming(false);
            setSelectedBenefitIds([]);
            setShowAddModal(false);
            await loadData();
            showToast(
                `Created package "${created.packageType}" (${created.hasNamingRights ? "With Award Naming Rights" : "Standard"}).`,
            );
        } catch (err) {
            showError(err);
        } finally {
            setSubmitting(false);
        }
    };

    const totalRaised = applications
        .filter((a) => a.status === "Approved")
        .reduce((acc, curr) => acc + Number(curr.offeredAmount), 0);

    const nonNamingBenefits = benefits.filter((b) => b.category !== "Naming Rights");

    if (!USE_MOCK && conferenceId === undefined) {
        return (
            <Card title="Sponsorship Management">
                <p className="text-xs text-[#86868b]">
                    Select or create a conference from the Chair sidebar to configure sponsorship packages and review applications.
                </p>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            {activeConf && activeConf.status !== "Approved" && (
                <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-300">
                    This conference is currently <strong>{activeConf.status}</strong>. Packages you configure here will become visible to sponsors once an administrator approves the conference.
                </div>
            )}
            {/* Success Toast */}
            {toastMsg && (
                <div className="p-4 rounded-xl border border-[#fcd386]/30 bg-[#fcd386]/10 text-xs text-[#fcd386] flex items-center justify-between shadow-lg">
                    <div className="flex items-center gap-2">
                        <span className="font-bold">✓</span>
                        <span>{toastMsg}</span>
                    </div>
                    <button onClick={() => setToastMsg(null)} className="cursor-pointer font-bold ml-4">
                        ✕
                    </button>
                </div>
            )}

            {/* Error Banner (surfaces MySQL trigger 409 messages) */}
            {errorMsg && (
                <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-300 flex items-center justify-between shadow-lg">
                    <div className="flex items-center gap-2">
                        <span className="font-bold">⛔</span>
                        <span>{errorMsg}</span>
                    </div>
                    <button onClick={() => setErrorMsg(null)} className="cursor-pointer font-bold ml-4">
                        ✕
                    </button>
                </div>
            )}

            {/* Create Sponsorship Package Modal */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
                    <form
                        onSubmit={handleCreatePackage}
                        className="relative w-full max-w-[540px] rounded-2xl border border-white/10 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
                    >
                        <div className="flex items-center justify-between border-b border-white/10 pb-3">
                            <div>
                                <h3 className="text-sm uppercase tracking-wider font-semibold text-[#f2e7d5]">
                                    Create Sponsorship Package
                                </h3>
                                <p className="text-[11px] text-[#86868b]">
                                    Venue: {packages[0]?.conferenceName || conferenceDisplayName}
                                </p>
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
                                    placeholder="e.g. Platinum, Gold, Diamond"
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
                                    min={0}
                                    step={500}
                                    placeholder="e.g. 25000"
                                    value={newMinAmount}
                                    onChange={(e) => setNewMinAmount(e.target.value)}
                                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386] font-mono"
                                />
                            </label>

                            <label className="block">
                <span className="block text-[11px] uppercase tracking-widest text-[#86868b] mb-1">
                  Package Description & Deliverables
                </span>
                                <textarea
                                    rows={3}
                                    placeholder="e.g. Keynote acknowledgment, VIP booth space, complimentary passes..."
                                    value={newBenefitsText}
                                    onChange={(e) => setNewBenefitsText(e.target.value)}
                                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-sm outline-none focus:border-[#fcd386]"
                                />
                            </label>

                            {/* Award Naming Rights checkbox (links Benefit category = 'Naming Rights') */}
                            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] cursor-pointer transition">
                                <input
                                    type="checkbox"
                                    checked={newHasAwardNaming}
                                    onChange={(e) => setNewHasAwardNaming(e.target.checked)}
                                    className="mt-0.5 w-4 h-4 accent-[#fcd386] cursor-pointer"
                                />
                                <div className="space-y-0.5 flex-1">
                                    <div className="text-sm font-medium text-[#f2e7d5]">
                                        🏆 Includes the Right to Name the Best Paper Award
                                    </div>
                                    <div className="text-xs text-[#86868b]">
                                        Links the Naming Rights benefit so approved sponsors name a track&apos;s Best Paper Award (max 1 per track).
                                    </div>
                                </div>
                            </label>

                            {/* Additional Benefit catalog items */}
                            {nonNamingBenefits.length > 0 && (
                                <div className="space-y-1.5">
                  <span className="block text-[11px] uppercase tracking-widest text-[#86868b]">
                    Included Catalog Benefits
                  </span>
                                    <div className="grid sm:grid-cols-2 gap-2">
                                        {nonNamingBenefits.map((b) => (
                                            <label
                                                key={b.benefitId}
                                                className="flex items-center gap-2 p-2.5 rounded-lg border border-white/10 bg-white/[0.02] text-xs text-[#f2e7d5] cursor-pointer"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedBenefitIds.includes(b.benefitId)}
                                                    onChange={() => toggleBenefitId(b.benefitId)}
                                                    className="accent-[#fcd386]"
                                                />
                                                <span className="truncate">{b.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                            <Btn onClick={() => setShowAddModal(false)}>Cancel</Btn>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-4 py-2 text-sm rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold cursor-pointer hover:opacity-90 disabled:opacity-50"
                            >
                                {submitting ? "Saving..." : "+ Save Package"}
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
                    s="Approved treasury intake"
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
                    {loading
                        ? "Loading packages from database..."
                        : "Packages are loaded live from the PackageCatalog SQL view, computing naming rights and remaining track spots."}
                </p>

                <Table
                    head={["Tier", "Minimum Fee", "Benefits & Deliverables", "Award Naming Rights", "Spots / Approved"]}
                    rows={packages.map((pkg) => [
                        <Tag dark={pkg.hasNamingRights}>{pkg.packageType}</Tag>,
                        <span className="font-semibold text-sm text-[#f2e7d5]">
              ${Number(pkg.packageCost).toLocaleString()}
            </span>,
                        <span className="text-xs text-[#a0a0a5] max-w-md block">
              {pkg.description || pkg.benefits || "—"}
            </span>,
                        pkg.hasNamingRights ? (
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
              {pkg.spotsRemaining !== null
                  ? `${pkg.approvedSponsors} approved · ${pkg.spotsRemaining} tracks left`
                  : `${pkg.approvedSponsors} approved (unlimited)`}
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
                    Review corporate sponsor applications loaded from the SponsorshipOverview view. Exclusive track naming rights are enforced by MySQL trigger check_sponsorship_approval.
                </p>

                <Table
                    head={[
                        "Company",
                        "Requested Tier",
                        "Offered Amount",
                        "Preferred Tracks",
                        "Assigned Track",
                        "Award Naming Privilege",
                        "Status",
                        "Action",
                    ]}
                    rows={applications.map((app) => [
                        <div>
                            <div className="font-medium text-sm text-[#f2e7d5]">{app.sponsorName}</div>
                            <div className="text-[11px] text-[#86868b]">{app.notes || app.contactEmail || ""}</div>
                        </div>,
                        <Tag dark={app.hasNamingRights}>{app.packageType}</Tag>,
                        <span className="font-semibold text-sm text-[#fcd386]">
              ${Number(app.offeredAmount).toLocaleString()}
            </span>,
                        <div className="flex flex-wrap gap-1">
                            {app.preferredTracks.length > 0 ? (
                                app.preferredTracks.map((t) => (
                                    <Tag key={t} dark>
                                        {t}
                                    </Tag>
                                ))
                            ) : (
                                <span className="text-xs text-[#86868b]">General / All</span>
                            )}
                        </div>,
                        app.status === "Approved" && app.assignedTrackName ? (
                            <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/30 inline-flex items-center gap-1">
                <span>🎯</span>
                <span>{app.assignedTrackName}</span>
              </span>
                        ) : (
                            <span className="text-xs text-[#86868b] italic">Pending assignment</span>
                        ),
                        app.hasNamingRights ? (
                            <div className="text-xs text-[#fcd386] font-medium flex items-center gap-1.5">
                                <span>🏆</span>
                                <span className="truncate max-w-[220px]" title={app.awardTitle || undefined}>
                  {app.awardTitle || `${app.sponsorName} Best Paper Award (Pending Track)`}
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
                                        onClick={() => void handleOpenAssignModal(app)}
                                        className="text-[11px] text-[#86868b] hover:text-[#fcd386] underline cursor-pointer"
                                    >
                                        Reassign
                                    </button>
                                </>
                            ) : app.status === "Pending" ? (
                                <>
                                    <Btn solid onClick={() => void handleOpenAssignModal(app)}>
                                        Accept Offer
                                    </Btn>
                                    <Btn onClick={() => void handleReject(app.sponsorshipId)}>Reject</Btn>
                                </>
                            ) : (
                                <span className="text-xs text-[#86868b]">Closed</span>
                            )}
                        </div>,
                    ])}
                />
            </Card>

            {/* Accept Offer / Reassign Track Modal */}
            {approvingApp && (() => {
                const selectedOption = trackOptions.find((t) => t.trackId === selectedTrackId);
                const isSelectedBlocked = Boolean(
                    approvingApp.hasNamingRights && selectedOption?.namingTaken,
                );

                return (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                        <div className="relative w-full max-w-[580px] rounded-2xl border border-white/15 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-5">
                            <div className="flex items-start justify-between border-b border-white/10 pb-4">
                                <div>
                                    <div className="text-[10px] tracking-widest uppercase text-[#fcd386] font-semibold mb-1">
                                        Chair Decision · Sponsor Track Allocation
                                    </div>
                                    <h3 className="text-xl font-medium text-[#f2e7d5]">
                                        {approvingApp.status === "Approved" ? "Reassign Track" : "Accept Offer"}:{" "}
                                        {approvingApp.sponsorName}
                                    </h3>
                                    <p className="text-xs text-[#86868b] mt-0.5">
                                        {approvingApp.packageType} Tier · ${Number(approvingApp.offeredAmount).toLocaleString()} USD ·{" "}
                                        {approvingApp.hasNamingRights
                                            ? "🏆 Includes Award Naming Rights"
                                            : "🤝 Standard Co-Sponsor"}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setApprovingApp(null)}
                                    className="text-sm text-[#86868b] hover:text-[#f2e7d5] cursor-pointer p-1"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="space-y-2 max-h-[260px] overflow-y-auto">
                                {loadingTracks ? (
                                    <p className="text-xs text-[#86868b]">Loading eligible tracks...</p>
                                ) : (
                                    trackOptions.map((trk) => {
                                        const isSelected = selectedTrackId === trk.trackId;
                                        const isBlocked = approvingApp.hasNamingRights && trk.namingTaken;

                                        return (
                                            <div
                                                key={trk.trackId}
                                                onClick={() => {
                                                    if (!isBlocked) setSelectedTrackId(trk.trackId);
                                                }}
                                                className={`p-3.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                                                    isBlocked
                                                        ? "opacity-60 bg-red-500/[0.04] border-red-500/20 cursor-not-allowed"
                                                        : isSelected
                                                            ? "bg-[#fcd386]/10 border-[#fcd386] text-[#f2e7d5] cursor-pointer"
                                                            : "bg-white/[0.02] border-white/10 hover:border-white/20 text-[#86868b] cursor-pointer"
                                                }`}
                                            >
                                                <div>
                                                    <div className="text-sm font-medium text-[#f2e7d5]">{trk.name}</div>
                                                    {isBlocked ? (
                                                        <div className="text-[11px] text-red-400 mt-0.5">
                                                            ⛔ Naming rights already taken on this track (blocked by DB policy).
                                                        </div>
                                                    ) : approvingApp.hasNamingRights ? (
                                                        <div className="text-[11px] text-emerald-400 mt-0.5">
                                                            ✓ Award will be named: &quot;{approvingApp.sponsorName} Best Paper Award in {trk.name}&quot;
                                                        </div>
                                                    ) : (
                                                        <div className="text-[11px] text-emerald-400/90 mt-0.5">
                                                            ✓ Open for track co-sponsorship {trk.namingTaken ? "(Naming rights held by another sponsor)" : ""}
                                                        </div>
                                                    )}
                                                </div>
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
                                        );
                                    })
                                )}
                            </div>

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
                                    disabled={submitting || selectedTrackId === null || isSelectedBlocked}
                                    onClick={() => void handleConfirmApproval()}
                                    className="px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#fcd386] text-[#1d1d1f] hover:opacity-90 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    {submitting
                                        ? "Saving..."
                                        : approvingApp.status === "Approved"
                                            ? `Reassign to ${selectedOption?.name || "Track"}`
                                            : `Accept Offer & Assign to ${selectedOption?.name || "Track"}`}
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
};