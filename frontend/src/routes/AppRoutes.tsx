import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { AppLayout } from "@/routes/AppLayout";
import { useAuth } from "@/context/AuthContext";
import { useConference } from "@/context/ConferenceContext";
import { getDefaultRouteForRole, getScreenPath } from "@/types/app";

import { Login } from "@/pages/auth/Login";
import { ChairGeneralDashboard } from "@/pages/dashboard/AestheticCalendar";
import { Dash } from "@/pages/dashboard/Dashboard";

import { Create } from "@/pages/chair/CreateConference";
import { Assign } from "@/pages/chair/PaperAssignment";
import { Decide } from "@/pages/chair/AcceptanceDecisions";
import SessionSchedule from "@/pages/chair/SessionSchedule";
import { Sponsorships } from "@/pages/chair/SponsorshipManagement";
import { Awards } from "@/pages/chair/AwardManagement";

import { Bid, Coi } from "@/pages/reviewer/PaperBidding";
import { Review } from "@/pages/reviewer/SubmitReview";

import BrowseConferences from "@/pages/author/BrowseConferences";
import { Submit } from "@/pages/author/SubmitPaper";

import { SponsorPortal } from "@/pages/sponsor/SponsorPortal";

import { UserDirectory } from "@/pages/admin/UserDirectory";
import AdminResearchAreas from "@/pages/admin/AdminResearchAreas";
import { Reports } from "@/pages/admin/AdminReports";

