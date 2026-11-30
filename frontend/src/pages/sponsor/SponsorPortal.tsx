import { useState } from "react";
import type { ConfSponsorshipApplication } from "@/types/app";

interface SponsorPackage {
  id: string;
  conference: string;
  location: string;
  chair: string;
  tier: "Platinum" | "Titanium Premier" | "Gold" | "Gold Executive" | "Silver" | "Bronze";
  minAmount: number;
  spotsTotal: number;
  spotsRemaining: number;
  summary: string;
  boothSpec: string;
  passes: string;
  awardNaming: string;
  branding: string;
  speaking: string;
  talent: string;
  hasAwardNamingRight?: boolean;
}

interface SponsorApplication {
  id: string;
  packageId?: string;
  conference: string;
  tier: string;
  amountPledged: number;
  amountPaid: number;
  status: "Approved" | "Pending Chair Review" | "Below Minimum" | "Rejected";
  submittedDate: string;
  approvalDate?: string;
  contact: string;
  repName?: string;
  awardNaming: string;
  preferredTracks?: string[];
  assignedTrack?: string;
  hasAwardNamingRight?: boolean;
  boothAllocated: string;
  passesList?: string[];
  notes: string;
  agreementFile?: string;
}

export interface SponsorPortalProps {
  tab: "apply" | "my_sponsorships";
  onTabChange: (tab: "apply" | "my_sponsorships") => void;
  companyName: string;
  sharedApplications?: ConfSponsorshipApplication[];
  onAddApplication?: (app: ConfSponsorshipApplication) => void;
}

const AVAILABLE_SPONSOR_TRACKS = [
  "Storage Systems",
  "Query Processing",
  "Data Mining",
  "Distributed Systems",
  "Database Systems",
  "Artificial Intelligence",
];

