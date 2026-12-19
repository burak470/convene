import { useCallback, useEffect, useMemo, useState } from "react";
import { Btn, Tag, Card, Stat } from "@/components/ui";
import { assignmentApi, resolveConference } from "@/api/assignmentApi";
import type { BidChoice, BidChoiceRequest, BiddingOverviewDto } from "@/types/assignment";

const CHOICE_LABELS: Record<BidChoice, string> = {
  EAGER: "Eager",
  WILLING: "Willing",
  NOT_WILLING: "Not Willing",
  CONFLICT: "Conflict of Interest",
};

const CHOICE_ORDER: BidChoice[] = ["EAGER", "WILLING", "NOT_WILLING", "CONFLICT"];

const COI_REASONS = [
  "Same Institution / Current Affiliation",
  "Recent Co-Author / Collaborator (< 24 months)",
  "Advisor / Advisee Relationship",
  "Personal / Financial Ties",
  "Outside Area of Expertise",
];

type Toast = { kind: "ok" | "error"; text: string } | null;

// Keyed by conference so switching conferences starts from a fresh state.
export const Bid = ({ conference = "SIGMOD 2026" }: { conference?: string }) => (
  <BidPage key={conference} conference={conference} />
);

const BidPage = ({ conference }: { conference: string }) => {
  const [conferenceId, setConferenceId] = useState<number | null>(null);
  const [overview, setOverview] = useState<BiddingOverviewDto | null>(null);
  const [choices, setChoices] = useState<Record<number, BidChoice | null>>({});
  const [coiReasons, setCoiReasons] = useState<Record<number, string>>({});
  const [expandedAbstracts, setExpandedAbstracts] = useState<Record<number, boolean>>({});
  const [newExpertise, setNewExpertise] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  const showToast = (kind: "ok" | "error", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 5000);
  };

  const applyOverview = useCallback((data: BiddingOverviewDto) => {
    setOverview(data);
    setChoices(Object.fromEntries(data.papers.map((p) => [p.paperId, p.currentChoice])));
    setCoiReasons(
      Object.fromEntries(
        data.papers.filter((p) => p.conflictReason).map((p) => [p.paperId, p.conflictReason as string]),
      ),
    );
  }, []);

  useEffect(() => {
    let cancelled = false;

    assignmentApi
      .listCommitteeConferences()
      .then(async (list) => {
        const conf = resolveConference(conference, list);
        if (!conf) {
          throw new Error(`You do not serve on the program committee of ${conference}.`);
        }
        const data = await assignmentApi.getBidding(conf.conferenceId);
        if (!cancelled) {
          setConferenceId(conf.conferenceId);
          applyOverview(data);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [conference, applyOverview]);

  const papers = useMemo(() => overview?.papers ?? [], [overview]);
  const venue = overview?.summary.conferenceName ?? conference;

  // Changes that differ from what is stored in the database
  const pendingChanges = useMemo<BidChoiceRequest[]>(() => {
    return papers.flatMap((p) => {
      const local = choices[p.paperId] ?? null;
      const reason = coiReasons[p.paperId];
      const choiceChanged = local !== p.currentChoice;
      const reasonChanged = local === "CONFLICT" && (reason ?? null) !== p.conflictReason;
      if (!choiceChanged && !reasonChanged) return [];
      return [{ paperId: p.paperId, choice: local ?? "NONE", reason: local === "CONFLICT" ? reason : undefined }];
    });
  }, [papers, choices, coiReasons]);

  const setBidPreference = (paperId: number, choice: BidChoice) => {
    setChoices((prev) => ({ ...prev, [paperId]: prev[paperId] === choice ? null : choice }));
    if (choice === "CONFLICT" && !coiReasons[paperId]) {
      setCoiReasons((prev) => ({ ...prev, [paperId]: COI_REASONS[0] }));
    }
  };

  const toggleAbstract = (paperId: number) => {
    setExpandedAbstracts((prev) => ({ ...prev, [paperId]: !prev[paperId] }));
  };

  const counts = useMemo(() => {
    const values = papers.map((p) => choices[p.paperId]);
    return {
      eager: values.filter((c) => c === "EAGER").length,
      willing: values.filter((c) => c === "WILLING").length,
      notWilling: values.filter((c) => c === "NOT_WILLING").length,
      coi: values.filter((c) => c === "CONFLICT").length,
      autoCoi: papers.filter((p) => p.autoConflictType).length,
    };
  }, [papers, choices]);

  const handleSaveBids = async () => {
    if (conferenceId === null) return;
    if (pendingChanges.length === 0) {
      showToast("ok", "No changes to save.");
      return;
    }
    setSaving(true);
    try {
      const data = await assignmentApi.saveBidding(conferenceId, pendingChanges);
      applyOverview(data);
      const s = data.summary;
      showToast(
        "ok",
        `Preferences saved for ${s.conferenceName}: ${s.eagerCount} Eager, ${s.willingCount} Willing, ${s.notWillingCount} Not Willing and ${s.conflictCount} Conflict(s) of Interest stored.`,
      );
    } catch (err) {
      showToast("error", `Nothing was saved. ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddExpertise = async () => {
    const value = newExpertise.trim();
    if (!value) return;
    try {
      const list = await assignmentApi.addExpertise(value);
      setOverview((prev) => (prev ? { ...prev, expertise: list } : prev));
      setNewExpertise("");
    } catch (err) {
      showToast("error", (err as Error).message);
    }
  };

  const handleRemoveExpertise = async (value: string) => {
    try {
      const list = await assignmentApi.removeExpertise(value);
      setOverview((prev) => (prev ? { ...prev, expertise: list } : prev));
    } catch (err) {
      showToast("error", (err as Error).message);
    }
  };

  if (loading) {
    return <div className="text-sm text-[#86868b] p-6">Loading bidding queue for {conference}…</div>;
  }

  if (loadError || !overview) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-sm text-[#86868b]">
        <div className="text-[#f2e7d5] font-medium mb-1">Bidding is not available</div>
        {loadError ?? "No data."}
      </div>
    );
  }

  const expertiseMatches = papers.filter((p) => p.matchesExpertise).length;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`flex items-center justify-between p-4 rounded-xl border text-sm ${toast.kind === "ok"
              ? "border-[#fcd386] bg-[#fcd386]/10 text-[#fcd386]"
              : "border-rose-500/50 bg-rose-500/10 text-rose-200"
            }`}
        >
          <div className="flex items-center gap-2">
            <span className="font-bold">{toast.kind === "ok" ? "✓" : "⚠"}</span>
            <span>{toast.text}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-xs text-[#86868b] hover:text-white cursor-pointer ml-4 font-mono"
          >
            ✕
          </button>
        </div>
      )}

      {/* Conference Context & Bidding Guidelines */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-[#86868b] mb-1">Venue: {venue}</div>
            <div className="text-sm font-medium text-[#f2e7d5]">
              Declare bidding preferences and conflicts of interest
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Tag dark>{papers.length} Papers Open for Bidding</Tag>
            <Tag>
              Workload: {overview.summary.assignedCount} / {overview.summary.workloadCap}
            </Tag>
          </div>
        </div>
        <p className="text-xs text-[#86868b] border-t border-white/5 pt-3 leading-relaxed">
          Express your bidding preferences for papers submitted to {venue}. Your own submissions are
          not listed. If you have personal or institutional ties with an author, or are a recent
          collaborator, select <strong className="text-[#fcd386]">Conflict of Interest</strong>; the
          database will then refuse any assignment of that paper to you. Earlier co-authorships are
          detected automatically.
        </p>
      </div>

      {/* Real-Time Bidding Summary Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Stat k="Eager Bids" v={`${counts.eager}`} s="High preference" />
        <Stat k="Willing Bids" v={`${counts.willing}`} s="Acceptable workload" />
        <Stat k="Not Willing Bids" v={`${counts.notWilling}`} s="Low preference" />
        <Stat
          k="Conflicts (COI)"
          v={`${counts.coi}`}
          s={counts.autoCoi > 0 ? `+${counts.autoCoi} detected automatically` : "Assignment blocked"}
        />
      </div>

      {/* Areas of Expertise (ReviewerExpertise) */}
      <Card
        title="Your Areas of Expertise"
        action={<span className="text-xs text-[#86868b]">{expertiseMatches} matching papers</span>}
      >
        <div className="flex flex-wrap items-center gap-2">
          {overview.expertise.length === 0 && (
            <span className="text-xs text-[#86868b] italic">No expertise areas recorded yet.</span>
          )}
          {overview.expertise.map((e) => (
            <span
              key={e}
              className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border border-[#fcd386]/40 bg-[#fcd386]/10 text-[#fcd386]"
            >
              {e}
              <button
                type="button"
                onClick={() => handleRemoveExpertise(e)}
                className="text-[#fcd386]/70 hover:text-white cursor-pointer"
                aria-label={`Remove ${e}`}
              >
                ✕
              </button>
            </span>
          ))}
          <form
            className="flex items-center gap-2 ml-auto"
            onSubmit={(ev) => {
              ev.preventDefault();
              void handleAddExpertise();
            }}
          >
            <input
              value={newExpertise}
              onChange={(ev) => setNewExpertise(ev.target.value)}
              maxLength={120}
              placeholder="e.g. Query Processing"
              className="rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-1.5 text-xs outline-none focus:border-[#f2e7d5]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs rounded-xl border border-[#4d4d4d] text-[#f2e7d5] hover:border-[#fcd386] cursor-pointer"
            >
              + Add
            </button>
          </form>
        </div>
        <p className="text-[11px] text-[#86868b] mt-3">
          Papers whose track or keywords match these areas are marked below.
        </p>
      </Card>

      {/* Bidding Papers List */}
      <Card
        title={`Submitted Abstracts for Review Bidding · ${venue}`}
        action={
          <Btn solid onClick={handleSaveBids}>
            {saving ? "Saving…" : `Save Bids & COI${pendingChanges.length ? ` (${pendingChanges.length})` : ""}`}
          </Btn>
        }
      >
        <p className="text-xs text-[#86868b] mb-4">
          Select your bid for each paper. Click an active option again to clear it.
        </p>

        {papers.length === 0 && (
          <div className="text-sm text-[#86868b] py-6 text-center">
            No papers have been submitted to {venue} yet.
          </div>
        )}

        <div className="divide-y divide-white/10">
          {papers.map((paper) => {
            const currentBid = choices[paper.paperId] ?? null;
            const isCOI = currentBid === "CONFLICT";
            const isAbstractOpen = expandedAbstracts[paper.paperId];
            const isDirty = pendingChanges.some((c) => c.paperId === paper.paperId);

            return (
              <div key={paper.paperId} className="py-4 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Left: Paper info & authors */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#86868b]">#P-{paper.paperId}</span>
                      <h4 className="font-medium text-sm text-[#f2e7d5]">{paper.title}</h4>
                      <Tag>{paper.trackName}</Tag>
                      {paper.matchesExpertise && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-[#fcd386]/10 text-[#fcd386] border border-[#fcd386]/30 font-medium">
                          ★ Matches your expertise
                        </span>
                      )}
                      {paper.autoConflictType === "COAUTHOR" && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 font-medium">
                          ⚡ Automatic Co-Author COI
                        </span>
                      )}
                      {isCOI && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/30 font-medium">
                          ⚠ Conflict of Interest Declared
                        </span>
                      )}
                      {isDirty && <span className="text-[11px] text-[#fcd386] italic">unsaved</span>}
                    </div>
                    <div className="text-xs text-[#86868b] flex flex-wrap items-center gap-2">
                      <span>
                        Authors: <strong className="text-[#f2e7d5]/90">{paper.authors ?? "—"}</strong>
                      </span>
                      <span>·</span>
                      <span>Affiliation: {paper.affiliations ?? "—"}</span>
                      <span>·</span>
                      <button
                        type="button"
                        onClick={() => toggleAbstract(paper.paperId)}
                        className="text-[#fcd386] underline hover:opacity-80 cursor-pointer"
                      >
                        {isAbstractOpen ? "Hide Abstract" : "Read Abstract"}
                      </button>
                    </div>
                    {paper.autoConflictType && (
                      <div className="text-[11px] text-rose-300/80">
                        {paper.autoConflictReason}. The chair cannot assign this paper to you.
                      </div>
                    )}
                  </div>

                  {/* Right: Bidding Buttons (eager / willing / not willing / COI) */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {CHOICE_ORDER.map((opt) => {
                      const isActive = currentBid === opt;
                      const isConflictButton = opt === "CONFLICT";

                      let btnStyle =
                        "border-[#4d4d4d] bg-[#2d2d2d] text-[#86868b] hover:border-[#fcd386] hover:text-[#f2e7d5]";
                      if (isActive) {
                        if (isConflictButton) {
                          btnStyle = "bg-rose-500/20 text-rose-200 border-rose-500/60 font-semibold shadow-sm";
                        } else if (opt === "EAGER") {
                          btnStyle = "bg-[#fcd386] text-[#1d1d1f] border-[#fcd386] font-semibold shadow-sm";
                        } else {
                          btnStyle = "bg-white/10 text-[#f2e7d5] border-white/30 font-semibold";
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setBidPreference(paper.paperId, opt)}
                          className={`px-3 py-1.5 text-xs rounded-xl border transition cursor-pointer flex items-center gap-1.5 ${btnStyle}`}
                        >
                          {isConflictButton && <span>⚠</span>}
                          <span>{CHOICE_LABELS[opt]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Expandable Abstract Preview */}
                {isAbstractOpen && (
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 text-xs text-[#86868b] leading-relaxed">
                    <strong className="text-[#f2e7d5] block mb-1">Abstract:</strong>
                    {paper.abstractText ?? "No abstract provided."}
                  </div>
                )}

                {/* Conflict of Interest Details Row if Selected */}
                {isCOI && (
                  <div className="p-3.5 rounded-xl bg-rose-500/[0.05] border border-rose-500/20 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs font-medium text-rose-300">
                        Specify Conflict of Interest Reason:
                      </span>
                      <span className="text-[11px] font-mono text-rose-300/80">
                        DeclaresConflict → ReviewerConflicts
                      </span>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {COI_REASONS.map((reason) => {
                        const isReasonSelected = coiReasons[paper.paperId] === reason;
                        return (
                          <button
                            key={reason}
                            type="button"
                            onClick={() => setCoiReasons((prev) => ({ ...prev, [paper.paperId]: reason }))}
                            className={`p-2 rounded-lg text-left text-xs border transition cursor-pointer ${isReasonSelected
                                ? "bg-rose-500/20 border-rose-500/50 text-rose-200 font-medium"
                                : "bg-black/20 border-white/5 text-[#86868b] hover:border-white/20"
                              }`}
                          >
                            <span className="mr-1.5">{isReasonSelected ? "●" : "○"}</span>
                            {reason}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Save Bar */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div className="text-xs text-[#86868b]">
            {pendingChanges.length > 0
              ? `${pendingChanges.length} unsaved change(s). All of them are stored together, or none if one is rejected.`
              : "All preferences are saved."}
          </div>
          <Btn solid onClick={handleSaveBids}>
            {saving ? "Saving…" : "Save Bids & COI Disclosures"}
          </Btn>
        </div>
      </Card>
    </div>
  );
};

export const Coi = () => <Bid />;
