// In-memory stand-in for the assignment module used while VITE_USE_MOCK is on.
// It applies the same rules as the database so the pages behave the same without the backend:
//   ReviewerConflicts view    -> conflictOf()
//   ReviewerWorkload view     -> workloadOf()
//   ReviewerSuggestions view  -> isSuggested()
//   check_bid_eligibility     -> placeBid()
//   check_assignment          -> assignReviewer()
import type {
  AssignmentBoardDto,
  BidChoice,
  BidChoiceRequest,
  BiddingOverviewDto,
  CommitteeInvitationDto,
  CommitteeMemberDto,
  ConferenceRefDto,
  ConflictType,
  ReviewerCandidateDto,
  ReviewerWorkloadDto,
} from "@/types/assignment";

const CURRENT_USER = 1;
const WORKLOAD_CAP = 5;
const REQUIRED_REVIEWERS = 3;

interface MockUser {
  id: number;
  title: string;
  first: string;
  last: string;
  email: string;
  affiliation: string;
}

const u = (id: number, title: string, first: string, last: string, affiliation: string): MockUser => ({
  id,
  title,
  first,
  last,
  affiliation,
  email: `${first}.${last}@demo.convene.org`.toLowerCase(),
});

const users: MockUser[] = [
  u(1, "Prof.", "Michael", "Stonebraker", "MIT CSAIL"),
  u(10, "Dr.", "Ahmet", "Yılmaz", "Bilkent University"),
  u(11, "Prof.", "Wei", "Chen", "Tsinghua University"),
  u(12, "Dr.", "Marco", "Rossi", "ETH Zurich"),
  u(13, "Dr.", "Elif", "Kaya", "METU"),
  u(14, "Dr.", "Deniz", "Demir", "Stanford University"),
  u(15, "Dr.", "Ayşe", "Aksoy", "Boğaziçi University"),
  u(20, "Mr.", "Enes", "Ceran", "Bilkent University"),
  u(21, "Mr.", "Arda", "Gül", "Bilkent University"),
  u(22, "Mr.", "Deniz", "Sönmez", "Bilkent University"),
  u(23, "Mr.", "Burak", "Oral", "Bilkent University"),
  u(24, "Mr.", "Semih", "Öz", "Bilkent University"),
  u(25, "Dr.", "Mei", "Tan", "METU"),
  u(26, "Dr.", "Karl", "Lindholm", "ETH Zurich"),
  u(27, "Ms.", "Jana", "Doe", "ETH Zurich"),
  u(28, "Dr.", "Jonas", "Richter", "TU Munich"),
  u(29, "Mr.", "Paul", "Meyer", "TU Munich"),
  u(30, "Dr.", "Kiran", "Patel", "UC Berkeley"),
  u(31, "Dr.", "Hiro", "Tanaka", "University of Tokyo"),
];

const conferences: (ConferenceRefDto & { chairId: number })[] = [
  { conferenceId: 1, name: "SIGMOD 2026", locationCity: "Ankara", locationCountry: "Türkiye", chairId: 1 },
  { conferenceId: 2, name: "VLDB 2026", locationCity: "London", locationCountry: "United Kingdom", chairId: 1 },
  { conferenceId: 3, name: "ICDE 2026", locationCity: "Helsinki", locationCountry: "Finland", chairId: 1 },
];

const tracks = [
  { trackId: 1, name: "Storage Systems", conferenceId: 1 },
  { trackId: 2, name: "Query Processing", conferenceId: 1 },
  { trackId: 3, name: "Data Mining", conferenceId: 1 },
  { trackId: 4, name: "Distributed Systems", conferenceId: 1 },
  { trackId: 5, name: "Machine Learning & Databases", conferenceId: 2 },
  { trackId: 6, name: "Core Database Systems", conferenceId: 2 },
  { trackId: 7, name: "Graph & Semi-Structured Data", conferenceId: 3 },
  { trackId: 8, name: "Spatial & Temporal Databases", conferenceId: 3 },
];

