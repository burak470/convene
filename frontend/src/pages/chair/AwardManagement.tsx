import { useEffect, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  RotateCcw,
  Star,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { Tag } from "@/components/ui";
import type { ConfSponsorshipApplication } from "@/types/app";
import { defaultSponsorshipApplications } from "@/data/mockData";
import { chairApi, resolveConferenceId, USE_MOCK } from "@/api";
import { useConference } from "@/context/ConferenceContext";
import type { ApprovedSponsorshipOptionDTO, AwardDTO } from "@/types/models";

interface AwardCandidatePaper {
  id: number;
  title: string;
  track: string;
  authors: string;
  avgScore: number;
  reviewCount: number;
  abstract: string;
}

const mockAwardPapers: AwardCandidatePaper[] = [
  {
    id: 1,
    title: "Adaptive Indexing for Streaming Data",
    track: "Storage Systems",
    authors: "E. Ceran, A. Gül, D. Sönmez",
    avgScore: 9.2,
    reviewCount: 3,
    abstract:
      "Novel indexing structure dynamically balancing write throughput and query latency in streaming memory.",
  },
  {
    id: 2,
    title: "Learned Cardinality Estimation at Scale",
    track: "Query Processing",
    authors: "B. Oral, S. Öz, M. Rossi",
    avgScore: 8.9,
    reviewCount: 3,
    abstract:
      "Practical learned database optimizer component with sub-millisecond inference time on complex join predicates.",
  },
  {
    id: 3,
    title: "Distributed Snapshot Isolation in Cloud Native Databases",
    track: "Distributed Systems",
    authors: "L. Zhang, W. Chen",
    avgScore: 8.8,
    reviewCount: 3,
    abstract:
      "Decentralized timestamp allocation eliminating coordinator bottlenecks across multi-region deployments.",
  },
  {
    id: 4,
    title: "Autonomous Index Tuning with Reinforcement Learning",
    track: "Query Processing",
    authors: "T. Weber, A. Chen",
    avgScore: 8.5,
    reviewCount: 3,
    abstract:
      "Deep Q-network based agent providing continuous online index configuration for mixed transactional/analytical workloads.",
  },
  {
    id: 5,
    title: "Hardware-Accelerated Parquet Filtering",
    track: "Storage Systems",
    authors: "K. Lindholm, P. Schmidt",
    avgScore: 8.4,
    reviewCount: 3,
    abstract:
      "SIMD and FPGA kernels for zero-copy predicate pushdown directly on compressed columnar files.",
  },
  {
    id: 6,
    title: "Vector Search with Graph Indexes in High Dimensions",
    track: "Data Mining",
    authors: "R. Martinez, P. Kumar",
    avgScore: 8.3,
    reviewCount: 3,
    abstract:
      "Hierarchical proximity graph routing algorithms providing 98% recall on billion-scale embeddings.",
  },
  {
    id: 7,
    title: "Graph Pattern Mining on Distributed Stores",
    track: "Data Mining",
    authors: "S. Öz, M. Tan",
    avgScore: 8.0,
    reviewCount: 3,
    abstract:
      "Parallel subgraph isomorphism mining engine with vertex-centric communication reduction.",
  },
  {
    id: 8,
    title: "Column Store Transactional Memory",
    track: "Storage Systems",
    authors: "J. Doe, K. Lindholm",
    avgScore: 7.9,
    reviewCount: 3,
    abstract:
      "Vectorized HTM commit protocols for hybrid in-memory columnar transaction processing.",
  },
];

export interface AwardsProps {
  conference?: string;
  sponsorshipApplications?: ConfSponsorshipApplication[];
}

export const Awards = ({
  conference = "SIGMOD 2026",
  sponsorshipApplications,
}: AwardsProps = {}) => {
  const { chairCatalog, activeChairId } = useConference();
  const activeConf = useMemo(
    () =>
      chairCatalog.find(
        (c) => c.conferenceId === (activeChairId ?? resolveConferenceId(conference)),
      ),
    [chairCatalog, activeChairId, conference],
  );
  const scaleMax = activeConf?.reviewCriteria?.[0]?.maxScore ?? 10;
  const [activeTrack, setActiveTrack] = useState<string>("All Tracks");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [awardPapers, setAwardPapers] = useState<AwardCandidatePaper[]>(
    USE_MOCK ? mockAwardPapers : [],
  );
  const [liveAwards, setLiveAwards] = useState<AwardDTO[]>([]);
  const [approvedSponsorships, setApprovedSponsorships] = useState<ApprovedSponsorshipOptionDTO[]>(
    [],
  );

  // Track winners state: mapping each track to its chosen winning paper ID
  const [trackWinners, setTrackWinners] = useState<Record<string, number | null>>(
    USE_MOCK
      ? {
          "Storage Systems": 1,
          "Query Processing": 2,
          "Distributed Systems": 3,
          "Data Mining": 6,
        }
      : {},
  );

  useEffect(() => {
    if (USE_MOCK) return;
    let cancelled = false;
    Promise.all([
      chairApi.listConferencePapers(conference),
      chairApi.listAwards(conference),
      chairApi.listApprovedSponsorshipsForAwards(conference),
    ])
      .then(([paperRows, awardRows, sponsorshipRows]) => {
        if (cancelled) return;
        const acceptedCandidates: AwardCandidatePaper[] = paperRows
          .filter((p) => p.decision === "Accept")
          .map((p) => ({
            id: p.id,
            title: p.title,
            track: p.track,
            authors: p.authors,
            avgScore: Number(p.avgScore) || 0,
            reviewCount: p.reviews.length,
            abstract: p.reviews[0]?.summary || "Accepted conference manuscript.",
          }));
        setAwardPapers(acceptedCandidates);
        setLiveAwards(awardRows);
        setApprovedSponsorships(sponsorshipRows);

        const winnersMap: Record<string, number | null> = {};
        for (const paper of acceptedCandidates) {
          if (!(paper.track in winnersMap)) winnersMap[paper.track] = null;
        }
        for (const aw of awardRows) {
          winnersMap[aw.trackName] = aw.paperId;
        }
        setTrackWinners(winnersMap);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setToastMsg(`Failed to load awards data: ${err.message}`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [conference]);

  const awardTracks = useMemo(() => {
    const ordered = new Set<string>();
    for (const t of activeConf?.tracks ?? []) {
      if (t.name?.trim()) ordered.add(t.name.trim());
    }
    for (const p of awardPapers) {
      if (p.track?.trim()) ordered.add(p.track.trim());
    }
    if (ordered.size > 0) return Array.from(ordered);
    return USE_MOCK
      ? ["Storage Systems", "Query Processing", "Data Mining", "Distributed Systems"]
      : [];
  }, [activeConf, awardPapers]);

  const tracks = useMemo(() => ["All Tracks", ...awardTracks], [awardTracks]);

  const sponsorshipList = sponsorshipApplications || defaultSponsorshipApplications;

  const getTrackSponsors = (track: string) =>
    sponsorshipList.filter(
      (a) => a.status === "Approved" && a.assignedTrack?.toLowerCase() === track.toLowerCase(),
    );

  const getTrackNamingSponsor = (track: string) =>
    sponsorshipList.find(
      (app) =>
        app.status === "Approved" &&
        app.hasAwardNamingRight &&
        (app.assignedTrack
          ? app.assignedTrack.toLowerCase() === track.toLowerCase()
          : app.preferredTracks?.some((t) => t.toLowerCase() === track.toLowerCase())),
    );

  const getDynamicAwardTitle = (track: string) => {
    const live = liveAwards.find((a) => a.trackName === track);
    if (live) return live.name;
    const sponsor = getTrackNamingSponsor(track);
    return sponsor
      ? `${sponsor.company} Best Paper Award in ${track}`
      : `Best Paper Award in ${track}`;
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  };

  const handleSelectTrackWinner = async (track: string, paperId: number) => {
    const paper = awardPapers.find((p) => p.id === paperId);
    const dynamicTitle = getDynamicAwardTitle(track);
    const sponsor = getTrackNamingSponsor(track);

    if (!USE_MOCK) {
      try {
        const prizeAmount = sponsor ? 5000 : 1500;
        const trackMeta = activeConf?.tracks?.find(
          (t) => t.name.toLowerCase() === track.toLowerCase(),
        );
        // If another paper already holds this track's award, remove it first and refresh budgets
        // so both check_award_per_track and the sponsor's freed remainingAmount are up to date.
        let sponsorshipsPool = approvedSponsorships;
        const existingAward = liveAwards.find((a) => a.trackName === track);
        if (existingAward) {
          await chairApi.deleteAward(existingAward.awardId);
          setLiveAwards((prev) => prev.filter((a) => a.awardId !== existingAward.awardId));
          setTrackWinners((prev) => ({ ...prev, [track]: null }));
          try {
            sponsorshipsPool = await chairApi.listApprovedSponsorshipsForAwards(conference);
            setApprovedSponsorships(sponsorshipsPool);
          } catch {
            // Fall back to current sponsorships pool if refresh fails
          }
        }
        // Only draw from the track's own approved naming sponsor; unsponsored tracks use Conference Endowment.
        const matchingFunding = sponsor
          ? sponsorshipsPool.find(
              (s) =>
                s.hasNamingRights &&
                ((trackMeta != null && s.assignedTrackId === trackMeta.trackId) ||
                  s.sponsorName.toLowerCase() === sponsor.company.toLowerCase()) &&
                s.remainingAmount >= prizeAmount,
            )
          : undefined;
        const created = await chairApi.createAward({
          conferenceId: resolveConferenceId(conference),
          paperId,
          name: dynamicTitle,
          description: `Best Paper Award for ${track}`,
          prizeAmount,
          funding: matchingFunding
            ? [{ sponsorshipId: matchingFunding.sponsorshipId, fundedAmount: prizeAmount }]
            : [],
        });
        if (created) {
          setLiveAwards((prev) => [
            ...prev.filter((a) => a.trackName !== track),
            created,
          ]);
          setTrackWinners((prev) => ({ ...prev, [track]: paperId }));
          chairApi
            .listApprovedSponsorshipsForAwards(conference)
            .then(setApprovedSponsorships)
            .catch(() => {});
          showToast(`"${created.name}" saved for "${paper?.title}".`);
        }
      } catch (err) {
        showToast(`Award rejected by database policy: ${(err as Error).message}`);
      }
      return;
    }

    setTrackWinners((prev) => ({ ...prev, [track]: paperId }));
    showToast(
      `"${dynamicTitle}" conferred to "${paper?.title}"${
        sponsor ? ` (Named & funded by ${sponsor.company})` : ""
      }.`,
    );
  };

  const handleClearTrackWinner = async (track: string) => {
    const dynamicTitle = getDynamicAwardTitle(track);
    if (!USE_MOCK) {
      const existing = liveAwards.find((a) => a.trackName === track);
      if (existing) {
        try {
          await chairApi.deleteAward(existing.awardId);
          setLiveAwards((prev) => prev.filter((a) => a.awardId !== existing.awardId));
          setTrackWinners((prev) => ({ ...prev, [track]: null }));
          chairApi
            .listApprovedSponsorshipsForAwards(conference)
            .then(setApprovedSponsorships)
            .catch(() => {});
          showToast(`Removed award "${existing.name}".`);
        } catch (err) {
          showToast(`Failed to delete award: ${(err as Error).message}`);
        }
      }
      return;
    }

    setTrackWinners((prev) => ({ ...prev, [track]: null }));
    showToast(`Award selection reset for "${dynamicTitle}".`);
  };

  const filteredPapers = awardPapers
    .filter((p) => activeTrack === "All Tracks" || p.track === activeTrack)
    .sort((a, b) => b.avgScore - a.avgScore);

  const decidedTracksCount = Object.values(trackWinners).filter((id) => id !== null).length;

  const selectedTrackMeta = useMemo(() => {
    if (activeTrack === "All Tracks") return null;
    const allTrackSponsors = getTrackSponsors(activeTrack);
    const naming = allTrackSponsors.find((a) => a.hasAwardNamingRight);
    const coSponsors = allTrackSponsors.filter((a) => !a.hasAwardNamingRight);
    return {
      awardTitle: getDynamicAwardTitle(activeTrack),
      naming,
      coSponsors,
      totalSponsors: allTrackSponsors.length,
    };
  }, [activeTrack, sponsorshipList, liveAwards]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="px-4 py-3 rounded-xl border border-primary/40 bg-primary/10 text-xs text-primary flex items-center justify-between shadow-lg">
          <span>{toastMsg}</span>
          <button
            onClick={() => setToastMsg(null)}
            className="cursor-pointer ml-4 text-primary hover:opacity-80"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Unified Header */}
      <div className="rounded-2xl border border-line bg-panel px-5 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Trophy className="w-4 h-4 text-primary shrink-0" />
            <h2 className="text-base font-semibold text-heading">
              Best Paper Awards · {conference}
            </h2>
            <Tag dark>
              {decidedTracksCount} / {awardTracks.length} Tracks Awarded
            </Tag>
          </div>
          <p className="text-xs text-muted">
            Select one Best Paper winner per track. Naming-rights sponsors automatically title and
            fund their track award.
          </p>
        </div>
      </div>

      {/* Track Winners Summary Grid */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {awardTracks.map((track) => {
          const winnerId = trackWinners[track];
          const winner =
            winnerId !== null && winnerId !== undefined
              ? awardPapers.find((p) => p.id === winnerId)
              : null;
          const topCandidate = awardPapers
            .filter((p) => p.track === track)
            .sort((a, b) => b.avgScore - a.avgScore)[0];
          const allTrackSponsors = getTrackSponsors(track);
          const namingSponsor = allTrackSponsors.find((a) => a.hasAwardNamingRight);
          const coSponsors = allTrackSponsors.filter((a) => !a.hasAwardNamingRight);
          const directAwardTitle = getDynamicAwardTitle(track);
          const isTrackFocused = activeTrack === track;

          return (
            <div
              key={track}
              onClick={() => setActiveTrack(isTrackFocused ? "All Tracks" : track)}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition cursor-pointer ${
                isTrackFocused
                  ? "bg-raised border-primary/60 shadow-sm"
                  : winner
                    ? "bg-panel border-line hover:border-outline"
                    : "bg-subtle/60 border-dashed border-outline hover:border-primary/40"
              }`}
            >
              <div className="space-y-2.5">
                {/* Track + Naming Sponsor */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-primary truncate">{track}</span>
                    {namingSponsor ? (
                      <span
                        className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30 font-semibold shrink-0"
                        title={`Naming Rights: ${namingSponsor.company}`}
                      >
                        <Star className="w-2.5 h-2.5 fill-current" />
                        {namingSponsor.company}
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted shrink-0">Standard</span>
                    )}
                  </div>
                  <div
                    className="text-[11px] text-muted truncate"
                    title={directAwardTitle}
                  >
                    {directAwardTitle}
                  </div>
                  {coSponsors.length > 0 && (
                    <div
                      className="text-[10px] text-muted flex items-center gap-1 truncate"
                      title={`Co-Sponsors: ${coSponsors.map((c) => c.company).join(", ")}`}
                    >
                      <Users className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        Co-sponsors: {coSponsors.map((c) => c.company).join(", ")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Winner or Empty State */}
                {winner ? (
                  <div className="pt-2 border-t border-line space-y-1">
                    <div className="text-sm font-semibold text-heading line-clamp-2 leading-snug">
                      {winner.title}
                    </div>
                    <div className="text-[11px] text-muted truncate">{winner.authors}</div>
                    <div className="flex items-center justify-between pt-1.5 text-[11px]">
                      <span
                        className="text-muted truncate pr-2"
                        title={
                          namingSponsor
                            ? `Official Naming Sponsor: ${namingSponsor.company} ($5,000 Prize + Trophy)`
                            : "Funded by Conference Research Endowment ($1,500 Honorarium)"
                        }
                      >
                        {namingSponsor ? `Funded by ${namingSponsor.company}` : "Conference Endowment"}
                      </span>
                      <span className="font-semibold text-primary shrink-0">
                        {winner.avgScore} / {scaleMax}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-line space-y-1">
                    <div className="text-xs text-muted">No winner selected</div>
                    {topCandidate && (
                      <div className="text-[11px] text-copy/80 truncate">
                        Top: <strong className="text-primary">{topCandidate.avgScore}</strong> ·{" "}
                        {topCandidate.title}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div
                className="pt-2.5 border-t border-line flex items-center justify-between gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                {winner ? (
                  <>
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Confirmed
                    </span>
                    <button
                      onClick={() => handleClearTrackWinner(track)}
                      className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-rose-300 transition cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  </>
                ) : topCandidate ? (
                  <button
                    onClick={() => handleSelectTrackWinner(track, topCandidate.id)}
                    className="w-full py-1.5 text-xs rounded-lg bg-primary text-canvas font-semibold hover:opacity-90 transition cursor-pointer"
                  >
                    Confirm Top Nominee
                  </button>
                ) : (
                  <span className="text-[11px] text-muted">No candidates</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Ranked Nominees Panel */}
      <section className="rounded-2xl border border-line bg-panel overflow-hidden">
        {/* Panel Header + Track Filters */}
        <div className="px-5 py-4 border-b border-line space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-heading">
                Nominees by Composite Score
              </h3>
              <span className="text-xs text-muted">({filteredPapers.length} papers)</span>
            </div>
            <span className="text-[11px] text-muted">Sorted highest to lowest</span>
          </div>

          {/* Track Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {tracks.map((track) => {
              const count =
                track === "All Tracks"
                  ? awardPapers.length
                  : awardPapers.filter((p) => p.track === track).length;
              const hasWinner =
                track !== "All Tracks" &&
                trackWinners[track] !== null &&
                trackWinners[track] !== undefined;
              const active = activeTrack === track;

              return (
                <button
                  key={track}
                  onClick={() => setActiveTrack(track)}
                  className={`px-3 py-1.5 text-xs rounded-xl border transition cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? "bg-primary text-canvas font-semibold border-primary"
                      : "border-line bg-subtle text-muted hover:text-heading hover:border-outline"
                  }`}
                >
                  {hasWinner && (
                    <Award
                      className={`w-3.5 h-3.5 ${active ? "text-canvas" : "text-emerald-400"}`}
                    />
                  )}
                  <span>{track}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      active ? "bg-canvas/20 text-canvas" : "bg-raised text-muted"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Track Sponsorship Details */}
          {selectedTrackMeta && (
            <div className="px-3.5 py-2.5 rounded-xl bg-subtle border border-line flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-muted">Award:</span>
                <span className="text-heading font-medium">{selectedTrackMeta.awardTitle}</span>
              </div>
              <div className="flex items-center gap-4 text-[11px] flex-wrap">
                <span>
                  <span className="text-muted">Naming Rights: </span>
                  {selectedTrackMeta.naming ? (
                    <span className="text-primary font-semibold">
                      {selectedTrackMeta.naming.company}
                    </span>
                  ) : (
                    <span className="text-muted">Unassigned (Standard)</span>
                  )}
                </span>
                <span>
                  <span className="text-muted">Track Sponsors: </span>
                  <span className="text-heading font-semibold">
                    {selectedTrackMeta.totalSponsors}
                  </span>
                  {selectedTrackMeta.coSponsors.length > 0 && (
                    <span className="text-muted ml-1">
                      (Co-sponsors:{" "}
                      {selectedTrackMeta.coSponsors.map((c) => c.company).join(", ")})
                    </span>
                  )}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Nominee Rows */}
        {filteredPapers.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted">
            No accepted nominee papers available in this track yet.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {filteredPapers.map((paper, idx) => {
              const isTrackWinner = trackWinners[paper.track] === paper.id;
              const dynamicTitle = getDynamicAwardTitle(paper.track);
              const namingSponsor = getTrackNamingSponsor(paper.track);

              return (
                <div
                  key={paper.id}
                  className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                    isTrackWinner
                      ? "bg-primary/[0.06] border-l-2 border-l-primary"
                      : "hover:bg-subtle/50 border-l-2 border-l-transparent"
                  }`}
                >
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    {/* Rank Badge */}
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-mono font-semibold shrink-0 mt-0.5 ${
                        idx === 0
                          ? "bg-primary/20 text-primary border border-primary/40"
                          : idx < 3
                            ? "bg-raised text-heading border border-outline"
                            : "bg-subtle text-muted border border-line"
                      }`}
                    >
                      #{idx + 1}
                    </div>

                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-heading">{paper.title}</span>
                        {isTrackWinner && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            <Trophy className="w-3 h-3" />
                            Track Winner
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        {activeTrack === "All Tracks" && <Tag>{paper.track}</Tag>}
                        <span className="text-copy">{paper.authors}</span>
                        <span>·</span>
                        <span>{paper.reviewCount} reviews</span>
                        {activeTrack === "All Tracks" && (
                          <>
                            <span>·</span>
                            <span className="truncate max-w-[260px]" title={dynamicTitle}>
                              {dynamicTitle}
                            </span>
                          </>
                        )}
                        {namingSponsor && (
                          <>
                            <span>·</span>
                            <span className="text-primary font-medium">
                              Sponsor: {namingSponsor.company}
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-xs text-muted line-clamp-1">{paper.abstract}</p>
                    </div>
                  </div>

                  {/* Score & Single Action */}
                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-11 sm:pl-0">
                    <div className="text-right">
                      <div className="text-xl font-semibold text-primary leading-none">
                        {paper.avgScore}
                      </div>
                      <div className="text-[10px] text-muted mt-1">score</div>
                    </div>

                    {isTrackWinner ? (
                      <button
                        onClick={() => handleClearTrackWinner(paper.track)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/30 text-xs text-rose-300 hover:bg-rose-500/10 transition cursor-pointer whitespace-nowrap"
                        title="Remove as track winner"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                      </button>
                    ) : (
                      <button
                        onClick={() => handleSelectTrackWinner(paper.track, paper.id)}
                        className="px-3.5 py-1.5 rounded-lg border border-outline text-xs font-medium text-heading hover:border-primary hover:text-primary transition cursor-pointer whitespace-nowrap"
                      >
                        Select Winner
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
