import { useAuth } from "@/context/AuthContext";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { USE_MOCK, USE_PAPER_MOCK, conferenceApi, paperApi } from "@/api";
import type {
  AuthorManuscript,
  ConferenceSummaryDTO,
  PaperDecideItem,
} from "@/types/models";
import {
  initialAuthorManuscripts,
} from "@/data/mockData";
import { defaultChairPapers } from "@/pages/chair/AcceptanceDecisions";

export interface ConferenceContextValue {
  error: string;
  loadingConferences: boolean;
  retryConferences: () => void;
  chairCatalog: ConferenceSummaryDTO[];
  addConference: (conference: ConferenceSummaryDTO) => void;
  activeChairId?: number;
  activeReviewerId?: number;
  chairConferences: string[];
  activeChairConference: string;
  setActiveChairConference: (conf: string) => void;

  reviewerConferences: string[];
  activeReviewerConference: string;
  setActiveReviewerConference: (conf: string) => void;

  authorManuscripts: AuthorManuscript[];
  addAuthorManuscript: (manuscript: AuthorManuscript, file?: File) => Promise<void>;
  authorManuscriptsError: string | null;
  uploadAuthorManuscriptVersion: (
    paper: AuthorManuscript,
    file: File,
    revisionNote: string,
  ) => Promise<AuthorManuscript>;

  chairPapers: PaperDecideItem[];
  setChairPapers: Dispatch<SetStateAction<PaperDecideItem[]>>;

}

const ConferenceContext = createContext<ConferenceContextValue | null>(null);

export const conferenceLabel = (c: ConferenceSummaryDTO) => c.name + " #" + c.conferenceId;

export const ConferenceProvider = ({ children }: { children: ReactNode }) => {
  const { currentUser, activeRole } = useAuth();
  const [chairCatalog, setChairCatalog] = useState<ConferenceSummaryDTO[]>([]);
  const [committee, setCommittee] = useState<ConferenceSummaryDTO[]>([]);
  const [chairChoice, setActiveChairConference] = useState("");
  const [reviewerChoice, setActiveReviewerConference] = useState("");
  const chairConferences = chairCatalog.map(conferenceLabel);
  const reviewerConferences = committee.map(conferenceLabel);
  const activeChairConference = chairConferences.includes(chairChoice) ? chairChoice : chairConferences[0] ?? "";
  const activeReviewerConference = reviewerConferences.includes(reviewerChoice) ? reviewerChoice : reviewerConferences[0] ?? "";
  const activeChairId = chairCatalog[chairConferences.indexOf(activeChairConference)]?.conferenceId;
  const activeReviewerId = committee[reviewerConferences.indexOf(activeReviewerConference)]?.conferenceId;
  const [attempt, setAttempt] = useState(0);
  const [chairStatus, setChairStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [reviewerStatus, setReviewerStatus] = useState<"loading" | "ready" | "failed">("loading");
  const status = activeRole === "Chair" ? chairStatus : activeRole === "Reviewer" ? reviewerStatus : "ready";
  const error = status === "failed" ? "Could not load your conferences." : "";
  const retryConferences = () => {
    if (activeRole === "Chair") setChairStatus("loading");
    if (activeRole === "Reviewer") setReviewerStatus("loading");
    setAttempt(n => n + 1);
  };
  const [authorManuscripts, setAuthorManuscripts] =
    useState<AuthorManuscript[]>(USE_PAPER_MOCK ? initialAuthorManuscripts : []);
  const [authorManuscriptsError, setAuthorManuscriptsError] = useState<string | null>(null);

  const [chairPapers, setChairPapers] = useState<PaperDecideItem[]>(USE_MOCK ? defaultChairPapers : []);

  const currentUserId = currentUser?.user_id ?? null;

  // Clear all user-scoped conference and manuscript state on logout or account switch
  useEffect(() => {
    setChairCatalog([]);
    setCommittee([]);
    setActiveChairConference("");
    setActiveReviewerConference("");
    setChairStatus("loading");
    setReviewerStatus("loading");
    setAuthorManuscripts(USE_PAPER_MOCK ? initialAuthorManuscripts : []);
    setAuthorManuscriptsError(null);
    setChairPapers(USE_MOCK ? defaultChairPapers : []);
  }, [currentUserId]);

  useEffect(() => {
    let live = true;
    if (activeRole === "Chair" && currentUser?.roles.includes("Chair")) {
      setChairStatus("loading");
      conferenceApi.listChairConferences().then(list => {
        if (live) { setChairCatalog(list); setChairStatus("ready"); }
      }).catch(() => { if (live) setChairStatus("failed"); });
    } else if (activeRole === "Chair") {
      setChairStatus("ready");
    }
    if (activeRole === "Reviewer" && currentUser?.roles.includes("Reviewer")) {
      setReviewerStatus("loading");
      conferenceApi.listReviewerConferences().then(list => {
        if (live) { setCommittee(list); setReviewerStatus("ready"); }
      }).catch(() => { if (live) setReviewerStatus("failed"); });
    } else if (activeRole === "Reviewer") {
      setReviewerStatus("ready");
    }
    return () => { live = false; };
  }, [activeRole, currentUserId, currentUser, attempt]);

  useEffect(() => {
    let live = true;
    if (currentUser?.roles.includes("Author") && !USE_PAPER_MOCK) {
      paperApi.listAuthorManuscripts()
        .then(list => { if (live) { setAuthorManuscripts(list); setAuthorManuscriptsError(null); } })
        .catch((e: Error) => { if (live) { setAuthorManuscriptsError(e.message); } });
    }
    return () => { live = false; };
  }, [currentUser]);

  useEffect(() => {
    setChairPapers(USE_MOCK ? defaultChairPapers : []);
  }, [activeChairId]);

  const addAuthorManuscript = async (manuscript: AuthorManuscript, file?: File) => {
    const saved = await paperApi.submitPaper(manuscript, file);
    setAuthorManuscripts((prev) => [saved, ...prev]);
  };

  const uploadAuthorManuscriptVersion = async (
    paper: AuthorManuscript,
    file: File,
    revisionNote: string,
  ) => {
    const updated = await paperApi.uploadPaperVersion(paper, file, revisionNote);
    setAuthorManuscripts((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    return updated;
  };

  return (
    <ConferenceContext.Provider
      value={{
        error, loadingConferences: status === "loading", retryConferences, chairCatalog, activeChairId, activeReviewerId,
        addConference: conf => {
          setChairStatus("ready");
          setChairCatalog(previous => [conf, ...previous.filter(c => c.conferenceId !== conf.conferenceId)]);
          setActiveChairConference(conferenceLabel(conf));
        },
        chairConferences,
        activeChairConference,
        setActiveChairConference,
        reviewerConferences,
        activeReviewerConference,
        setActiveReviewerConference,
        authorManuscripts,
        addAuthorManuscript,
        authorManuscriptsError,
        uploadAuthorManuscriptVersion,
        chairPapers,
        setChairPapers,
      }}
    >
      {children}
    </ConferenceContext.Provider>
  );
};

export const useConference = (): ConferenceContextValue => {
  const ctx = useContext(ConferenceContext);
  if (!ctx) {
    throw new Error("useConference must be used inside ConferenceProvider");
  }
  return ctx;
};