const papers = [
  { paperId: 101, trackId: 1, authors: [20, 21], title: "Adaptive Indexing for Streaming Data", keywords: ["Indexing"],
    abstract: "A self-tuning adaptive index structure for high-velocity streaming data that balances write throughput and point query latency through continuous micro-merges." },
  { paperId: 102, trackId: 2, authors: [22, 23], title: "Learned Cardinality Estimation at Scale", keywords: ["Query Optimization"],
    abstract: "Lightweight neural networks that estimate join sizes with sub-millisecond inference and stay robust under heavy transactional updates." },
  { paperId: 103, trackId: 3, authors: [24, 25], title: "Graph Pattern Mining on Distributed Stores", keywords: ["Graph Analytics"],
    abstract: "A parallel subgraph isomorphism search with adaptive edge partitioning for billion-edge distributed graph databases." },
  { paperId: 104, trackId: 1, authors: [26, 27], title: "Transactional Memory in Column Stores", keywords: ["Transactional Memory"],
    abstract: "Hardware transactional memory based concurrency control that guarantees strict serializability with no locking overhead on multi-core processors." },
  { paperId: 105, trackId: 3, authors: [10, 21], title: "Vector Search with Graph Indexes in High Dimensions", keywords: ["Vector Search"],
    abstract: "An HNSW-based hybrid index for high-dimensional approximate nearest neighbour search with attribute filters." },
  { paperId: 106, trackId: 2, authors: [29], title: "Autonomous Index Tuning with Reinforcement Learning", keywords: ["Indexing"],
    abstract: "An online agent that keeps the index configuration tuned for mixed OLTP/OLAP workloads while bounding memory use." },
  { paperId: 111, trackId: 6, authors: [28, 29], title: "Zero-Copy Data Lakehouse Federation", keywords: ["Cloud Databases"],
    abstract: "A unified metadata catalog with direct vectorized columnar scans that removes intermediate ETL materialization across multi-cloud object stores." },
  { paperId: 112, trackId: 5, authors: [1, 28], title: "Benchmarking Vector Similarity in High Dimensions", keywords: ["Vector Search"],
    abstract: "A recall-latency benchmark suite that evaluates HNSW, ScaNN and DiskANN on 100M-vector dense embeddings." },
  { paperId: 113, trackId: 5, authors: [21, 23], title: "Autonomous Workload Forecasting for Cloud Warehouses", keywords: ["Cloud Databases"],
    abstract: "Attention-based sequence models that predict query arrival spikes 30 minutes ahead for proactive compute autoscaling." },
  { paperId: 121, trackId: 7, authors: [30], title: "Distributed Graph Neural Networks on Temporal Graphs", keywords: ["Graph Analytics"],
    abstract: "A streaming graph neural network training architecture that uses snapshot buffering to follow continuous topology changes." },
  { paperId: 122, trackId: 8, authors: [31], title: "Spatial-Temporal Trajectory Indexing in Cloud Storage", keywords: ["Indexing"],
    abstract: "Hierarchical Hilbert-curve hashing that speeds up range and k-NN queries over petabyte-scale geospatial telemetry." },
];

const expertise = new Map<number, Set<string>>([
  [1, new Set(["Storage Systems", "Query Processing", "Core Database Systems"])],
  [10, new Set(["Storage Systems", "Indexing"])],
  [11, new Set(["Distributed Systems", "Cloud Databases"])],
  [12, new Set(["Query Processing", "Transactional Memory"])],
  [13, new Set(["Data Mining", "Graph Analytics"])],
  [14, new Set(["Machine Learning & Databases", "Vector Search"])],
  [15, new Set(["Security & Privacy"])],
]);

const reviewers = new Set([1, 10, 11, 12, 13, 14, 15]);

// Serves_On as "reviewerId:conferenceId"
const servesOn = new Set([
  "1:1", "10:1", "11:1", "12:1", "13:1", "14:1", "15:1",
  "1:2", "11:2", "12:2", "14:2",
  "1:3", "12:3", "13:3",
]);

const key = (a: number, b: number) => `${a}:${b}`;
// Pending PC invitations, "reviewerId:conferenceId" -> invited at (ISO)
const invitations = new Map<string, string>();

// Bids as "reviewerId:paperId" -> preference
const bids = new Map<string, number>([
  [key(1, 101), 2], [key(1, 103), 1], [key(1, 104), 0], [key(1, 113), 2],
  [key(11, 101), 2], [key(11, 102), 0], [key(11, 103), 1], [key(11, 104), 1], [key(11, 105), 1], [key(11, 111), 1],
  [key(12, 101), 1], [key(12, 102), 2], [key(12, 104), 1], [key(12, 105), 2], [key(12, 106), 2], [key(12, 111), 2],
  [key(12, 112), 1], [key(12, 113), 1], [key(12, 121), 2],
  [key(13, 102), 1], [key(13, 103), 2], [key(13, 105), 2], [key(13, 121), 2], [key(13, 122), 1],
  [key(14, 101), 2], [key(14, 102), 2], [key(14, 104), 1], [key(14, 106), 1], [key(14, 112), 2], [key(14, 113), 2],
  [key(10, 102), 1], [key(10, 104), 2], [key(10, 106), 2],
]);

