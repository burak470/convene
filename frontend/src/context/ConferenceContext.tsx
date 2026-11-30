import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { chairApi, conferenceApi, paperApi, sponsorshipApi } from "@/api";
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
  addAuthorManuscript: (manuscript: AuthorManuscript) => void;
  updateAuthorManuscript: (updated: AuthorManuscript) => void;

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
  const [authorManuscripts, setAuthorManuscripts] =
    useState<AuthorManuscript[]>(initialAuthorManuscripts);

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

    paperApi
      .listAuthorManuscripts()
      .then((list) => {
        if (list.length > 0) setAuthorManuscripts(list);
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

  const addAuthorManuscript = (manuscript: AuthorManuscript) => {
    void paperApi.submitPaper(manuscript);
    setAuthorManuscripts((prev) => [manuscript, ...prev]);
  };

  const updateAuthorManuscript = (updated: AuthorManuscript) => {
    setAuthorManuscripts((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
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
        addAuthorManuscript,
        updateAuthorManuscript,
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
