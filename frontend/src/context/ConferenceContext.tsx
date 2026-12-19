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
import { USE_MOCK, chairApi, conferenceApi, paperApi, sponsorshipApi } from "@/api";
import type {
  AuthorManuscript,
  ConferenceSummaryDTO,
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
  chairCatalog: ConferenceSummaryDTO[];
  addConference: (conference: ConferenceSummaryDTO) => void;
  activeChairId?: number;
  activeReviewerId?: number;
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
  addAuthorManuscript: (manuscript: AuthorManuscript, file?: File) => Promise<void>;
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

export const conferenceLabel = (c: ConferenceSummaryDTO) => c.name + " #" + c.conferenceId;

export const ConferenceProvider = ({ children }: { children: ReactNode }) => {
  const { currentUser, isSponsor } = useAuth();
  const [chairCatalog, setChairCatalog] = useState<ConferenceSummaryDTO[]>([]);
  const [committee, setCommittee] = useState<ConferenceSummaryDTO[]>([]);
  const [chairMyConferencesExpanded, setChairMyConferencesExpanded] = useState(true);
  const [reviewerMyConferencesExpanded, setReviewerMyConferencesExpanded] = useState(true);
  const [chairChoice, setActiveChairConference] = useState("");
  const [reviewerChoice, setActiveReviewerConference] = useState("");
  const chairConferences = chairCatalog.map(conferenceLabel);
  const reviewerConferences = committee.map(conferenceLabel);
  const activeChairConference = chairConferences.includes(chairChoice) ? chairChoice : chairConferences[0] ?? "";
  const activeReviewerConference = reviewerConferences.includes(reviewerChoice) ? reviewerChoice : reviewerConferences[0] ?? "";
  const activeChairId = chairCatalog[chairConferences.indexOf(activeChairConference)]?.conferenceId;
  const activeReviewerId = committee[reviewerConferences.indexOf(activeReviewerConference)]?.conferenceId;
  const activeAuthorConference = "";
  const activeAuthorTrack = "";
  const [error, setError] = useState("");
  const [authorManuscripts, setAuthorManuscripts] =
    useState<AuthorManuscript[]>(USE_MOCK ? initialAuthorManuscripts : []);

  const [chairPapers, setChairPapers] = useState<PaperDecideItem[]>(USE_MOCK ? defaultChairPapers : []);
  const [sponsorshipPackages, setSponsorshipPackages] = useState<ConfSponsorshipPackage[]>(
    USE_MOCK ? defaultSponsorshipPackages : [],
  );
  const [sponsorshipApplications, setSponsorshipApplications] = useState<
    ConfSponsorshipApplication[]
  >(USE_MOCK ? defaultSponsorshipApplications : []);

  useEffect(() => {
    let live = true;
    const failed = () => { if (live) setError("Could not load your conferences."); };
    if (currentUser?.roles.includes("Chair")) {
      conferenceApi.listChairConferences().then(list => { if (live) setChairCatalog(list); }).catch(failed);
    }
    if (currentUser?.roles.includes("Reviewer")) {
      conferenceApi.listReviewerConferences().then(list => { if (live) setCommittee(list); }).catch(failed);
    }
    if (currentUser?.roles.includes("Author") && !USE_MOCK) {
      paperApi.listAuthorManuscripts().then(list => { if (live) setAuthorManuscripts(list); })
        .catch(() => { if (live) setError("Manuscripts are unavailable."); });
    }
    return () => { live = false; };
  }, [currentUser]);

  useEffect(() => {
    if (USE_MOCK || (!activeChairId && !isSponsor)) return;
    let live = true;
    const failed = () => { if (live) setError("Some conference data is unavailable."); };
    if (activeChairId) {
      chairApi.listConferencePapers(activeChairId).then(list => { if (live) setChairPapers(list); }).catch(failed);
    }
    sponsorshipApi.listPackages(activeChairId).then(list => { if (live) setSponsorshipPackages(list); }).catch(failed);
    sponsorshipApi.listApplications(activeChairId).then(list => { if (live) setSponsorshipApplications(list); }).catch(failed);
    return () => { live = false; };
  }, [activeChairId, isSponsor]);

  const addAuthorManuscript = async (manuscript: AuthorManuscript, file?: File) => {
    const saved = await paperApi.submitPaper(manuscript, file);
    setAuthorManuscripts((prev) => [saved, ...prev]);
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
        chairCatalog, activeChairId, activeReviewerId,
        addConference: conf => {
          setChairCatalog(previous => [conf, ...previous.filter(c => c.conferenceId !== conf.conferenceId)]);
          setActiveChairConference(conferenceLabel(conf));
        },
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
      {error && <p role="alert">{error}</p>}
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