// DeclaresConflict as "reviewerId:paperId" -> reason
const declared = new Map<string, string>([
  [key(13, 101), "Recent Co-Author / Collaborator (< 24 months)"],
  [key(10, 103), "Same Institution / Current Affiliation"],
  [key(14, 103), "Advisor / Advisee Relationship"],
  [key(11, 113), "Personal / Financial Ties"],
]);

// Assigned as "paperId:reviewerId"
const assigned = new Set([
  key(101, 14), key(101, 11), key(102, 12), key(104, 12), key(104, 14), key(104, 11), key(105, 13), key(113, 14),
]);

// ---------------------------------------------------------------------------
// Rules shared with the database
// ---------------------------------------------------------------------------

const userOf = (id: number) => users.find((x) => x.id === id)!;
const paperOf = (id: number) => papers.find((p) => p.paperId === id);
const trackOf = (id: number) => tracks.find((t) => t.trackId === id)!;
const conferenceOfPaper = (paperId: number) => trackOf(paperOf(paperId)!.trackId).conferenceId;
const fullName = (id: number) => `${userOf(id).first} ${userOf(id).last}`;

const conflictOf = (reviewerId: number, paperId: number): { type: ConflictType; reason: string } | null => {
  const paper = paperOf(paperId)!;
  if (paper.authors.includes(reviewerId)) {
    return { type: "OWN_PAPER", reason: "Reviewer is an author of this paper" };
  }
  const declaredReason = declared.get(key(reviewerId, paperId));
  if (declaredReason) return { type: "DECLARED", reason: declaredReason };
  const coauthored = papers.some(
    (q) =>
      q.paperId !== paperId &&
      q.authors.includes(reviewerId) &&
      q.authors.some((a) => a !== reviewerId && paper.authors.includes(a)),
  );
  return coauthored
    ? { type: "COAUTHOR", reason: "Previous co-authorship with an author of this paper" }
    : null;
};

const workloadOf = (reviewerId: number) =>
  [...assigned].filter((a) => Number(a.split(":")[1]) === reviewerId).length;

const hasReview = () => false;

const isSuggested = (reviewerId: number, paperId: number) =>
  (bids.get(key(reviewerId, paperId)) ?? -1) >= 1 &&
  servesOn.has(key(reviewerId, conferenceOfPaper(paperId))) &&
  workloadOf(reviewerId) < WORKLOAD_CAP &&
  !conflictOf(reviewerId, paperId) &&
  !assigned.has(key(paperId, reviewerId));

const bidLevel = (preference: number | undefined) =>
  preference === undefined ? null : preference === 2 ? "EAGER" : preference === 1 ? "WILLING" : "NOT_WILLING";

const fail = (message: string): never => {
  throw new Error(message);
};

const requireChair = (conferenceId: number) => {
  const conf = conferences.find((c) => c.conferenceId === conferenceId);
  if (!conf) fail(`Conference not found: ${conferenceId}`);
  if (conf!.chairId !== CURRENT_USER) fail(`You are not the chair of ${conf!.name}.`);
  return conf!;
};

const placeBid = (reviewerId: number, paperId: number, preference: number) => {
  declared.delete(key(reviewerId, paperId));
  if (paperOf(paperId)!.authors.includes(reviewerId)) {
    fail(`Bid on paper #${paperId} rejected by trigger check_bid_eligibility: you are an author of this paper.`);
  }
  if (!servesOn.has(key(reviewerId, conferenceOfPaper(paperId)))) {
    fail(
      `Bid on paper #${paperId} rejected by trigger check_bid_eligibility: you do not serve on the program committee of its conference.`,
    );
  }
  bids.set(key(reviewerId, paperId), preference);
};

// ---------------------------------------------------------------------------
// API surface (same signatures as assignmentApi)
// ---------------------------------------------------------------------------

const committeeConferences = (reviewerId: number) =>
  conferences.filter((c) => servesOn.has(key(reviewerId, c.conferenceId)));

