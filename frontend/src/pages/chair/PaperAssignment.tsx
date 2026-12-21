import { useCallback, useEffect, useState } from "react";
import { Btn, Tag, Card, Stat, Bar } from "@/components/ui";
import { assignmentApi, resolveConference } from "@/api/assignmentApi";
import type {
  AssignmentBoardDto,
  CommitteeInvitationDto,
  CommitteeMemberDto,
  ReviewerCandidateDto,
} from "@/types/assignment";

const BID_LABELS: Record<string, string> = {
  EAGER: "Eager",
  WILLING: "Willing",
  NOT_WILLING: "Not Willing",
};

const CONFLICT_LABELS: Record<string, string> = {
  OWN_PAPER: "Own Paper",
  DECLARED: "Declared COI",
  COAUTHOR: "Co-Author COI",
};

const displayName = (r: { title: string | null; firstName: string; lastName: string }) =>
  `${r.title ? `${r.title} ` : ""}${r.firstName} ${r.lastName}`;

type Toast = { kind: "ok" | "error"; text: string } | null;

// Keyed by conference so switching conferences starts from a fresh state.
export const Assign = ({ conference = "SIGMOD 2026" }: { conference?: string }) => (
  <AssignPage key={conference} conference={conference} />
);

const AssignPage = ({ conference }: { conference: string }) => {
  const [conferenceId, setConferenceId] = useState<number | null>(null);
  const [board, setBoard] = useState<AssignmentBoardDto | null>(null);
  // Candidates are stored with the paper they belong to, so a stale list is never shown
  const [candidateState, setCandidateState] = useState<{ paperId: number; list: ReviewerCandidateDto[] } | null>(null);
  const [committee, setCommittee] = useState<CommitteeMemberDto[]>([]);
  const [invitations, setInvitations] = useState<CommitteeInvitationDto[]>([]);
  const [selectedPaperId, setSelectedPaperId] = useState<number | null>(null);
  const [filterTrackId, setFilterTrackId] = useState<number | null>(null);
  const [showCommittee, setShowCommittee] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [busyReviewer, setBusyReviewer] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  const showToast = (kind: "ok" | "error", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4500);
  };

  const reloadBoard = useCallback(async (cid: number) => {
    const data = await assignmentApi.getAssignmentBoard(cid);
    setBoard(data);
    return data;
  }, []);

  // Load the chair's conference, then the assignment board and committee
  useEffect(() => {
    let cancelled = false;

    assignmentApi
      .listChairConferences()
      .then(async (list) => {
        const conf = resolveConference(conference, list);
        if (!conf) throw new Error(`You are not the chair of ${conference}.`);
        const [data, members, invites] = await Promise.all([
          assignmentApi.getAssignmentBoard(conf.conferenceId),
          assignmentApi.listCommittee(conf.conferenceId),
          assignmentApi.listCommitteeInvitations(conf.conferenceId),
        ]);
        if (cancelled) return;
        setConferenceId(conf.conferenceId);
        setBoard(data);
        setCommittee(members);
        setInvitations(invites);
        setSelectedPaperId(data.papers[0]?.paperId ?? null);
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
  }, [conference]);

  // Load the reviewer candidates of the selected paper
  useEffect(() => {
    if (selectedPaperId === null) return;
    let cancelled = false;
    assignmentApi
      .listCandidates(selectedPaperId)
      .then((list) => {
        if (!cancelled) setCandidateState({ paperId: selectedPaperId, list });
      })
      .catch((err: Error) => {
        if (!cancelled) showToast("error", err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedPaperId]);

  const selectedPaper = board?.papers.find((p) => p.paperId === selectedPaperId) ?? null;
  const candidates =
    candidateState && candidateState.paperId === selectedPaperId ? candidateState.list : [];

  const setCandidates = (list: ReviewerCandidateDto[]) => {
    if (selectedPaperId !== null) setCandidateState({ paperId: selectedPaperId, list });
  };

  const refreshAfterChange = async (list: ReviewerCandidateDto[]) => {
    setCandidates(list);
    if (conferenceId !== null) {
      await reloadBoard(conferenceId);
      setCommittee(await assignmentApi.listCommittee(conferenceId));
    }
  };

  const handleAssign = async (rev: ReviewerCandidateDto) => {
    if (!selectedPaper) return;
    if (selectedPaper.assignedReviewers >= selectedPaper.requiredReviewers) {
      showToast(
        "error",
        `"${selectedPaper.title}" already has all ${selectedPaper.requiredReviewers} required reviewers.`,
      );
      return;
    }
    setBusyReviewer(rev.reviewerId);
    try {
      const list = await assignmentApi.assignReviewer(selectedPaper.paperId, rev.reviewerId);
      await refreshAfterChange(list);
      showToast("ok", `Assigned ${displayName(rev)} to "${selectedPaper.title}".`);
    } catch (err) {
      showToast("error", (err as Error).message);
    } finally {
      setBusyReviewer(null);
    }
  };

  const handleUnassign = async (rev: ReviewerCandidateDto) => {
    if (!selectedPaper) return;
    setBusyReviewer(rev.reviewerId);
    try {
      const list = await assignmentApi.unassignReviewer(selectedPaper.paperId, rev.reviewerId);
      await refreshAfterChange(list);
      showToast("ok", `Removed ${displayName(rev)} from "${selectedPaper.title}".`);
    } catch (err) {
      showToast("error", (err as Error).message);
    } finally {
      setBusyReviewer(null);
    }
  };

  const handleInviteMember = async () => {
    if (conferenceId === null || !newMemberEmail.trim()) return;
    const email = newMemberEmail.trim();
    try {
      setInvitations(await assignmentApi.inviteCommitteeMember(conferenceId, email));
      setNewMemberEmail("");
      showToast("ok", `Invitation sent to ${email}. They join the committee once they accept it.`);
    } catch (err) {
      showToast("error", (err as Error).message);
    }
  };

  const handleWithdrawInvitation = async (inv: CommitteeInvitationDto) => {
    if (conferenceId === null) return;
    try {
      setInvitations(await assignmentApi.withdrawCommitteeInvitation(conferenceId, inv.reviewerId));
      showToast("ok", `Invitation to ${inv.firstName} ${inv.lastName} withdrawn.`);
    } catch (err) {
      showToast("error", (err as Error).message);
    }
  };

  const pendingInvites = invitations.filter((i) => i.status === "Pending");

  const handleRemoveMember = async (member: CommitteeMemberDto) => {
    if (conferenceId === null) return;
    try {
      setCommittee(await assignmentApi.removeCommitteeMember(conferenceId, member.reviewerId));
      showToast("ok", `${displayName(member)} left the program committee.`);
      if (selectedPaperId !== null) setCandidates(await assignmentApi.listCandidates(selectedPaperId));
    } catch (err) {
      showToast("error", (err as Error).message);
    }
  };

  if (loading) {
    return <div className="text-sm text-[#86868b] p-6">Loading paper assignments for {conference}…</div>;
  }

  if (loadError || !board) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-sm text-[#86868b]">
        <div className="text-[#f2e7d5] font-medium mb-1">Paper assignment is not available</div>
        {loadError ?? "No data."}
      </div>
    );
  }

  const filteredPapers =
    filterTrackId === null ? board.papers : board.papers.filter((p) => p.trackId === filterTrackId);

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between ${toast.kind === "ok"
              ? "border-[#fcd386]/30 bg-[#fcd386]/10 text-[#fcd386]"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
            }`}
        >
          <span>{toast.text}</span>
          <button onClick={() => setToast(null)} className="cursor-pointer font-bold ml-4 hover:opacity-80">
            ✕
          </button>
        </div>
      )}

      {/* Top Stats */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Stat k="Submissions" v={`${board.stats.totalSubmissions}`} s={board.conferenceName} />
        <Stat
          k={`Fully Assigned (${board.stats.requiredReviewers}/${board.stats.requiredReviewers})`}
          v={`${board.stats.fullyAssigned}`}
          s="Ready for evaluation"
        />
        <Stat k="Pending Reviewers" v={`${board.stats.pendingReviewers}`} s="Needs assignment" />
      </div>

      {board.stats.adminHandled > 0 && (
        <div className="px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200">
          <strong className="text-amber-300">Conflict of interest:</strong>{" "}
          {board.stats.adminHandled === 1
            ? "1 paper you wrote is not shown here."
            : `${board.stats.adminHandled} papers you wrote are not shown here.`}{" "}
          An administrator assigns its reviewers and makes the decision.
        </div>
      )}

      {/* Program Committee (Serves_On) */}
      <Card
        title={`Program Committee · ${committee.length} Members${pendingInvites.length ? ` · ${pendingInvites.length} Invited` : ""}`}
        action={
          <Btn onClick={() => setShowCommittee((v) => !v)}>{showCommittee ? "Hide" : "Manage"}</Btn>
        }
      >
        {!showCommittee ? (
          <div className="flex flex-wrap gap-1.5">
            {committee.map((m) => (
              <Tag key={m.reviewerId}>
                {displayName(m)} · {m.assignedCount}/{m.workloadCap}
              </Tag>
            ))}
            {pendingInvites.map((i) => (
              <Tag key={`inv-${i.reviewerId}`}>
                {i.firstName} {i.lastName} · invited
              </Tag>
            ))}
            {committee.length === 0 && (
              <span className="text-xs text-[#e35d5b] italic">
                No reviewers on the committee yet. Invite members to open bidding.
              </span>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <form
              className="flex flex-col sm:flex-row gap-2"
              onSubmit={(ev) => {
                ev.preventDefault();
                void handleInviteMember();
              }}
            >
              <input
                type="email"
                value={newMemberEmail}
                onChange={(ev) => setNewMemberEmail(ev.target.value)}
                placeholder="Registered user's e-mail, e.g. elif.kaya@demo.convene.org"
                className="flex-1 rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2 text-sm outline-none focus:border-[#f2e7d5]"
              />
              <button
                type="submit"
                className="px-4 py-2 text-sm rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold hover:opacity-90 cursor-pointer"
              >
                + Send Invitation
              </button>
            </form>
            <p className="text-xs text-[#86868b] -mt-2">
              The user gets an invitation on their Invitations page and joins the committee only after accepting it.
            </p>
            {invitations.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
                  Invitations
                </div>
                <div className="divide-y divide-white/10 rounded-xl border border-white/10">
                  {invitations.map((i) => (
                    <div key={i.reviewerId} className="px-3 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
                      <div className="min-w-0">
                        <div className="text-sm text-[#f2e7d5]">
                          {i.firstName} {i.lastName}{" "}
                          <span className="text-xs text-[#86868b]">· {i.affiliation ?? "—"}</span>
                        </div>
                        <div className="text-xs text-[#86868b] truncate">
                          {i.email} · invited {i.invitedAt.slice(0, 10)}
                          {i.respondedAt ? ` · answered ${i.respondedAt.slice(0, 10)}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs shrink-0">
                        <span className={i.status === "Pending" ? "text-amber-300" : "text-rose-300"}>
                          {i.status === "Pending" ? "Awaiting response" : "Declined"}
                        </span>
                        {i.status === "Pending" ? (
                          <button
                            type="button"
                            onClick={() => void handleWithdrawInvitation(i)}
                            className="px-2.5 py-1 rounded-lg border border-white/10 text-[#86868b] hover:border-rose-500/50 hover:text-rose-200 cursor-pointer"
                          >
                            Withdraw
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setNewMemberEmail(i.email);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-white/10 text-[#86868b] hover:border-[#fcd386] hover:text-[#f2e7d5] cursor-pointer"
                            title="Put the e-mail in the form to invite them again"
                          >
                            Invite again
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="divide-y divide-white/10">
              {committee.map((m) => (
                <div key={m.reviewerId} className="py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
                  <div className="min-w-0">
                    <div className="text-sm text-[#f2e7d5]">
                      {displayName(m)} <span className="text-xs text-[#86868b]">· {m.affiliation ?? "—"}</span>
                    </div>
                    <div className="text-xs text-[#86868b] truncate">
                      {m.email} · Expertise: {m.expertise ?? "—"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs shrink-0">
                    <span className="text-[#86868b]">{m.bidCount} bids</span>
                    <span className="font-mono text-[#f2e7d5]">
                      Load {m.assignedCount}/{m.workloadCap}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m)}
                      className="px-2.5 py-1 rounded-lg border border-white/10 text-[#86868b] hover:border-rose-500/50 hover:text-rose-200 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Paper Submissions Table */}
        <div className="lg:col-span-7 space-y-4">
          <Card title="Papers Requiring Reviewer Assignment">
            <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
              {[{ trackId: null as number | null, name: "All" }, ...board.tracks].map((t) => (
                <button
                  key={t.trackId ?? "all"}
                  onClick={() => setFilterTrackId(t.trackId)}
                  className={`px-2.5 py-1 text-xs rounded-lg border transition cursor-pointer whitespace-nowrap ${filterTrackId === t.trackId
                      ? "bg-[#fcd386] text-[#1d1d1f] font-medium border-[#fcd386]"
                      : "border-[#4d4d4d] text-[#86868b] hover:border-[#fcd386]"
                    }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            {filteredPapers.length === 0 && (
              <div className="text-sm text-[#86868b] py-6 text-center">No papers in this track.</div>
            )}

            <div className="divide-y divide-white/10">
              {filteredPapers.map((p) => {
                const isSelected = p.paperId === selectedPaperId;
                const complete = p.assignedReviewers >= p.requiredReviewers;
                return (
                  <div
                    key={p.paperId}
                    className={`py-3.5 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isSelected ? "bg-white/[0.04] -mx-5 px-5 rounded-xl border border-white/10" : ""
                      }`}
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#86868b]">#{p.paperId}</span>
                        <span className="font-medium text-[#f2e7d5] truncate text-sm">{p.title}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#86868b]">
                        <Tag>{p.trackName}</Tag>
                        <span>Authors: {p.authors ?? "—"}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {p.assignedReviewerNames.map((rev) => (
                          <Tag key={rev} dark>
                            {rev.split(" ").slice(-1)[0]}
                          </Tag>
                        ))}
                        {p.assignedReviewerNames.length === 0 && (
                          <span className="text-xs text-[#e35d5b] italic">No reviewers assigned</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <Tag dark={complete}>
                        {p.assignedReviewers}/{p.requiredReviewers} Assigned
                      </Tag>
                      <Btn solid={isSelected} onClick={() => setSelectedPaperId(p.paperId)}>
                        {isSelected ? "Assigning →" : "Assign"}
                      </Btn>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right: Focused Reviewer Assignment Tool */}
        <div className="lg:col-span-5 space-y-6">
          {selectedPaper ? (
            <Card
              title={`Assign Reviewers · Paper #${selectedPaper.paperId}`}
              action={
                <Tag dark>
                  {selectedPaper.assignedReviewers}/{selectedPaper.requiredReviewers} Assigned
                </Tag>
              }
            >
              <div className="mb-4 pb-3 border-b border-white/10">
                <div className="text-sm font-semibold text-[#f2e7d5]">{selectedPaper.title}</div>
                <div className="text-xs text-[#86868b] mt-1">
                  Track: <span className="text-[#f2e7d5]">{selectedPaper.trackName}</span> · Authors:{" "}
                  {selectedPaper.authors ?? "—"}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#fcd386]/10 border border-[#fcd386]/25 text-xs text-[#fcd386] mb-4 flex items-center gap-2">
                <span>💡</span>
                <span>
                  System Recommendation: reviewers who bid <strong>Eager</strong> or <strong>Willing</strong>,
                  have no conflict and are under the workload limit are suggested first.
                </span>
              </div>

              {candidates.length === 0 && (
                <div className="text-xs text-[#86868b] py-4 text-center">
                  No program committee members yet.
                </div>
              )}

              <div className="space-y-3">
                {candidates.map((rev) => {
                  const isAssigned = rev.assigned;
                  const isAtCap = rev.assignedCount >= rev.workloadCap;
                  const isBlocked = !isAssigned && (!!rev.conflictType || isAtCap);
                  const bid = rev.bidLevel ? BID_LABELS[rev.bidLevel] : "No Bid";
                  const isEager = rev.suggested && rev.bidLevel === "EAGER";
                  const isWilling = rev.suggested && rev.bidLevel === "WILLING";
                  const busy = busyReviewer === rev.reviewerId;

                  return (
                    <div
                      key={rev.reviewerId}
                      className={`p-3 rounded-xl border transition ${isAssigned
                          ? "border-[#fcd386]/40 bg-[#fcd386]/5"
                          : isBlocked
                            ? "border-white/5 bg-white/[0.01] opacity-75"
                            : isEager
                              ? "border-[#fcd386]/30 bg-[#fcd386]/[0.03]"
                              : "border-white/10 bg-white/[0.02]"
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <div className="text-sm font-medium text-[#f2e7d5] flex items-center gap-1.5 flex-wrap">
                            {displayName(rev)}
                            {isAssigned && <Tag dark>Assigned</Tag>}
                            {isEager && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-[#fcd386]/20 text-[#fcd386] font-semibold border border-[#fcd386]/30">
                                ★ Suggested: Eager
                              </span>
                            )}
                            {isWilling && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-[#f2e7d5] font-semibold border border-white/20">
                                ✓ Suggested: Willing
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#86868b]">{rev.affiliation ?? "—"}</div>
                          {rev.expertise && (
                            <div className="text-[11px] text-[#86868b]/80 mt-0.5">Expertise: {rev.expertise}</div>
                          )}
                        </div>

                        {/* Action Button */}
                        {isAssigned ? (
                          rev.reviewSubmitted ? (
                            <button
                              disabled
                              className="px-3 py-1.5 text-xs rounded-xl border border-white/10 text-[#86868b] opacity-60 cursor-not-allowed"
                            >
                              Reviewed
                            </button>
                          ) : (
                            <Btn onClick={() => handleUnassign(rev)}>{busy ? "…" : "Remove"}</Btn>
                          )
                        ) : isBlocked ? (
                          <button
                            disabled
                            className="px-3 py-1.5 text-xs rounded-xl border border-white/10 text-[#86868b] opacity-50 cursor-not-allowed"
                          >
                            Blocked
                          </button>
                        ) : (
                          <Btn solid onClick={() => handleAssign(rev)}>
                            {busy ? "…" : "+ Assign"}
                          </Btn>
                        )}
                      </div>

                      {/* Metadata: Bid, Workload & COI */}
                      <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-white/5">
                        <div>
                          <span className="text-[#86868b]">Bid: </span>
                          <Tag dark={rev.bidLevel === "EAGER"}>{bid}</Tag>
                        </div>
                        <div className="text-right">
                          <span className="text-[#86868b]">Load: </span>
                          <span className={`font-mono font-medium ${isAtCap ? "text-[#fcd386]" : "text-[#f2e7d5]"}`}>
                            {rev.assignedCount}/{rev.workloadCap}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2">
                        <Bar pct={Math.min(100, (rev.assignedCount / rev.workloadCap) * 100)} />
                      </div>

                      {/* COI Warning */}
                      {rev.conflictType ? (
                        <div className="mt-2 text-[11px] text-[#e35d5b] bg-[#e35d5b]/10 p-1.5 rounded-lg flex items-center gap-1.5 font-medium">
                          <span>⚠ {CONFLICT_LABELS[rev.conflictType]}:</span>
                          <span>{rev.conflictReason}</span>
                        </div>
                      ) : isAtCap && !isAssigned ? (
                        <div className="mt-2 text-[11px] text-[#86868b] bg-white/5 p-1.5 rounded-lg">
                          Reviewer workload limit reached ({rev.workloadCap}/{rev.workloadCap}).
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </Card>
          ) : (
            <Card title="Assign Reviewers">
              <div className="text-xs text-[#86868b]">Select a paper to assign reviewers.</div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
