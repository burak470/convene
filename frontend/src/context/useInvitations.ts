import { useEffect, useState } from "react";
import { adminApi } from "@/api/adminApi";
import { conferenceApi, type CommitteeInvitation } from "@/api/conferenceApi";
import { sponsorshipApi } from "@/api/sponsorshipApi";
import type { ConferenceSummaryDTO } from "@/types/models";
import type { SponsorshipOverviewDto } from "@/types/sponsorship";
import { useAuth } from "./AuthContext";

interface Inbox {
  invitations: CommitteeInvitation[];
  requests: ConferenceSummaryDTO[];
  offers: SponsorshipOverviewDto[];
}

const empty: Inbox = { invitations: [], requests: [], offers: [] };

export function useInvitations(open: boolean) {
  const { currentUser, activeRole, isSponsor, refreshSession } = useAuth();
  const admin = activeRole === "Admin";
  const academic = !admin && !isSponsor && !!currentUser;
  const reviewer = academic && !!currentUser?.roles.includes("Reviewer");
  const sponsor = isSponsor && open;
  const [items, setItems] = useState<Inbox>(empty);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const reload = () => setRevision(value => value + 1);

  useEffect(() => {
    let live = true;
    let fetching = false;
    async function refresh() {
      if (fetching) return;
      fetching = true;
      try {
        let data = empty;
        if (admin) {
          const conferences = await adminApi.conferences();
          data = { ...empty, requests: conferences.filter(c => c.status === "Pending Approval") };
        } else if (academic) {
          let hasReviewer = reviewer;
          if (!hasReviewer) {
            const latest = await refreshSession();
            hasReviewer = !!latest?.user?.roles?.includes("Reviewer");
          }
          if (hasReviewer) {
            data = { ...empty, invitations: await conferenceApi.invitations() };
          }
        } else if (sponsor) {
          const { applications } = await sponsorshipApi.getMyPortfolio();
          data = { ...empty, offers: applications.filter(a => a.status !== "Pending") };
        }
        if (live) { setItems(data); setFailed(false); }
      } catch {
        if (live) setFailed(true);
      } finally {
        fetching = false;
        if (live) setLoading(false);
      }
    }
    if (sponsor) setLoading(true);
    void refresh();
    if (!admin && !academic && !sponsor) return;
    const onVisible = () => { if (!document.hidden) void refresh(); };
    const timer = window.setInterval(onVisible, 60000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [admin, academic, reviewer, sponsor, open, revision, currentUser?.email]);

  function resolved(id: number) {
    setItems(previous => ({
      ...previous,
      invitations: previous.invitations.filter(item => item.conferenceId !== id),
      requests: previous.requests.filter(item => item.conferenceId !== id),
    }));
    reload();
  }

  return { ...items, loading, failed, reload, resolved, count: items.invitations.length + items.requests.length };
}