export const assignmentMock = {
  async listCommitteeConferences(): Promise<ConferenceRefDto[]> {
    return committeeConferences(CURRENT_USER);
  },

  async listChairConferences(): Promise<ConferenceRefDto[]> {
    return conferences.filter((c) => c.chairId === CURRENT_USER);
  },

  async getExpertise(): Promise<string[]> {
    return [...(expertise.get(CURRENT_USER) ?? [])].sort();
  },

  async addExpertise(value: string): Promise<string[]> {
    if (!expertise.has(CURRENT_USER)) expertise.set(CURRENT_USER, new Set());
    expertise.get(CURRENT_USER)!.add(value.trim());
    return this.getExpertise();
  },

  async removeExpertise(value: string): Promise<string[]> {
    expertise.get(CURRENT_USER)?.delete(value);
    return this.getExpertise();
  },

  async getWorkload(): Promise<ReviewerWorkloadDto> {
    const me = userOf(CURRENT_USER);
    const count = workloadOf(CURRENT_USER);
    return {
      reviewerId: me.id,
      firstName: me.first,
      lastName: me.last,
      assignedCount: count,
      completedCount: 0,
      pendingCount: count,
      workloadCap: WORKLOAD_CAP,
    };
  },

  async getBidding(conferenceId: number): Promise<BiddingOverviewDto> {
    const conf = conferences.find((c) => c.conferenceId === conferenceId);
    if (!conf || !servesOn.has(key(CURRENT_USER, conferenceId))) {
      fail(`You do not serve on the program committee of conference ${conferenceId}.`);
    }
    const mine = expertise.get(CURRENT_USER) ?? new Set<string>();
    const queue = papers
      .filter((p) => trackOf(p.trackId).conferenceId === conferenceId && !p.authors.includes(CURRENT_USER))
      .map((p) => {
        const k = key(CURRENT_USER, p.paperId);
        const conflict = conflictOf(CURRENT_USER, p.paperId);
        const choice: BidChoice | null = declared.has(k) ? "CONFLICT" : bidLevel(bids.get(k));
        const trackName = trackOf(p.trackId).name;
        return {
          paperId: p.paperId,
          title: p.title,
          trackId: p.trackId,
          trackName,
          abstractText: p.abstract,
          authors: p.authors.map(fullName).join(", "),
          affiliations: [...new Set(p.authors.map((a) => userOf(a).affiliation))].sort().join(", "),
          currentChoice: choice,
          conflictReason: declared.get(k) ?? null,
          autoConflictType: conflict && conflict.type !== "DECLARED" ? conflict.type : null,
          autoConflictReason: conflict && conflict.type !== "DECLARED" ? conflict.reason : null,
          matchesExpertise: mine.has(trackName) || p.keywords.some((kw) => mine.has(kw)),
        };
      });
    const confPrefs = queue.map((p) => bids.get(key(CURRENT_USER, p.paperId)));
    return {
      summary: {
        conferenceId,
        conferenceName: conf!.name,
        assignedCount: workloadOf(CURRENT_USER),
        workloadCap: WORKLOAD_CAP,
        eagerCount: confPrefs.filter((x) => x === 2).length,
        willingCount: confPrefs.filter((x) => x === 1).length,
        notWillingCount: confPrefs.filter((x) => x === 0).length,
        conflictCount: queue.filter((p) => declared.has(key(CURRENT_USER, p.paperId))).length,
      },
      expertise: [...mine].sort(),
      papers: queue,
    };
  },

  async saveBidding(conferenceId: number, choices: BidChoiceRequest[]): Promise<BiddingOverviewDto> {
    // Validate everything first so a failure changes nothing, like the backend transaction.
    const snapshotBids = new Map(bids);
    const snapshotDeclared = new Map(declared);
    try {
      for (const c of choices) {
        if (!paperOf(c.paperId)) fail(`Paper not found: ${c.paperId}`);
        if (conferenceOfPaper(c.paperId) !== conferenceId) {
          fail(`Paper #${c.paperId} does not belong to conference ${conferenceId}.`);
        }
        const k = key(CURRENT_USER, c.paperId);
        if (c.choice === "EAGER") placeBid(CURRENT_USER, c.paperId, 2);
        else if (c.choice === "WILLING") placeBid(CURRENT_USER, c.paperId, 1);
        else if (c.choice === "NOT_WILLING") placeBid(CURRENT_USER, c.paperId, 0);
        else if (c.choice === "CONFLICT") {
          bids.delete(k);
          declared.set(k, c.reason?.trim() || "Conflict of interest declared by reviewer");
        } else {
          bids.delete(k);
          declared.delete(k);
        }
      }
    } catch (err) {
      bids.clear();
      snapshotBids.forEach((v, k) => bids.set(k, v));
      declared.clear();
      snapshotDeclared.forEach((v, k) => declared.set(k, v));
      throw err;
    }
    return this.getBidding(conferenceId);
  },

  async getAssignmentBoard(conferenceId: number): Promise<AssignmentBoardDto> {
    const conf = requireChair(conferenceId);
    const confTracks = tracks
      .filter((t) => t.conferenceId === conferenceId)
      .map(({ trackId, name }) => ({ trackId, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
    const confPapers = papers
      .filter((p) => trackOf(p.trackId).conferenceId === conferenceId)
      .map((p) => {
        const reviewerIds = [...assigned]
          .filter((a) => Number(a.split(":")[0]) === p.paperId)
          .map((a) => Number(a.split(":")[1]));
        return {
          paperId: p.paperId,
          title: p.title,
          trackId: p.trackId,
          trackName: trackOf(p.trackId).name,
          authors: p.authors.map(fullName).join(", "),
          assignedReviewers: reviewerIds.length,
          requiredReviewers: REQUIRED_REVIEWERS,
          assignedReviewerNames: reviewerIds.map((id) => `${userOf(id).title} ${fullName(id)}`).sort(),
        };
      });
    return {
      conferenceId,
      conferenceName: conf.name,
      stats: {
        totalSubmissions: confPapers.length,
        fullyAssigned: confPapers.filter((p) => p.assignedReviewers >= REQUIRED_REVIEWERS).length,
        pendingReviewers: confPapers.filter((p) => p.assignedReviewers < REQUIRED_REVIEWERS).length,
        requiredReviewers: REQUIRED_REVIEWERS,
        adminHandled: 0,
      },
      tracks: confTracks,
      papers: confPapers,
    };
  },

  async listCandidates(paperId: number): Promise<ReviewerCandidateDto[]> {
    if (!paperOf(paperId)) fail(`Paper not found: ${paperId}`);
    const conferenceId = conferenceOfPaper(paperId);
    requireChair(conferenceId);
    const rank = (c: ReviewerCandidateDto) => [
      c.assigned ? 0 : 1,
      c.conflictType ? 1 : 0,
      c.suggestionPriority ?? 3,
      -(c.bidLevel === "EAGER" ? 2 : c.bidLevel === "WILLING" ? 1 : c.bidLevel === "NOT_WILLING" ? 0 : -1),
      c.assignedCount,
    ];
    return [...reviewers]
      .filter((r) => servesOn.has(key(r, conferenceId)))
      .map((r) => {
        const conflict = conflictOf(r, paperId);
        const suggested = isSuggested(r, paperId);
        const preference = bids.get(key(r, paperId));
        return {
          reviewerId: r,
          title: userOf(r).title,
          firstName: userOf(r).first,
          lastName: userOf(r).last,
          affiliation: userOf(r).affiliation,
          expertise: [...(expertise.get(r) ?? [])].sort().join(", ") || null,
          bidLevel: bidLevel(preference) as ReviewerCandidateDto["bidLevel"],
          assignedCount: workloadOf(r),
          workloadCap: WORKLOAD_CAP,
          assigned: assigned.has(key(paperId, r)),
          reviewSubmitted: hasReview(),
          conflictType: conflict?.type ?? null,
          conflictReason: conflict?.reason ?? null,
          suggested,
          suggestionPriority: suggested ? (preference === 2 ? 1 : 2) : null,
        };
      })
      .sort((a, b) => {
        const ra = rank(a);
        const rb = rank(b);
        for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
        return a.lastName.localeCompare(b.lastName);
      });
  },

  async assignReviewer(paperId: number, reviewerId: number): Promise<ReviewerCandidateDto[]> {
    requireChair(conferenceOfPaper(paperId));
    if (assigned.has(key(paperId, reviewerId))) {
      fail(`Reviewer ${reviewerId} is already assigned to paper #${paperId}.`);
    }
    if (!servesOn.has(key(reviewerId, conferenceOfPaper(paperId)))) {
      fail(`Reviewer ${reviewerId} does not serve on the program committee of this paper's conference.`);
    }
    const conflict = conflictOf(reviewerId, paperId);
    if (conflict) {
      fail(`Assignment rejected by trigger check_assignment: conflict of interest (${conflict.reason}).`);
    }
    if (workloadOf(reviewerId) >= WORKLOAD_CAP) {
      fail(
        `Assignment rejected by trigger check_assignment: the reviewer already has ${WORKLOAD_CAP} assigned papers.`,
      );
    }
    assigned.add(key(paperId, reviewerId));
    return this.listCandidates(paperId);
  },

  async unassignReviewer(paperId: number, reviewerId: number): Promise<ReviewerCandidateDto[]> {
    requireChair(conferenceOfPaper(paperId));
    if (!assigned.delete(key(paperId, reviewerId))) {
      fail(`Reviewer ${reviewerId} is not assigned to paper #${paperId}.`);
    }
    return this.listCandidates(paperId);
  },

  async listCommittee(conferenceId: number): Promise<CommitteeMemberDto[]> {
    requireChair(conferenceId);
    return [...reviewers]
      .filter((r) => servesOn.has(key(r, conferenceId)))
      .map((r) => {
        const load = workloadOf(r);
        return {
          reviewerId: r,
          title: userOf(r).title,
          firstName: userOf(r).first,
          lastName: userOf(r).last,
          email: userOf(r).email,
          affiliation: userOf(r).affiliation,
          expertise: [...(expertise.get(r) ?? [])].sort().join(", ") || null,
          assignedCount: load,
          completedCount: 0,
          pendingCount: load,
          workloadCap: WORKLOAD_CAP,
          bidCount: papers.filter(
            (p) => trackOf(p.trackId).conferenceId === conferenceId && bids.has(key(r, p.paperId)),
          ).length,
        };
      })
      .sort((a, b) => a.lastName.localeCompare(b.lastName));
  },

  async listCommitteeInvitations(conferenceId: number): Promise<CommitteeInvitationDto[]> {
    requireChair(conferenceId);
    return [...invitations.entries()]
      .filter(([k]) => Number(k.split(":")[1]) === conferenceId)
      .map(([k, inv]) => {
        const user = users.find((x) => x.id === Number(k.split(":")[0]))!;
        return {
          reviewerId: user.id, firstName: user.first, lastName: user.last, email: user.email,
          affiliation: user.affiliation, status: "Pending" as const, invitedAt: inv, respondedAt: null,
        };
      });
  },

  async inviteCommitteeMember(conferenceId: number, email: string): Promise<CommitteeInvitationDto[]> {
    requireChair(conferenceId);
    const clean = email.trim().toLowerCase();
    const user = users.find((x) => x.email === clean);
    if (!user) fail(`No registered Convene user with e-mail ${clean}.`);
    if (servesOn.has(key(user!.id, conferenceId))) fail(`${clean} already serves on this program committee.`);
    if (invitations.has(key(user!.id, conferenceId))) {
      fail(`${clean} already has a pending invitation to this program committee.`);
    }
    reviewers.add(user!.id);
    invitations.set(key(user!.id, conferenceId), new Date().toISOString());
    return this.listCommitteeInvitations(conferenceId);
  },

  async withdrawCommitteeInvitation(conferenceId: number, reviewerId: number): Promise<CommitteeInvitationDto[]> {
    requireChair(conferenceId);
    if (!invitations.delete(key(reviewerId, conferenceId))) {
      fail(`There is no pending invitation for reviewer ${reviewerId} in this conference.`);
    }
    return this.listCommitteeInvitations(conferenceId);
  },

  async removeCommitteeMember(conferenceId: number, reviewerId: number): Promise<CommitteeMemberDto[]> {
    requireChair(conferenceId);
    const inConference = [...assigned].filter((a) => {
      const [paperId, rid] = a.split(":").map(Number);
      return rid === reviewerId && conferenceOfPaper(paperId) === conferenceId;
    }).length;
    if (inConference > 0) {
      fail(
        `The reviewer still has ${inConference} assigned paper(s) in this conference; remove the assignments first.`,
      );
    }
    if (!servesOn.delete(key(reviewerId, conferenceId))) {
      fail(`Reviewer ${reviewerId} does not serve on this program committee.`);
    }
    return this.listCommittee(conferenceId);
  },
};