export const AppRoutes = () => {
  const navigate = useNavigate();
  const {
    authed,
    isSponsor,
    sponsorCompany,
    activeRole,
    loginMode,
    users,
    setLoginMode,
    login,
    loginWithAccount,
    logout,
    createAccount,
    createSponsor,
    deleteUser,
    toggleAdmin,
  } = useAuth();

  const {
    activeChairConference,
    setActiveChairConference,
    setChairMyConferencesExpanded,
    activeReviewerConference,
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
  } = useConference();

  const homePath = !authed
    ? "/login"
    : isSponsor
      ? "/sponsor/apply"
      : getDefaultRouteForRole(activeRole);

  const navigateScreen = (screenId: string) => {
    navigate(getScreenPath(activeRole, screenId));
  };

  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Auth */}
        <Route
          path="/login"
          element={
            authed ? (
              <Navigate to={homePath} replace />
            ) : (
              <Login
                mode={loginMode}
                onModeChange={setLoginMode}
                onCreateAccount={createAccount}
                onLoginWithAccount={(user) => {
                  loginWithAccount(user);
                  navigate(user.is_admin ? "/admin/users" : "/chair/dashboard");
                }}
                onCreateSponsor={createSponsor}
                onLogin={(mode, company) => {
                  login(mode, company);
                  if (mode === "sponsor") {
                    navigate("/sponsor/apply");
                  } else if (mode === "admin") {
                    navigate("/admin/users");
                  } else {
                    navigate("/chair/dashboard");
                  }
                }}
              />
            )
          }
        />

        {/* Protected Routes */}
        {authed && (
          <>
            {/* Chair Module */}
            <Route
              path="/chair/dashboard"
              element={
                <ChairGeneralDashboard
                  onGoToConference={(confName) => {
                    setActiveChairConference(confName);
                    setChairMyConferencesExpanded(true);
                    navigate("/chair/overview");
                  }}
                />
              }
            />
            <Route
              path="/chair/overview"
              element={
                <Dash
                  role="Chair"
                  conference={activeChairConference}
                  onNavigate={navigateScreen}
                  manuscripts={authorManuscripts}
                />
              }
            />
            <Route path="/chair/assign" element={<Assign conference={activeChairConference} />} />
            <Route
              path="/chair/decisions"
              element={
                <Decide
                  conference={activeChairConference}
                  papers={chairPapers}
                  setPapers={setChairPapers}
                  onNavigateToSchedule={() => navigate("/chair/schedule")}
                />
              }
            />
            <Route
              path="/chair/schedule"
              element={
                <SessionSchedule
                  conference={activeChairConference}
                  papers={chairPapers}
                  setPapers={setChairPapers}
                />
              }
            />
            <Route
              path="/chair/sponsorships"
              element={
                <Sponsorships
                  conference={activeChairConference}
                  packages={sponsorshipPackages}
                  setPackages={setSponsorshipPackages}
                  applications={sponsorshipApplications}
                  setApplications={setSponsorshipApplications}
                />
              }
            />
            <Route
              path="/chair/awards"
              element={
                <Awards
                  conference={activeChairConference}
                  sponsorshipApplications={sponsorshipApplications}
                />
              }
            />
            <Route path="/chair/create" element={<Create />} />

            {/* Reviewer Module */}
            <Route
              path="/reviewer/dashboard"
              element={
                <Dash
                  role="Reviewer"
                  conference={activeReviewerConference}
                  onNavigate={navigateScreen}
                  manuscripts={authorManuscripts}
                />
              }
            />
            <Route
              path="/reviewer/bidding"
              element={<Bid conference={activeReviewerConference} />}
            />
            <Route path="/reviewer/coi" element={<Coi />} />
            <Route
              path="/reviewer/reviews"
              element={<Review conference={activeReviewerConference} />}
            />

            {/* Author Module */}
            <Route
              path="/author/dashboard"
              element={
                <Dash
                  role="Author"
                  onNavigate={navigateScreen}
                  manuscripts={authorManuscripts}
                  onUpdateManuscript={updateAuthorManuscript}
                />
              }
            />
            <Route
              path="/author/conferences"
              element={
                <BrowseConferences
                  registeredUsers={users}
                  existingManuscripts={authorManuscripts}
                  onPaperSubmitted={(newPaper) => {
                    addAuthorManuscript(newPaper);
                    navigate("/author/dashboard");
                  }}
                  onNavigateToDashboard={() => navigate("/author/dashboard")}
                />
              }
            />
            <Route
              path="/author/submit"
              element={
                <Submit
                  initialConference={activeAuthorConference}
                  initialTrack={activeAuthorTrack}
                  registeredUsers={users}
                />
              }
            />

            {/* Sponsor Module */}
            <Route
              path="/sponsor/apply"
              element={
                <SponsorPortal
                  tab="apply"
                  onTabChange={(nextTab) =>
                    navigate(nextTab === "apply" ? "/sponsor/apply" : "/sponsor/my-sponsorships")
                  }
                  companyName={sponsorCompany}
                  sharedApplications={sponsorshipApplications}
                  onAddApplication={addSponsorshipApplication}
                />
              }
            />
            <Route
              path="/sponsor/my-sponsorships"
              element={
                <SponsorPortal
                  tab="my_sponsorships"
                  onTabChange={(nextTab) =>
                    navigate(nextTab === "apply" ? "/sponsor/apply" : "/sponsor/my-sponsorships")
                  }
                  companyName={sponsorCompany}
                  sharedApplications={sponsorshipApplications}
                  onAddApplication={addSponsorshipApplication}
                />
              }
            />

            {/* Admin Module */}
            <Route
              path="/admin/users"
              element={
                <UserDirectory
                  users={users}
                  onCreateNewUser={() => {
                    logout();
                    setLoginMode("register");
                    navigate("/login");
                  }}
                  onDeleteUser={deleteUser}
                  onToggleAdmin={toggleAdmin}
                />
              }
            />
            <Route path="/admin/research-areas" element={<AdminResearchAreas mode="areas" />} />
            <Route path="/admin/approvals" element={<AdminResearchAreas mode="requests" />} />
            <Route path="/admin/reports" element={<Reports />} />
          </>
        )}

        {/* Fallback */}
        <Route path="*" element={<Navigate to={homePath} replace />} />
      </Route>
    </Routes>
  );
};
