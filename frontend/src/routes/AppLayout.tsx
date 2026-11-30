import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { SupportModal } from "@/components/SupportModal";
import { useAuth } from "@/context/AuthContext";
import { useConference } from "@/context/ConferenceContext";
import {
  allScreens,
  getDefaultRouteForRole,
  getScreenPath,
  roleScreens,
  type Role,
} from "@/types/app";

export const AppLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showSupportModal, setShowSupportModal] = useState(false);

  const {
    authed,
    isSponsor,
    sponsorCompany,
    activeRole,
    currentUser,
    loginMode,
    setActiveRole,
    setLoginMode,
    logout,
  } = useAuth();

  const {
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
  } = useConference();

  const currentRoleScreens = roleScreens[activeRole] || roleScreens.Chair;
  const activeScreen =
    currentRoleScreens.find((s) => s.path === location.pathname) ||
    allScreens.find((s) => s.path === location.pathname) ||
    (location.pathname === "/author/submit"
      ? { id: "submit", no: "02", label: "Submit Paper", role: "Author" as Role, path: "/author/submit", fr: "" }
      : currentRoleScreens[0]);

  const sponsorTab: "apply" | "my_sponsorships" = location.pathname.includes("my-sponsorships")
    ? "my_sponsorships"
    : "apply";

  const handleRoleChange = (role: Role) => {
    setActiveRole(role);
    navigate(getDefaultRouteForRole(role));
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleLogoClick = () => {
    if (!authed) {
      setLoginMode("academic");
      navigate("/login");
      return;
    }
    if (isSponsor) {
      navigate("/sponsor/apply");
    } else {
      navigate(getDefaultRouteForRole(activeRole));
    }
  };

  const handleSelectScreen = (screenId: string) => {
    navigate(getScreenPath(activeRole, screenId));
  };

  return (
    <div className="min-h-screen bg-[#a8aab0] flex justify-center items-center p-3 sm:p-8">
      <div
        className="relative w-full max-w-[1200px] min-h-[650px] rounded-[20px] border border-white/10 p-6 sm:p-10 flex flex-col overflow-hidden text-[#86868b] shadow-[0_35px_60px_-15px_rgba(0,0,0,0.6)]"
        style={{ background: "linear-gradient(135deg, #2a2a2b 0%, #171718 100%)" }}
      >
        <ErrorBoundary>
          <Navbar
            authed={authed}
            isSponsor={isSponsor}
            sponsorCompany={sponsorCompany}
            activeRole={activeRole}
            currentUser={currentUser}
            loginMode={loginMode}
            onLogoClick={handleLogoClick}
            onLogout={handleLogout}
            onRoleChange={handleRoleChange}
            onLoginModeChange={(mode) => {
              setLoginMode(mode);
              navigate("/login");
            }}
            onOpenSupport={() => setShowSupportModal(true)}
          />

          {!authed ? (
            <Outlet />
          ) : isSponsor ? (
            <div className="relative z-10 flex flex-col lg:flex-row gap-8 flex-1">
              <nav className="lg:w-64 shrink-0 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible">
                <div className="hidden lg:block px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#86868b]/70">
                  Sponsor Portal
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/sponsor/apply")}
                  className={`flex gap-3 items-baseline whitespace-nowrap text-left px-4 py-2.5 text-sm rounded-xl transition cursor-pointer ${
                    sponsorTab === "apply"
                      ? "bg-[#fcd386] text-[#1d1d1f] font-semibold shadow-sm"
                      : "hover:bg-white/5 hover:text-[#f2e7d5]"
                  }`}
                >
                  <span className="text-[11px] tabular-nums opacity-60">00</span>
                  <span>Apply</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/sponsor/my-sponsorships")}
                  className={`flex gap-3 items-baseline whitespace-nowrap text-left px-4 py-2.5 text-sm rounded-xl transition cursor-pointer ${
                    sponsorTab === "my_sponsorships"
                      ? "bg-[#fcd386] text-[#1d1d1f] font-semibold shadow-sm"
                      : "hover:bg-white/5 hover:text-[#f2e7d5]"
                  }`}
                >
                  <span className="text-[11px] tabular-nums opacity-60">01</span>
                  <span>My Sponsorships</span>
                </button>
              </nav>

              <main className="flex-1 min-w-0">
                <Outlet />
              </main>
            </div>
          ) : (
            <div className="relative z-10 flex flex-col lg:flex-row gap-8 flex-1">
              <Sidebar
                activeRole={activeRole}
                activeScreenId={activeScreen.id}
                onSelectScreen={handleSelectScreen}
                currentRoleScreens={currentRoleScreens}
                chairConferences={chairConferences}
                chairMyConferencesExpanded={chairMyConferencesExpanded}
                setChairMyConferencesExpanded={setChairMyConferencesExpanded}
                activeChairConference={activeChairConference}
                setActiveChairConference={setActiveChairConference}
                reviewerConferences={reviewerConferences}
                reviewerMyConferencesExpanded={reviewerMyConferencesExpanded}
                setReviewerMyConferencesExpanded={setReviewerMyConferencesExpanded}
                activeReviewerConference={activeReviewerConference}
                setActiveReviewerConference={setActiveReviewerConference}
              />

              <main className="flex-1 min-w-0">
                <div className="mb-8">
                  <h1 className="text-4xl font-medium tracking-tight text-[#f2e7d5]">
                    {activeScreen.label}
                  </h1>
                </div>
                <Outlet />
              </main>
            </div>
          )}
        </ErrorBoundary>

        {showSupportModal && <SupportModal onClose={() => setShowSupportModal(false)} />}
      </div>
    </div>
  );
};
