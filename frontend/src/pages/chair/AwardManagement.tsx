import { useEffect, useMemo, useState } from "react";
import { Btn, Tag, Card } from "@/components/ui";
import type { ConfSponsorshipApplication } from "@/types/app";
import { defaultSponsorshipApplications } from "@/data/mockData";
import { chairApi, resolveConferenceId, USE_MOCK } from "@/api";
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
  const [activeTrack, setActiveTrack] = useState<string>("All Tracks");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [awardPapers, setAwardPapers] = useState<AwardCandidatePaper[]>(
    USE_MOCK ? mockAwardPapers : [],
  );
  const [liveAwards, setLiveAwards] = useState<AwardDTO[]>([]);
  const [approvedSponsorships, setApprovedSponsorships] = useState<ApprovedSponsorshipOptionDTO[]>([]);

  // Track winners state: mapping each track to its chosen winning paper ID
  const [trackWinners, setTrackWinners] = useState<Record<string, number | null>>(
    USE_MOCK
      ? {
          "Storage Systems": 1, // Adaptive Indexing (9.2)
          "Query Processing": 2, // Learned Cardinality (8.9)
          "Distributed Systems": 3, // Distributed Snapshot (8.8)
          "Data Mining": 6, // Vector Search (8.3)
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
          setToastMsg(`✕ Failed to load awards data: ${err.message}`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [conference]);

  const awardTracks = useMemo(() => {
    const unique = Array.from(new Set(awardPapers.map((p) => p.track)));
    if (unique.length > 0) return unique;
    return ["Storage Systems", "Query Processing", "Data Mining", "Distributed Systems"];
  }, [awardPapers]);

  const tracks = useMemo(() => ["All Tracks", ...awardTracks], [awardTracks]);

  // Helper to dynamically check approved corporate sponsor with Award Naming Rights
  const getTrackNamingSponsor = (track: string) => {
    const list = sponsorshipApplications || defaultSponsorshipApplications;
    return list.find(
      (app) =>
        app.status === "Approved" &&
        app.hasAwardNamingRight &&
        (app.assignedTrack
          ? app.assignedTrack.toLowerCase() === track.toLowerCase()
          : app.preferredTracks?.some((t) => t.toLowerCase() === track.toLowerCase()))
    );
  };

  const getDynamicAwardTitle = (track: string) => {
    const live = liveAwards.find((a) => a.trackName === track);
    if (live) return live.name;
    const sponsor = getTrackNamingSponsor(track);
    return sponsor ? `${sponsor.company} Best Paper Award in ${track}` : `Best Paper Award in ${track}`;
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
        const matchingFunding = approvedSponsorships.find((s) => s.remainingAmount >= prizeAmount);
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
          setLiveAwards((prev) => [...prev, created]);
          setTrackWinners((prev) => ({ ...prev, [track]: paperId }));
          chairApi
            .listApprovedSponsorshipsForAwards(conference)
            .then(setApprovedSponsorships)
            .catch(() => {});
          showToast(`🏆 "${created.name}" saved to database for "${paper?.title}".`);
        }
      } catch (err) {
        showToast(`❌ Award rejected by database policy: ${(err as Error).message}`);
      }
      return;
    }

    setTrackWinners((prev) => ({ ...prev, [track]: paperId }));
    showToast(
      `🏆 "${dynamicTitle}" officially conferred to "${paper?.title}"${
        sponsor ? ` (Named & Funded by ${sponsor.company})` : ""
      }.`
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
          showToast(`✓ Removed award "${existing.name}" from database.`);
        } catch (err) {
          showToast(`✕ Failed to delete award: ${(err as Error).message}`);
        }
      }
      return;
    }

    setTrackWinners((prev) => ({ ...prev, [track]: null }));
    showToast(`Award selection reset for "${dynamicTitle}".`);
  };

  const handleAutoSelectAll = async () => {
    if (!USE_MOCK) {
      let createdCount = 0;
      for (const track of awardTracks) {
        if (trackWinners[track]) continue;
        const candidates = awardPapers
          .filter((p) => p.track === track)
          .sort((a, b) => b.avgScore - a.avgScore);
        if (candidates.length > 0) {
          await handleSelectTrackWinner(track, candidates[0].id);
          createdCount++;
        }
      }
      if (createdCount === 0) {
        showToast("All tracks with candidates already have confirmed awards.");
      }
      return;
    }

    const updated: Record<string, number | null> = {};
    for (const track of awardTracks) {
      const candidates = awardPapers
        .filter((p) => p.track === track)
        .sort((a, b) => b.avgScore - a.avgScore);
      if (candidates.length > 0) {
        updated[track] = candidates[0].id;
      }
    }
    setTrackWinners(updated);
    showToast(`✓ Top-ranked candidate automatically selected as Best Paper for each track.`);
  };

  const filteredPapers = awardPapers
    .filter((p) => activeTrack === "All Tracks" || p.track === activeTrack)
    .sort((a, b) => b.avgScore - a.avgScore);

  const decidedTracksCount = Object.values(trackWinners).filter((id) => id !== null).length;

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="p-4 rounded-xl border border-[#fcd386]/40 bg-[#fcd386]/10 text-xs text-[#fcd386] flex items-center justify-between shadow-lg backdrop-blur-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm">ℹ</span>
            <span>{toastMsg}</span>
          </div>
          <button
            onClick={() => setToastMsg(null)}
            className="cursor-pointer font-bold ml-4 hover:opacity-80 text-sm"
          >
            ✕
          </button>
        </div>
      )}

      {/* TRACK BEST PAPER SHOWCASE (AWARDS CONFERRED PER TRACK) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-[#fcd386]">🏆</span>
              <h3 className="text-base font-semibold text-[#f2e7d5]">
                Best Paper Awards by Track · {conference}
              </h3>
              <Tag dark>{decidedTracksCount} of {awardTracks.length} Tracks Awarded</Tag>
            </div>
            <p className="text-xs text-[#86868b] mt-0.5">
              The Conference Chair selects the official Best Paper winner for each individual track. A track can have multiple sponsors, but only one sponsor can acquire the naming rights, with the award directly named after that company.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleAutoSelectAll}
              className="px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs text-[#f2e7d5] transition cursor-pointer font-medium"
              title="Automatically choose the highest-rated paper for each track"
            >
              ⚡ Auto-Select Top per Track
            </button>
          </div>
        </div>

        {/* Grid of Track Winner Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {awardTracks.map((track) => {
            const winnerId = trackWinners[track];
            const winner = winnerId !== null ? awardPapers.find((p) => p.id === winnerId) : null;
            const topCandidate = awardPapers
              .filter((p) => p.track === track)
              .sort((a, b) => b.avgScore - a.avgScore)[0];
            const allTrackSponsors = (sponsorshipApplications || defaultSponsorshipApplications).filter(
              (a) => a.status === "Approved" && a.assignedTrack?.toLowerCase() === track.toLowerCase()
            );
            const namingSponsor = allTrackSponsors.find((a) => a.hasAwardNamingRight);
            const coSponsors = allTrackSponsors.filter((a) => !a.hasAwardNamingRight);
            const directAwardTitle = namingSponsor ? `${namingSponsor.company} Best Paper Award in ${track}` : `Best Paper Award in ${track}`;

            return (
              <div
                key={track}
                className={`p-4 rounded-2xl border transition flex flex-col justify-between ${
                  winner
                    ? "bg-[#fcd386]/[0.07] border-[#fcd386]/40 shadow-sm"
                    : "bg-white/[0.02] border-dashed border-white/15"
                }`}
              >
                <div className="space-y-2">
                  <div className="border-b border-white/5 pb-2 space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-[#fcd386] truncate">{track}</span>
                      {namingSponsor ? (
                        <span
                          className="text-[10px] px-2 py-0.5 rounded-full bg-[#fcd386]/20 text-[#fcd386] border border-[#fcd386]/40 font-bold shrink-0"
                          title={`Naming Rights Acquired by: ${namingSponsor.company}`}
                        >
                          ★ {namingSponsor.company}
                        </span>
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-[#86868b] shrink-0">
                          Standard Title
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-medium text-[#f2e7d5] line-clamp-1" title={directAwardTitle}>
                      {directAwardTitle}
                    </div>
                    {coSponsors.length > 0 && (
                      <div className="text-[10px] text-[#86868b] truncate pt-0.5" title={`Track Co-Sponsors: ${coSponsors.map(c => c.company).join(", ")}`}>
                        🤝 Co-Sponsors: {coSponsors.map((c) => c.company).join(", ")}
                      </div>
                    )}
                  </div>

                  {winner ? (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-sm font-semibold text-[#f2e7d5] line-clamp-2 leading-snug">
                        {winner.title}
                      </div>
                      <div className="text-[11px] text-[#86868b] truncate">
                        {winner.authors}
                      </div>
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-[11px] text-[#86868b]">Score:</span>
                        <span className="font-bold text-[#fcd386]">
                          {winner.avgScore} / {winner.avgScore > 5 ? 10 : 5}
                        </span>
                      </div>
                      <div
                        className="text-[10px] text-[#d0d0d5] bg-black/25 px-2 py-1 rounded-md border border-white/5 truncate"
                        title={
                          namingSponsor
                            ? `Official Naming Sponsor: ${namingSponsor.company} ($5,000 Prize + Trophy)`
                            : "Funded by SIGMOD Conference Research Endowment ($1,500 Honorarium)"
                        }
                      >
                        🎁 {namingSponsor ? `Named by ${namingSponsor.company}` : "Conference Endowment"}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 py-2">
                      <div className="text-xs text-[#86868b] italic">
                        No winner selected yet for this track.
                      </div>
                      {topCandidate && (
                        <div className="text-[11px] text-[#a0a0a5]">
                          Top Nominee: <strong className="text-[#f2e7d5]">{topCandidate.avgScore}/{topCandidate.avgScore > 5 ? 10 : 5}</strong> ({topCandidate.title.substring(0, 30)}...)
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  {winner ? (
                    <>
                      <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                        <span>✓</span> Winner Confirmed
                      </span>
                      <button
                        onClick={() => handleClearTrackWinner(track)}
                        className="text-[11px] text-rose-300 hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    </>
                  ) : topCandidate ? (
                    <button
                      onClick={() => handleSelectTrackWinner(track, topCandidate.id)}
                      className="w-full py-1 text-xs rounded-lg bg-[#fcd386] text-[#1d1d1f] font-semibold hover:opacity-90 transition cursor-pointer"
                    >
                      Confirm Top Nominee →
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#86868b]">No candidates</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Track Selection & Filter Pills */}
      <Card
        title="Best Paper Nominees & Review Rankings by Track"
        action={
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#86868b]">Ranked by Composite Score</span>
            <Btn solid onClick={() => showToast("Track Best Paper Awards published to proceedings.")}>
              Publish Awards
            </Btn>
          </div>
        }
      >
        <p className="text-xs text-[#86868b] mb-4">
          Each track features its own dedicated Best Paper Award. Select any track below to inspect candidates sorted by reviewer score, and use the "Select as Track Winner" button to confer the award.
        </p>

        {/* Visible Track Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 pb-2 border-b border-white/5">
          {tracks.map((track) => {
            const count =
              track === "All Tracks"
                ? awardPapers.length
                : awardPapers.filter((p) => p.track === track).length;
            const hasWinner = track !== "All Tracks" && trackWinners[track] !== null;

            return (
              <button
                key={track}
                onClick={() => setActiveTrack(track)}
                className={`px-3.5 py-1.5 text-xs rounded-xl border transition cursor-pointer flex items-center gap-2 ${
                  activeTrack === track
                    ? "bg-[#fcd386] text-[#1d1d1f] font-semibold border-[#fcd386]"
                    : "border-white/10 text-[#86868b] hover:text-[#f2e7d5] hover:border-white/20"
                }`}
              >
                <span>{track}</span>
                {hasWinner && <span className="text-[11px]">🏆</span>}
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    activeTrack === track ? "bg-[#1d1d1f]/20 text-[#1d1d1f]" : "bg-white/10"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Track Sponsorship & Award Naming Overview */}
        {activeTrack !== "All Tracks" && (() => {
          const allTrackSponsors = (sponsorshipApplications || defaultSponsorshipApplications).filter(
            (a) => a.status === "Approved" && a.assignedTrack?.toLowerCase() === activeTrack.toLowerCase()
          );
          const naming = allTrackSponsors.find((a) => a.hasAwardNamingRight);
          const coSponsors = allTrackSponsors.filter((a) => !a.hasAwardNamingRight);

          return (
            <div className="mb-4 p-3.5 rounded-xl bg-white/[0.02] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[#fcd386] font-semibold">Award Name:</span>
                <span className="text-white font-medium">
                  {naming ? `${naming.company} Best Paper Award in ${activeTrack}` : `Best Paper Award in ${activeTrack}`}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] flex-wrap">
                <div>
                  <span className="text-[#86868b]">Naming Rights: </span>
                  {naming ? (
                    <span className="text-[#fcd386] font-semibold">★ {naming.company}</span>
                  ) : (
                    <span className="text-[#86868b] italic">Unassigned (Standard Title)</span>
                  )}
                </div>
                <div>
                  <span className="text-[#86868b]">Total Track Sponsors: </span>
                  <span className="text-white font-semibold">{allTrackSponsors.length}</span>
                  {coSponsors.length > 0 && (
                    <span className="text-[#86868b] ml-1">
                      (Co-sponsors: {coSponsors.map((c) => c.company).join(", ")})
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Candidate Papers Sorted by Score */}
        <div className="divide-y divide-white/10">
          {filteredPapers.map((paper, idx) => {
            const isTrackWinner = trackWinners[paper.track] === paper.id;
            const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : null;
            const dynamicTitle = getDynamicAwardTitle(paper.track);
            const namingSponsor = getTrackNamingSponsor(paper.track);

            return (
              <div
                key={paper.id}
                className={`py-4 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isTrackWinner
                    ? "bg-[#fcd386]/[0.08] -mx-5 px-5 rounded-xl border border-[#fcd386]/40 shadow-sm"
                    : "hover:bg-white/[0.01]"
                }`}
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-xs text-[#86868b] flex items-center gap-1">
                      {medal && <span className="text-sm">{medal}</span>}
                      <span>Rank #{idx + 1}</span>
                    </span>
                    <span className="font-medium text-sm text-[#f2e7d5]">{paper.title}</span>
                    {isTrackWinner && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#fcd386] text-[#1d1d1f] flex items-center gap-1">
                        <span>★</span> {dynamicTitle} Winner
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#86868b]">
                    <Tag>{paper.track}</Tag>
                    <span>Authors: <strong className="text-[#f2e7d5]">{paper.authors}</strong></span>
                    <span>·</span>
                    <span>{paper.reviewCount} Reviews</span>
                    <span>·</span>
                    <span className="text-[#fcd386]">
                      Target Award: <strong className="font-medium">{dynamicTitle}</strong>
                    </span>
                    {namingSponsor && (
                      <>
                        <span>·</span>
                        <span className="text-emerald-400">
                          Sponsor: <strong>{namingSponsor.company}</strong>
                        </span>
                      </>
                    )}
                  </div>

                  <p className="text-xs text-[#86868b] line-clamp-1">{paper.abstract}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-2xl font-light text-[#fcd386] tracking-tight">
                      {paper.avgScore}
                    </div>
                    <div className="text-[10px] text-[#86868b]">Composite Score</div>
                  </div>

                  {/* "Select as Track Winner" Action Button */}
                  {isTrackWinner ? (
                    <div className="flex items-center gap-2">
                      <Btn solid className="bg-[#fcd386] text-[#1d1d1f] font-semibold cursor-default">
                        ★ Track Winner
                      </Btn>
                      <button
                        onClick={() => handleClearTrackWinner(paper.track)}
                        className="text-xs text-rose-300 hover:underline px-2 cursor-pointer"
                        title="Remove as track winner"
                      >
                        Reset
                      </button>
                    </div>
                  ) : (
                    <Btn onClick={() => handleSelectTrackWinner(paper.track, paper.id)}>
                      Select for {paper.track} Winner
                    </Btn>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
