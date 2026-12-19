import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { chairApi, conferenceApi, paperApi, sponsorshipApi, USE_MOCK } from "@/api";
import { useAuth } from "@/context/AuthContext";
import type {
  AuthorManuscript,
  ConfSponsorshipApplication,
  ConfSponsorshipPackage,
  PaperDecideItem,
} from "@/types/models";
import {
  defaultSponsorshipApplications,
  defaultSponsorshipPackages,
  initialAuthorManuscripts,
} from "@/data/mockData";
import { defaultChairPapers } from "@/pages/chair/AcceptanceDecisions";

export interface ConferenceContextValue {
  chairConferences: string[];
  chairMyConferencesExpanded: boolean;
  setChairMyConferencesExpanded: (expanded: boolean) => void;
  activeChairConference: string;
  setActiveChairConference: (conf: string) => void;

  reviewerConferences: string[];
  reviewerMyConferencesExpanded: boolean;
  setReviewerMyConferencesExpanded: (expanded: boolean) => void;
  activeReviewerConference: string;
  setActiveReviewerConference: (conf: string) => void;

  activeAuthorConference: string;
  activeAuthorTrack: string;
  authorManuscripts: AuthorManuscript[];
  authorManuscriptsError: string | null;
  /** Rejects with the server's message when the submission is refused. */
  addAuthorManuscript: (
    manuscript: AuthorManuscript,
    trackId: number | undefined,
    file: File,
  ) => Promise<void>;
  uploadAuthorManuscriptVersion: (
    paper: AuthorManuscript,
    file: File,
    revisionNote: string,
  ) => Promise<AuthorManuscript>;

  chairPapers: PaperDecideItem[];
  setChairPapers: Dispatch<SetStateAction<PaperDecideItem[]>>;

  sponsorshipPackages: ConfSponsorshipPackage[];
  setSponsorshipPackages: Dispatch<SetStateAction<ConfSponsorshipPackage[]>>;
  sponsorshipApplications: ConfSponsorshipApplication[];
  setSponsorshipApplications: Dispatch<SetStateAction<ConfSponsorshipApplication[]>>;
  addSponsorshipApplication: (app: ConfSponsorshipApplication) => void;
}

const ConferenceContext = createContext<ConferenceContextValue | null>(null);

export const ConferenceProvider = ({ children }: { children: ReactNode }) => {
  const { authed, activeRole, currentUser } = useAuth();
  const [chairConferences, setChairConferences] = useState<string[]>([
    "SIGMOD 2026",
    "VLDB 2026",
    "ICDE 2026",
  ]);
  const [chairMyConferencesExpanded, setChairMyConferencesExpanded] = useState(true);
  const [activeChairConference, setActiveChairConference] = useState("SIGMOD 2026");

  const [reviewerConferences, setReviewerConferences] = useState<string[]>([
    "SIGMOD 2026",
    "VLDB 2026",
    "ICDE 2026",
  ]);
  const [reviewerMyConferencesExpanded, setReviewerMyConferencesExpanded] = useState(true);
  const [activeReviewerConference, setActiveReviewerConference] = useState("SIGMOD 2026");

  const [activeAuthorConference] = useState("SIGMOD 2026");
  const [activeAuthorTrack] = useState("Storage Systems");
  const [authorManuscripts, setAuthorManuscripts] = useState<AuthorManuscript[]>(
    USE_MOCK ? initialAuthorManuscripts : [],
  );
  const [authorManuscriptsError, setAuthorManuscriptsError] = useState<string | null>(null);

  const [chairPapers, setChairPapers] = useState<PaperDecideItem[]>(defaultChairPapers);
  const [sponsorshipPackages, setSponsorshipPackages] = useState<ConfSponsorshipPackage[]>(
    defaultSponsorshipPackages,
  );
  const [sponsorshipApplications, setSponsorshipApplications] = useState<
    ConfSponsorshipApplication[]
  >(defaultSponsorshipApplications);

  useEffect(() => {
    conferenceApi
      .listChairConferences()
      .then((list) => {
        if (list.length > 0) setChairConferences(list);
      })
      .catch(() => {});

    conferenceApi
      .listReviewerConferences()
      .then((list) => {
        if (list.length > 0) setReviewerConferences(list);
      })
      .catch(() => {});

    chairApi
      .listConferencePapers(activeChairConference)
      .then((list) => {
        if (list.length > 0) setChairPapers(list);
      })
      .catch(() => {});

    sponsorshipApi
      .listPackages()
      .then((list) => {
        if (list.length > 0) setSponsorshipPackages(list);
      })
      .catch(() => {});

    sponsorshipApi
      .listApplications()
      .then((list) => {
        if (list.length > 0) setSponsorshipApplications(list);
      })
      .catch(() => {});
  }, [activeChairConference]);

  // Reloaded whenever the author view is entered, since chairs change paper statuses meanwhile
  useEffect(() => {
    if (USE_MOCK || !authed || activeRole !== "Author") return;
    let cancelled = false;
    paperApi
      .listAuthorManuscripts()
      .then((list) => {
        if (cancelled) return;
        setAuthorManuscripts(list);
        setAuthorManuscriptsError(null);
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setAuthorManuscripts([]);
        setAuthorManuscriptsError(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, [authed, activeRole, currentUser]);

  const addAuthorManuscript = async (
    manuscript: AuthorManuscript,
    trackId: number | undefined,
    file: File,
  ) => {
    const saved = await paperApi.submitPaper(manuscript, trackId, file);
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

  const addSponsorshipApplication = (app: ConfSponsorshipApplication) => {
    void sponsorshipApi.submitApplication(app);
    setSponsorshipApplications((prev) => [app, ...prev]);
  };

  return (
    <ConferenceContext.Provider
      value={{
        chairConferences,
        chairMyConferencesExpanded,
        setChairMyConferencesExpanded,
        activeChairConference,
        setActiveChairConference,
        reviewerConferences,
        reviewerMyConferencesExpanded,
        setReviewerMyConferencesExpanded,
        activeReviewerConference,
        setActiveReviewerConference,
        activeAuthorConference,
        activeAuthorTrack,
        authorManuscripts,
        authorManuscriptsError,
        addAuthorManuscript,
        uploadAuthorManuscriptVersion,
        chairPapers,
        setChairPapers,
        sponsorshipPackages,
        setSponsorshipPackages,
        sponsorshipApplications,
        setSponsorshipApplications,
        addSponsorshipApplication,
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