export const SponsorPortal = ({
  tab,
  onTabChange,
  companyName,
  onAddApplication,
}: SponsorPortalProps) => {
  const [selectedConference, setSelectedConference] = useState<string>("All");
  const [selectedPackage, setSelectedPackage] = useState<SponsorPackage | null>(null);
  const [showFloorplanModal, setShowFloorplanModal] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Application form state inside modal
  const [applicantRep, setApplicantRep] = useState("Jane Doe");
  const [applicantEmail, setApplicantEmail] = useState("partnerships@acmedata.com");
  const [pledgedAmount, setPledgedAmount] = useState<number>(35000);
  const [selectedTracks, setSelectedTracks] = useState<string[]>(["Storage Systems"]);
  const [boothNotes, setBoothNotes] = useState(
    "Corner booth preferred, 32A power drop, 2x 4K displays, dedicated gigabit network.",
  );
  const [appSubmitted, setAppSubmitted] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Packages created by the chairs awaiting requests
  const [packages, setPackages] = useState<SponsorPackage[]>([
    {
      id: "pkg-sigmod-plat",
      conference: "SIGMOD 2026",
      location: "Philadelphia, PA · June 2026",
      chair: "Prof. Michael Stonebraker (General Chair)",
      tier: "Platinum",
      minAmount: 35000,
      spotsTotal: 2,
      spotsRemaining: 1,
      hasAwardNamingRight: true,
      summary:
        "Keynote mention, VIP Exhibition Booth (6x6m), 5 complimentary passes, Best Paper award naming",
      boothSpec:
        "Prime 6x6m Island Booth in Grand Ballroom foyer, custom 4K AV display mounts, high-speed 1Gbps fiber drop, 220V/110V power",
      passes: "5 All-Access Conference Passes + 5 Banquet Tickets + VIP Keynote reserved seating",
      awardNaming:
        "Official Naming Rights: 'Best Paper Award' ($5,000 cash honorarium to winning authors on stage)",
      branding:
        "Prominent logo on conference bags, official lanyards, mobile app landing screen, and proceedings front matter",
      speaking: "5-minute corporate address prior to the Opening Keynote",
      talent:
        "Full access to opt-in student attendee CV/Resume Database 2 weeks prior to conference",
    },
    {
      id: "pkg-sigmod-gold",
      conference: "SIGMOD 2026",
      location: "Philadelphia, PA · June 2026",
      chair: "Prof. Michael Stonebraker (General Chair)",
      tier: "Gold",
      minAmount: 20000,
      spotsTotal: 4,
      spotsRemaining: 3,
      hasAwardNamingRight: true,
      summary:
        "Standard Exhibition Booth (3x3m), 3 complimentary passes, Research Track award naming, Logo on bags",
      boothSpec:
        "Standard 3x3m Booth in Main Exhibition Hall with backdrop, table, 2 chairs, standard 16A power",
      passes: "3 Complimentary Full-Access Conference Passes",
      awardNaming: "Naming Rights: 'Research Track Best Demo Award'",
      branding:
        "Logo on conference website, delegate bag flyer insert, and proceedings acknowledgement",
      speaking: "Recognition during Research Track opening session",
      talent: "Recruiting booth highlight in printed & digital program",
    },
    {
      id: "pkg-sigmod-silver",
      conference: "SIGMOD 2026",
      location: "Philadelphia, PA · June 2026",
      chair: "Prof. Michael Stonebraker (General Chair)",
      tier: "Silver",
      minAmount: 10000,
      spotsTotal: 6,
      spotsRemaining: 5,
      hasAwardNamingRight: false,
      summary:
        "Shared booth space, 2 complimentary passes, Website logo, Proceedings acknowledgement",
      boothSpec:
        "Shared 2x2m Exhibition Space in Pavilion with branded banner and literature display",
      passes: "2 Complimentary Full-Access Conference Passes",
      awardNaming: "Co-sponsor recognition for Student Travel Grants",
      branding: "Website logo display, proceedings acknowledgement",
      speaking: "Mention in opening remarks",
      talent: "Job board posting on conference mobile app",
    },
    {
      id: "pkg-sigmod-bronze",
      conference: "SIGMOD 2026",
      location: "Philadelphia, PA · June 2026",
      chair: "Prof. Michael Stonebraker (General Chair)",
      tier: "Bronze",
      minAmount: 3000,
      spotsTotal: 10,
      spotsRemaining: 9,
      hasAwardNamingRight: false,
      summary: "Website logo display, Conference bag flyer insert, 1 complimentary attendee pass",
      boothSpec: "Shared literature table in registration pavilion",
      passes: "1 Complimentary Full-Access Conference Pass",
      awardNaming: "General conference supporter listing",
      branding: "Website logo display and 1 flyer insert in delegate bag",
      speaking: "Digital acknowledgment slide display",
      talent: "Digital job listing",
    },
    {
      id: "pkg-vldb-titanium",
      conference: "VLDB 2026",
      location: "Munich, Germany · August 2026",
      chair: "Prof. Anastasia Ailamaki (General Chair)",
      tier: "Titanium Premier",
      minAmount: 45000,
      spotsTotal: 2,
      spotsRemaining: 2,
      hasAwardNamingRight: true,
      summary:
        "Opening reception co-host, 8x8m island booth, 8 VIP passes, VLDB 10-Year Best Paper award naming",
      boothSpec:
        "Grand 8x8m Centerpiece Island Booth in Main Hall with private corporate meeting lounge",
      passes: "8 Full Conference Passes + 8 Gala Dinner Invitations + Speaker Lounge Access",
      awardNaming: "Official Naming Rights: 'VLDB 10-Year Test-of-Time Award'",
      branding:
        "Exclusive co-branding on Welcome Reception, all attendee badge lanyards, and digital proceedings",
      speaking: "10-minute keynote slot in Industrial Innovation Track",
      talent: "Exclusive hosting of Student Career Reception",
    },
    {
      id: "pkg-vldb-gold",
      conference: "VLDB 2026",
      location: "Munich, Germany · August 2026",
      chair: "Prof. Anastasia Ailamaki (General Chair)",
      tier: "Gold",
      minAmount: 22000,
      spotsTotal: 4,
      spotsRemaining: 4,
      hasAwardNamingRight: true,
      summary: "3x3m prime booth, 4 conference passes, Demo session award naming",
      boothSpec: "3x3m Prime Booth near refreshment pavilions with full AV hookup",
      passes: "4 Full Conference Passes",
      awardNaming: "Best Demonstration Award naming rights",
      branding: "Website banner, bag insert, and digital proceedings listing",
      speaking: "5-minute Industry showcase lightning presentation",
      talent: "Recruiting table at poster sessions",
    },
    {
      id: "pkg-icde-exec",
      conference: "ICDE 2026",
      location: "Tokyo, Japan · April 2026",
      chair: "Prof. Masaru Kitsuregawa (General Chair)",
      tier: "Gold Executive",
      minAmount: 25000,
      spotsTotal: 3,
      spotsRemaining: 3,
      hasAwardNamingRight: true,
      summary: "4x4m booth, 4 VIP passes, Industry Track session naming",
      boothSpec: "4x4m Industry Pavilion Booth with custom backdrop and meeting table",
      passes: "4 All-Access Passes including Tokyo Bay Dinner Cruise",
      awardNaming: "Industry Track Keynote Session official naming",
      branding: "Proceedings color advertisement and prominent homepage banner",
      speaking: "Introduction of Industry Keynote Speaker",
      talent: "Access to ICDE Student Scholars Directory",
    },
  ]);

  // Sponsor's applications and commitments
  const [mySponsorships, setMySponsorships] = useState<SponsorApplication[]>([
    {
      id: "app-sigmod-gold",
      packageId: "pkg-sigmod-gold",
      conference: "SIGMOD 2026",
      tier: "Gold",
      amountPledged: 20000,
      amountPaid: 20000,
      status: "Approved",
      submittedDate: "2026-01-14",
      approvalDate: "2026-01-18",
      contact: "partnerships@acmedata.com",
      repName: "Jane Doe",
      preferredTracks: ["Query Processing", "Data Mining"],
      assignedTrack: "Query Processing",
      hasAwardNamingRight: true,
      awardNaming: "Acme Data Systems Best Paper Award in Query Processing ($5,000 prize)",
      boothAllocated: "Booth #B-104 (3x3m Prime Location · Hall 2)",
      passesList: ["Jane Doe (VIP)", "Alex Chen (Tech Lead)", "Marcus Vance (Director)"],
      notes: "Corner booth near research demo stage requested",
      agreementFile: "Convene_SIGMOD26_Acme_Sponsorship_Agreement.pdf",
    },
  ]);

  const handleOpenPackageDetails = (pkg: SponsorPackage) => {
    setSelectedPackage(pkg);
    setPledgedAmount(pkg.minAmount);
    setSelectedTracks(["Storage Systems"]);
    setAppSubmitted(false);
  };

  const toggleTrack = (track: string) => {
    let updated: string[];
    if (selectedTracks.includes(track)) {
      if (selectedTracks.length === 1) return; // Keep at least one selected
      updated = selectedTracks.filter((t) => t !== track);
    } else {
      updated = [...selectedTracks, track];
    }
    setSelectedTracks(updated);
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPackage) return;

    const awardTitle = selectedPackage.hasAwardNamingRight
      ? `${companyName} Best Paper Award`
      : "General Track Co-Sponsor";

    const newApp: SponsorApplication = {
      id: `app-${Date.now()}`,
      packageId: selectedPackage.id,
      conference: selectedPackage.conference,
      tier: selectedPackage.tier,
      amountPledged: pledgedAmount,
      amountPaid: 0,
      status: "Pending Chair Review",
      submittedDate: new Date().toISOString().slice(0, 10),
      contact: applicantEmail,
      repName: applicantRep,
      preferredTracks: selectedTracks,
      hasAwardNamingRight: !!selectedPackage.hasAwardNamingRight,
      awardNaming: awardTitle,
      boothAllocated: "To be designated upon Chair approval",
      notes: boothNotes,
    };

    setMySponsorships([newApp, ...mySponsorships]);
    setPackages((prev) =>
      prev.map((p) =>
        p.id === selectedPackage.id && p.spotsRemaining > 0
          ? { ...p, spotsRemaining: p.spotsRemaining - 1 }
          : p,
      ),
    );

    if (onAddApplication) {
      onAddApplication({
        id: Date.now(),
        company: companyName,
        conference: selectedPackage.conference,
        tier: selectedPackage.tier,
        amountPaid: pledgedAmount,
        contact: applicantEmail,
        status: "Pending",
        date: new Date().toISOString().slice(0, 10),
        notes: boothNotes,
        preferredTracks: selectedTracks,
        hasAwardNamingRight: !!selectedPackage.hasAwardNamingRight,
      });
    }

    setAppSubmitted(true);
    showToast(`Application for ${selectedPackage.tier} submitted to Chair with Preferred Tracks: ${selectedTracks.join(", ")}!`);
  };

  const filteredPackages = packages.filter((pkg) => {
    if (selectedConference === "All") return true;
    return pkg.conference === selectedConference;
  });

  const getTierBadgeStyle = (tier: string) => {
    switch (tier) {
      case "Platinum":
        return "bg-gradient-to-r from-slate-200 to-indigo-200 text-slate-900 border-white/40 shadow-sm font-semibold";
      case "Titanium Premier":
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

  const totalCommitted = mySponsorships.reduce((acc, curr) => acc + curr.amountPledged, 0);
  const approvedCount = mySponsorships.filter((s) => s.status === "Approved").length;
  const pendingCount = mySponsorships.filter((s) => s.status === "Pending Chair Review").length;

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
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

      {/* VIEW: APPLY (Default Center View) */}
      {tab === "apply" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <div className="text-xs tracking-widest uppercase mb-1.5 text-[#fcd386]">
                Chair-Created Packages · Awaiting Requests
              </div>
              <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#f2e7d5]">
                Apply for Sponsorship Packages
              </h1>
              <p className="text-xs text-[#86868b] mt-1 max-w-2xl leading-relaxed">
                Explore sponsorship packages created by conference general chairs. Click any package
                below to inspect full benefits, booth specifications, passes, and submit your
                sponsorship application.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-[#86868b]">Conference:</span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
                {(["All", "SIGMOD 2026", "VLDB 2026", "ICDE 2026"] as const).map((conf) => (
                  <button
                    key={conf}
                    type="button"
                    onClick={() => setSelectedConference(conf)}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${selectedConference === conf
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

          {/* Grid of Chair Packages Awaiting Requests */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPackages.map((pkg) => (
              <div
                key={pkg.id}
                onClick={() => handleOpenPackageDetails(pkg)}
                className="group relative rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] p-5 sm:p-6 transition cursor-pointer flex flex-col justify-between hover:border-white/20 hover:shadow-xl"
              >
                <div className="space-y-3">
                  {/* Top line: Conference & Awaiting Status */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[#f2e7d5] font-medium">
                      {pkg.conference}
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      {pkg.spotsRemaining} of {pkg.spotsTotal} spots awaiting requests
                    </span>
                  </div>

                  {/* Tier Title & Min Pledge */}
                  <div className="flex items-start justify-between gap-4 pt-1">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                        <span
                          className={`inline-block text-[11px] px-2.5 py-0.5 rounded-full border ${getTierBadgeStyle(
                            pkg.tier,
                          )}`}
                        >
                          {pkg.tier} Tier
                        </span>
                        {pkg.hasAwardNamingRight && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-[#fcd386]/10 text-[#fcd386] border border-[#fcd386]/30 font-medium">
                            🏆 Award Naming Rights
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-medium text-[#f2e7d5] group-hover:text-[#fcd386] transition">
                        {pkg.tier} Sponsorship
                      </h3>
                      <p className="text-[11px] text-[#86868b] mt-0.5">{pkg.location}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-[#fcd386]">
                        ${pkg.minAmount.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-[#86868b] uppercase tracking-wider">
                        Min. Pledge
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#86868b] leading-relaxed pt-1 line-clamp-2">
                    {pkg.summary}
                  </p>

                  {/* Highlights Pill Badges */}
                  <div className="space-y-1.5 pt-2 text-[11px]">
                    <div className="flex items-center gap-2 text-[#f2e7d5]/90">
                      <span>🎪</span>
                      <span className="truncate">{pkg.boothSpec}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#f2e7d5]/90">
                      <span>🎟️</span>
                      <span className="truncate">{pkg.passes}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#fcd386]">
                      <span>🏆</span>
                      <span className="truncate">{pkg.awardNaming}</span>
                    </div>
                  </div>
                </div>

                {/* Footer with Chair Info & Action */}
                <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-[#86868b] truncate max-w-[200px]">
                    {pkg.chair}
                  </span>
                  <span className="font-semibold text-[#fcd386] group-hover:translate-x-0.5 transition flex items-center gap-1">
                    Inspect Details & Apply <span>→</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW: MY SPONSORSHIPS TAB */}
      {tab === "my_sponsorships" && (
        <div className="space-y-6">
          <div className="border-b border-white/10 pb-5">
            <div className="text-xs tracking-widest uppercase mb-1.5 text-[#fcd386]">
              Corporate Portfolio · {companyName}
            </div>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#f2e7d5]">
              My Sponsorships
            </h1>
            <p className="text-xs text-[#86868b] mt-1 max-w-2xl leading-relaxed">
              Active conference sponsorships, chair decisions, assigned exhibition booths, and
              formal sponsorship agreements.
            </p>
          </div>

          {/* Metrics summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
              <div className="text-[11px] text-[#86868b] uppercase tracking-wider">
                Total Pledged
              </div>
              <div className="text-xl font-bold text-[#fcd386] mt-1">
                ${totalCommitted.toLocaleString()}
              </div>
              <div className="text-[10px] text-[#86868b] mt-0.5">Across all conferences</div>
            </div>
            <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
              <div className="text-[11px] text-[#86868b] uppercase tracking-wider">
                Approved Packages
              </div>
              <div className="text-xl font-bold text-emerald-400 mt-1">{approvedCount} Active</div>
              <div className="text-[10px] text-[#86868b] mt-0.5">Treasury confirmed</div>
            </div>
            <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
              <div className="text-[11px] text-[#86868b] uppercase tracking-wider">
                Pending Decisions
              </div>
              <div className="text-xl font-bold text-amber-400 mt-1">{pendingCount} Awaiting</div>
              <div className="text-[10px] text-[#86868b] mt-0.5">Under chair evaluation</div>
            </div>
            <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
              <div className="text-[11px] text-[#86868b] uppercase tracking-wider">
                Exhibition Booths
              </div>
              <div className="text-xl font-bold text-[#f2e7d5] mt-1">1 Confirmed</div>
              <div className="text-[10px] text-[#86868b] mt-0.5">Booth #B-104 (Hall 2)</div>
            </div>
          </div>

          {/* Sponsorship applications list */}
          <div className="space-y-4">
            {mySponsorships.map((app) => (
              <div
                key={app.id}
                className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold text-[#f2e7d5]">
                        {app.conference} · {app.tier} Sponsorship
                      </span>
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${app.status === "Approved"
                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                            : app.status === "Pending Chair Review"
                              ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                              : "bg-red-500/15 text-red-400 border-red-500/30"
                          }`}
                      >
                        {app.status === "Approved" ? "✓ Approved by Chair" : "⏳ " + app.status}
                      </span>
                    </div>
                    <div className="text-xs text-[#86868b]">
                      Submitted on {app.submittedDate} · Contact: {app.contact}
                    </div>
                    {app.assignedTrack && app.status === "Approved" && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <span className="text-[11px] text-[#86868b]">Chair Assigned Track:</span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-semibold flex items-center gap-1">
                          <span>🎯</span>
                          <span>{app.assignedTrack}</span>
                        </span>
                      </div>
                    )}
                    {app.preferredTracks && app.preferredTracks.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[11px] text-[#86868b]">Requested Tracks:</span>
                        {app.preferredTracks.map((tr) => (
                          <span
                            key={tr}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                              app.assignedTrack === tr
                                ? "bg-[#fcd386]/15 text-[#fcd386] border-[#fcd386]/40 font-semibold"
                                : "bg-white/5 text-[#86868b] border-white/10"
                            }`}
                          >
                            {tr} {app.assignedTrack === tr && "★ (Assigned)"}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-[#fcd386]">
                      ${app.amountPledged.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-[#86868b] uppercase tracking-wider">
                      {app.amountPaid > 0 ? "Paid & Confirmed" : "Pledge Submitted"}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white/[0.01] border border-white/5 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
                      🎪 Assigned Booth
                    </div>
                    <div className="text-[#f2e7d5] font-medium">{app.boothAllocated}</div>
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
                    <div className="text-[#f2e7d5] font-medium">{app.awardNaming}</div>
                    <div className="text-[11px] text-[#86868b]">Official citation in program</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.01] border border-white/5 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
                      🎟️ Delegate Passes
                    </div>
                    <div className="text-[#f2e7d5] font-medium">
                      {app.passesList
                        ? `${app.passesList.length} Allocated Passes`
                        : "Pending Chair confirmation"}
                    </div>
                    <div className="text-[11px] text-[#86868b]">
                      {app.passesList?.join(", ") || "Will be issued upon approval"}
                    </div>
                  </div>
                </div>

                {/* Actions Row */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="text-[11px] text-[#86868b]">
                    Special logistics request: <span className="text-[#f2e7d5]">{app.notes}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {app.agreementFile && (
                      <button
                        type="button"
                        onClick={() => showToast(`Downloading ${app.agreementFile}...`)}
                        className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-[#f2e7d5] font-medium cursor-pointer transition flex items-center gap-1.5"
                      >
                        <span>📄</span>
                        <span>Download Agreement (PDF)</span>
                      </button>
                    )}
                    {app.status === "Approved" ? (
                      <button
                        type="button"
                        onClick={() => setShowFloorplanModal(true)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#fcd386] text-[#1d1d1f] font-semibold hover:opacity-90 cursor-pointer transition"
                      >
                        Inspect Booth Specs
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => showToast("Request update forwarded to conference chair.")}
                        className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-[#86868b] hover:text-[#f2e7d5] cursor-pointer transition"
                      >
                        Message Chair Desk
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PACKAGE DETAILS & APPLICATION MODAL */}
      {selectedPackage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-[760px] max-h-[92vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#1e1e1f] p-6 sm:p-8 text-[#86868b] shadow-2xl space-y-6">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className={`text-[11px] px-2.5 py-0.5 rounded-full border ${getTierBadgeStyle(
                      selectedPackage.tier,
                    )}`}
                  >
                    {selectedPackage.tier} Tier
                  </span>
                  <span className="text-xs text-[#86868b]">{selectedPackage.conference}</span>
                  <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                    Awaiting Requests ({selectedPackage.spotsRemaining} spots available)
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-medium text-[#f2e7d5]">
                  {selectedPackage.tier} Sponsorship Details
                </h2>
                <p className="text-xs text-[#86868b] mt-0.5">{selectedPackage.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPackage(null)}
                className="text-sm text-[#86868b] hover:text-[#f2e7d5] cursor-pointer p-1 rounded-lg hover:bg-white/5"
              >
                ✕ Close
              </button>
            </div>

            {/* Financial & Capacity Summary Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/5">
              <div>
                <div className="text-[10px] text-[#86868b] uppercase tracking-wider">
                  Required Minimum Pledge
                </div>
                <div className="text-xl font-bold text-[#fcd386] mt-0.5">
                  ${selectedPackage.minAmount.toLocaleString()} USD
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#86868b] uppercase tracking-wider">
                  Open Spots
                </div>
                <div className="text-xl font-bold text-emerald-400 mt-0.5">
                  {selectedPackage.spotsRemaining} of {selectedPackage.spotsTotal} Open
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#86868b] uppercase tracking-wider">
                  Conference Chair
                </div>
                <div className="text-xs font-medium text-[#f2e7d5] mt-1 truncate">
                  {selectedPackage.chair}
                </div>
              </div>
            </div>

            {/* Comprehensive Specifications & Benefits Breakdown */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#fcd386]">
                Package Specifications & Exclusive Benefits
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                  <div className="font-semibold text-[#f2e7d5] flex items-center gap-1.5">
                    <span>🎪</span> Exhibition Booth Space
                  </div>
                  <p className="text-[#86868b] leading-relaxed">{selectedPackage.boothSpec}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                  <div className="font-semibold text-[#f2e7d5] flex items-center gap-1.5">
                    <span>🎟️</span> Delegate Passes & Hospitality
                  </div>
                  <p className="text-[#86868b] leading-relaxed">{selectedPackage.passes}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                  <div className="font-semibold text-[#f2e7d5] flex items-center gap-1.5">
                    <span>🏆</span> Award Naming Rights
                  </div>
                  <p className="text-[#86868b] leading-relaxed">{selectedPackage.awardNaming}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                  <div className="font-semibold text-[#f2e7d5] flex items-center gap-1.5">
                    <span>📢</span> Branding & Print Collateral
                  </div>
                  <p className="text-[#86868b] leading-relaxed">{selectedPackage.branding}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                  <div className="font-semibold text-[#f2e7d5] flex items-center gap-1.5">
                    <span>🎤</span> Keynote & Speaking Privileges
                  </div>
                  <p className="text-[#86868b] leading-relaxed">{selectedPackage.speaking}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                  <div className="font-semibold text-[#f2e7d5] flex items-center gap-1.5">
                    <span>👥</span> Talent Recruiting & Student CVs
                  </div>
                  <p className="text-[#86868b] leading-relaxed">{selectedPackage.talent}</p>
                </div>
              </div>
            </div>

            {/* Application Section */}
            <div className="border-t border-white/10 pt-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-[#f2e7d5]">
                    Apply for this Sponsorship Package
                  </h4>
                  <p className="text-xs text-[#86868b]">
                    Submitting this form dispatches your pledge directly to the Conference Chair for
                    review and booth allocation.
                  </p>
                </div>
              </div>

              {appSubmitted ? (
                <div className="p-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-3 text-center">
                  <div className="text-emerald-400 font-semibold text-base">
                    ✓ Sponsorship Application Submitted!
                  </div>
                  <p className="text-xs text-emerald-300 max-w-md mx-auto leading-relaxed">
                    Your application for the {selectedPackage.tier} package at{" "}
                    {selectedPackage.conference} has been forwarded to {selectedPackage.chair}. You
                    can monitor its approval status in the "My Sponsorships" tab.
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
                      View in "My Sponsorships" →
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
                        value={companyName}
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
                        value={applicantRep}
                        onChange={(e) => setApplicantRep(e.target.value)}
                        className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 outline-none focus:border-[#fcd386]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] uppercase tracking-wider text-[#86868b]">
                          Pledged Contribution Amount ($ USD)
                        </label>
                        <span className="text-[10px] text-[#fcd386]">
                          Min: ${selectedPackage.minAmount.toLocaleString()}
                        </span>
                      </div>
                      <input
                        type="number"
                        min={1000}
                        step={500}
                        required
                        value={pledgedAmount}
                        onChange={(e) => setPledgedAmount(parseInt(e.target.value, 10) || 0)}
                        className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 outline-none focus:border-[#fcd386] font-mono text-sm"
                      />
                    </div>
                  </div>

                  {/* Preferred Tracks (Target Sessions) Selection */}
                  <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="block text-[11px] uppercase tracking-wider text-[#f2e7d5] font-semibold">
                          Preferred Tracks (Target Sessions)
                        </label>
                        <p className="text-[11px] text-[#86868b] mt-0.5">
                          Select the specific conference sessions you wish to align your corporate sponsorship with.
                        </p>
                      </div>
                      <span className="text-[10px] font-mono text-[#fcd386] bg-[#fcd386]/10 px-2 py-0.5 rounded border border-[#fcd386]/20 font-semibold">
                        {selectedTracks.length} Selected
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {AVAILABLE_SPONSOR_TRACKS.map((trk) => {
                        const isSelected = selectedTracks.includes(trk);
                        return (
                          <button
                            key={trk}
                            type="button"
                            onClick={() => toggleTrack(trk)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${
                              isSelected
                                ? "bg-[#fcd386] text-[#1d1d1f] border-[#fcd386] font-semibold shadow-sm"
                                : "bg-white/[0.03] text-[#86868b] border-white/10 hover:border-white/20 hover:text-[#f2e7d5]"
                            }`}
                          >
                            <span>{isSelected ? "✓" : "+"}</span>
                            <span>{trk}</span>
                          </button>
                        );
                      })}
                    </div>

                    {selectedPackage.hasAwardNamingRight && (
                      <div className="p-3 rounded-lg border border-[#fcd386]/30 bg-[#fcd386]/10 flex items-start gap-2.5 text-xs">
                        <span className="text-base">🏆</span>
                        <div className="space-y-1">
                          <div className="font-semibold text-[#fcd386]">
                            Includes the Right to Name the Best Paper Award
                          </div>
                          <p className="text-[#f2e7d5]/90 text-[11px] leading-relaxed">
                            This package grants {companyName} the privilege of acquiring the naming rights for the Best Paper Award in the assigned session track. The award will be named directly after your company: <span className="font-semibold text-[#fcd386]">"{companyName} Best Paper Award in [Track]"</span>.
                          </p>
                          <p className="text-[10px] text-[#86868b] leading-relaxed">
                            Note: A track can have multiple sponsors, but only one sponsor can acquire the naming rights. The Conference Chair confirms track assignment upon accepting the offer.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Pledged validation warning if below min */}
                  {pledgedAmount < selectedPackage.minAmount && (
                    <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 text-[11px] flex items-start gap-2">
                      <span>⚠️</span>
                      <span>
                        Your pledge (${pledgedAmount.toLocaleString()}) is below the chair's minimum
                        requirement of ${selectedPackage.minAmount.toLocaleString()}. While the
                        chair can review custom proposals, packages with standard minimum pledges
                        receive review priority.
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
                      className="px-6 py-2.5 text-xs font-semibold rounded-xl bg-[#fcd386] text-[#1d1d1f] hover:opacity-90 cursor-pointer transition shadow"
                    >
                      Submit Sponsorship Application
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
                  Exhibition Floorplan · SIGMOD 2026 Hall 2
                </h3>
                <p className="text-xs text-[#86868b]">
                  Assigned Space:{" "}
                  <span className="text-[#fcd386] font-semibold">Booth #B-104 ({companyName})</span>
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

            {/* Visual Floorplan Grid */}
            <div className="p-4 rounded-xl border border-white/10 bg-black/30 space-y-3">
              <div className="text-center text-[11px] font-mono text-[#86868b] border-b border-dashed border-white/10 pb-2">
                ▲ MAIN GRAND BALLROOM & KEYNOTE AUDITORIUM ENTRANCE ▲
              </div>
              <div className="grid grid-cols-4 gap-3 py-4 text-center text-xs">
                <div className="p-4 rounded-lg border border-white/10 bg-white/[0.02] text-[#86868b]">
                  <div className="font-mono text-[10px]">#B-101</div>
                  <div className="text-[11px] font-medium text-white/70">ByteWave Cloud</div>
                </div>
                <div className="p-4 rounded-lg border border-white/10 bg-white/[0.02] text-[#86868b]">
                  <div className="font-mono text-[10px]">#B-102</div>
                  <div className="text-[11px] font-medium text-white/70">Nordlight IO</div>
                </div>
                <div className="p-4 rounded-lg border border-white/10 bg-white/[0.02] text-[#86868b]">
                  <div className="font-mono text-[10px]">#B-103</div>
                  <div className="text-[11px] font-medium text-white/70">Orbit Labs</div>
                </div>
                {/* YOUR ASSIGNED BOOTH HIGHLIGHTED */}
                <div className="p-4 rounded-lg border-2 border-[#fcd386] bg-[#fcd386]/10 text-[#fcd386] shadow-lg relative">
                  <div className="absolute -top-2 right-2 px-1.5 py-0.2 rounded bg-[#fcd386] text-[#1d1d1f] text-[9px] font-bold">
                    YOUR BOOTH
                  </div>
                  <div className="font-mono text-[10px] font-bold">#B-104</div>
                  <div className="text-[11px] font-bold text-white mt-0.5">{companyName}</div>
                  <div className="text-[9px] opacity-80">3x3m · Prime Location</div>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3 text-center text-xs opacity-60">
                <div className="p-3 rounded-lg border border-white/5 bg-white/[0.01]">#B-105</div>
                <div className="p-3 rounded-lg border border-white/5 bg-white/[0.01]">#B-106</div>
                <div className="p-3 rounded-lg border border-white/5 bg-white/[0.01]">#B-107</div>
                <div className="p-3 rounded-lg border border-white/5 bg-white/[0.01]">#B-108</div>
              </div>
              <div className="text-center text-[10px] font-mono text-[#86868b] border-t border-dashed border-white/10 pt-2">
                ▼ POSTER SESSIONS & NETWORKING LOUNGE ▼
              </div>
            </div>

            <div className="text-xs text-[#86868b] flex justify-between items-center pt-2">
              <span>Standard move-in starts June 19, 2026 at 08:00 EST.</span>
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
