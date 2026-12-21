import { useState } from "react";
import { LogoutDialog } from "./LogoutDialog";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Award, Bell, BookOpen, CalendarDays, CalendarPlus, ChartColumn, ChevronDown,
  ClipboardCheck, Compass, FileCheck, FileText, Handshake, LayoutDashboard,
  LogOut, Package, PanelsTopLeft, ShieldAlert, Users, UserRoundCheck, Vote, type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useConference } from "@/context/ConferenceContext";
import { roleScreens } from "@/types/app";

const icons: Record<string, LucideIcon> = {
  dash: LayoutDashboard, browse: Compass, "conf-overview": PanelsTopLeft,
  assign: UserRoundCheck, decide: FileCheck, schedule: CalendarDays,
  sponsorships: Handshake, awards: Award, create: CalendarPlus, bid: Vote,
  review: ClipboardCheck, users: Users, research: BookOpen, approvals: ClipboardCheck,
  reports: ChartColumn, apply: Package, portfolio: Handshake, chairPapers: ShieldAlert,
};

const sponsorScreens = [
  { id: "apply", path: "/sponsor/apply", label: "Apply for sponsorship" },
  { id: "portfolio", path: "/sponsor/my-sponsorships", label: "My sponsorships" },
];

export function Sidebar({ open, close, pending }: { pending: number; open: boolean; close: () => void }) {
  const { activeRole, isSponsor } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const navigate = useNavigate();
  const {
    chairConferences, activeChairConference, setActiveChairConference, loadingConferences, error,
    reviewerConferences, activeReviewerConference, setActiveReviewerConference,
  } = useConference();
  const chair = activeRole === "Chair";
  const conferences = chair ? chairConferences : reviewerConferences;
  const screens = isSponsor ? sponsorScreens : roleScreens[activeRole];

  return (
    <aside id="sidebar" className={open ? "sidebar is-open" : "sidebar"}>
      <nav aria-label="Main navigation">
        <div>
          <NavLink className="nav-item" onClick={close} to={isSponsor ? "/sponsor/invitations" : "/" + activeRole.toLowerCase() + "/invitations"}>
            <Bell size={18} aria-hidden="true" />
            Invitations
            {pending > 0 && <span aria-label={pending + " pending"} className="ml-auto rounded-full bg-primary/15 px-2 text-xs font-semibold text-primary">{pending}</span>}
          </NavLink>
        </div>
        {screens.map(screen => {
          const Icon = activeRole === "Author" && screen.id === "dash" ? FileText : icons[screen.id];
          const scoped = (chair || activeRole === "Reviewer") && !["create", "dash"].includes(screen.id);
          const unavailable = scoped && !conferences.length;
          if (unavailable && !chair) return null;
          return (
            <div key={screen.id}>
              {(screen.id === "conf-overview" || screen.id === "bid") && (
                <label className="conference-select">
                  <select disabled={unavailable} value={chair ? activeChairConference : activeReviewerConference}
                    aria-label="Active conference" onChange={e => {
                      if (chair) setActiveChairConference(e.target.value);
                      else setActiveReviewerConference(e.target.value);
                      navigate(screen.path);
                      close();
                    }}>
                    {unavailable && <option value="">{loadingConferences ? "Loading conferences..." : error ? "Conferences unavailable" : "No conferences yet"}</option>}
                    {conferences.map(name => <option key={name}>{name}</option>)}
                  </select>
                  <ChevronDown size={15} />
                </label>
              )}
              {unavailable ? (
                <button type="button" disabled className="nav-item">
                  <Icon size={18} aria-hidden="true" />
                  {screen.label}
                </button>
              ) : <NavLink to={screen.path} className="nav-item" onClick={close}>
                <Icon size={18} aria-hidden="true" />
                {screen.label}
              </NavLink>}
            </div>
          );
        })}
      </nav>
      <div className="sidebar-footer">
        <button className="nav-item logout" onClick={() => setConfirmLogout(true)}>
          <LogOut size={18} />Logout
        </button>
      </div>
      {confirmLogout && <LogoutDialog onDismiss={() => setConfirmLogout(false)} />}
    </aside>
  );
}
