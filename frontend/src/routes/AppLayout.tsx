import { useConference } from "@/context/ConferenceContext";
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { useAuth } from "@/context/AuthContext";
import { useInvitations } from "@/context/useInvitations";
import { roleScreens } from "@/types/app";

export function AppLayout() {
  const { authed, activeRole, isSponsor, error } = useAuth();
  const { error: conferenceError, retryConferences, loadingConferences, activeChairId, activeReviewerId } = useConference();
  const { pathname } = useLocation();
  const inboxOpen = pathname.endsWith("/invitations");
  const inbox = useInvitations(inboxOpen);
  const needsChairConference = !inboxOpen && activeRole === "Chair" && pathname.startsWith("/chair/")
    && !["/chair/create", "/chair/dashboard"].includes(pathname);
  const needsReviewerConference = !inboxOpen && activeRole === "Reviewer" && pathname.startsWith("/reviewer/");
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const title = inboxOpen ? "Invitations" : roleScreens[activeRole].find(screen => screen.path === pathname)?.label
    ?? (pathname === "/author/submit" ? "Submit paper" : "Conflicts of interest");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!authed) setOpen(false);
  }, [authed]);

  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape" && !document.querySelector("dialog[open]")) setOpen(false); };
    const desktop = window.matchMedia("(min-width: 801px)");
    const reset = () => setOpen(false);
    desktop.addEventListener("change", reset);
    document.addEventListener("keydown", escape);
    return () => {
      desktop.removeEventListener("change", reset);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <ErrorBoundary>
      <div className={authed ? "workspace" : "auth-layout"}>
        <Navbar menuOpen={open} toggleMenu={() => setOpen(!open)} closeMenu={close} />
        {authed ? (
          <>
            {open && <button className="nav-backdrop" onClick={close} aria-label="Dismiss navigation" />}
            <Sidebar pending={inbox.count} open={open} close={close} />
            <main className="workspace-main" inert={open}>
              <div className="page-content">
                {(!isSponsor || inboxOpen) && <h1 className="page-title">{title}</h1>}
                {error && <p role="alert" className="mb-4 text-rose-300">{error}</p>}
                {conferenceError && <p role="alert" className="mb-4 text-rose-300">
                  {conferenceError} <button className="ml-2 text-primary underline" onClick={retryConferences}>Retry</button>
                </p>}
                {needsChairConference && !activeChairId
                  ? !conferenceError && <p role="status">{loadingConferences ? "Loading conferences..." : "Create a conference to get started."}</p>
                  : needsReviewerConference && !activeReviewerId
                    ? !conferenceError && <p role="status">{loadingConferences ? "Loading conferences..." : "You are not serving on any program committee yet."}</p>
                    : <Outlet context={inbox} />}
              </div>
            </main>
          </>
        ) : <>
          {error && <p role="alert" className="text-rose-300">{error}</p>}
          <Outlet />
        </>}
      </div>
    </ErrorBoundary>
  );
}
