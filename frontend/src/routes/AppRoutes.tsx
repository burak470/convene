import { useEffect, useState } from "react";
import type { ConfSponsorshipApplication } from "@/types/models";
import { sponsorshipApi } from "@/api/sponsorshipApi";
import { authApi } from "@/api";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Invitations } from "@/pages/Invitations";
import { AppLayout } from "@/routes/AppLayout";
import { useAuth } from "@/context/AuthContext";
import { useConference } from "@/context/ConferenceContext";
import { getDefaultRouteForRole, getScreenPath } from "@/types/app";

import { Login } from "@/pages/auth/Login";
import { ChairGeneralDashboard } from "@/pages/dashboard/AestheticCalendar";
import { Dash } from "@/pages/dashboard/Dashboard";

import { Create } from "@/pages/chair/CreateConference";
import { ConferenceOverview } from "@/pages/chair/ConferenceOverview";
import { Assign } from "@/pages/chair/PaperAssignment";
import { Decide } from "@/pages/chair/AcceptanceDecisions";
import SessionSchedule from "@/pages/chair/SessionSchedule";
import { Sponsorships } from "@/pages/chair/SponsorshipManagement";
import { Awards } from "@/pages/chair/AwardManagement";

import { Bid } from "@/pages/reviewer/PaperBidding";
import { Review } from "@/pages/reviewer/SubmitReview";

import BrowseConferences from "@/pages/author/BrowseConferences";

import { SponsorPortal } from "@/pages/sponsor/SponsorPortal";

import { UserDirectory } from "@/pages/admin/UserDirectory";
import AdminResearchAreas from "@/pages/admin/AdminResearchAreas";
import { Reports } from "@/pages/admin/AdminReports";
import { AdminChairPapers } from "@/pages/admin/AdminChairPapers";

function ConferenceAwards() {
  const { activeChairId, activeChairConference } = useConference();
  const [applications, setApplications] = useState<ConfSponsorshipApplication[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    if (activeChairId) sponsorshipApi.listApplications(activeChairId)
      .then(list => { if (live) setApplications(list); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [activeChairId]);
  if (!activeChairId) return <p>Select a conference first.</p>;
  if (failed) return <p role="alert">Could not load conference sponsors.</p>;
  return <Awards conference={activeChairConference} sponsorshipApplications={applications} />;
}

export const AppRoutes = () => {
  const navigate = useNavigate();
  const {
    authed,
    isSponsor,
    sponsorId,
    activeRole,
    loginMode,
    users,
    currentUser,
    setLoginMode,
    login,
    createAccount,
    createSponsor,
    deleteUser,
    toggleAdmin, grantRole,
  } = useAuth();

  const {
    activeChairConference,
    setActiveChairConference,
    activeReviewerConference,
    authorManuscripts,
    addAuthorManuscript,
    authorManuscriptsError,
    uploadAuthorManuscriptVersion,
    chairPapers,
    setChairPapers,
    activeChairId,
  } = useConference();

  const homePath = !authed
    ? "/login"
    : isSponsor
      ? "/sponsor/apply"
      : getDefaultRouteForRole(activeRole);

  const { pathname } = useLocation();
  const section = isSponsor ? "sponsor" : activeRole.toLowerCase();
  if (authed && !pathname.startsWith("/" + section + "/")) {
    return <Navigate to={homePath} replace />;
  }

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
                onCreateSponsor={createSponsor}
                onLogin={login}
              />
            )
          }
        />

        {/* Protected Routes */}
        {authed && (
          <>
            <Route path={"/" + section + "/invitations"} element={<Invitations />} />
            {/* Chair Module */}
            <Route
              path="/chair/dashboard"
              element={
                <ChairGeneralDashboard
                  onGoToConference={(confName) => {
                    setActiveChairConference(confName);
                    navigate("/chair/overview");
                  }}
                />
              }
            />
            <Route path="/chair/overview" element={<ConferenceOverview />} />
            <Route path="/chair/assign" element={<Assign conference={activeChairConference} />} />
            <Route
              path="/chair/decisions"
              element={
                <Decide
                  key={activeChairId}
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
                  key={activeChairId}
                  conference={activeChairConference}
                  papers={chairPapers}
                  setPapers={setChairPapers}
                />
              }
            />
            <Route
              path="/chair/sponsorships"
              element={
                <Sponsorships key={activeChairId} />
              }
            />
            <Route
              path="/chair/awards"
              element={
                <ConferenceAwards key={activeChairId} />
              }
            />
            <Route path="/chair/create" element={<Create />} />

            {/* Reviewer Module */}
            <Route
              path="/reviewer/dashboard"
              element={
                activeReviewerConference ? (
                  <Dash
                    role="Reviewer"
                    conference={activeReviewerConference}
                    onNavigate={navigateScreen}
                    manuscripts={authorManuscripts}
                  />
                ) : <p>No reviewer conference selected.</p>
              }
            />
            <Route
              path="/reviewer/bidding"
              element={<Bid conference={activeReviewerConference} />}
            />
            <Route
              path="/reviewer/coi"
              element={<Bid conference={activeReviewerConference} />}
            />
            <Route
              path="/reviewer/reviews"
              element={<Review key={activeReviewerConference} conference={activeReviewerConference} />}
            />

            {/* Author Module */}
            <Route
              path="/author/dashboard"
              element={
                <Dash
                  role="Author"
                  onNavigate={navigateScreen}
                  manuscripts={authorManuscripts}
                  manuscriptsError={authorManuscriptsError}
                  onUploadVersion={uploadAuthorManuscriptVersion}
                />
              }
            />
            <Route
              path="/author/conferences"
              element={
                <BrowseConferences
                  existingManuscripts={authorManuscripts}
                  onPaperSubmitted={addAuthorManuscript}
                  onNavigateToDashboard={() => navigate("/author/dashboard")}
                />
              }
            />
            <Route path="/author/submit" element={<Navigate replace to="/author/conferences" />} />

            {/* Sponsor Module */}
            <Route
              path="/sponsor/apply"
              element={
                <SponsorPortal
                  tab="apply"
                  onTabChange={(nextTab) =>
                    navigate(nextTab === "apply" ? "/sponsor/apply" : "/sponsor/my-sponsorships")
                  }
                  key={sponsorId}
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
                  key={sponsorId}
                />
              }
            />

            {/* Admin Module */}
            <Route
              path="/admin/users"
              element={
                <UserDirectory
                  users={users}
                  currentUserId={currentUser?.user_id}
                  onResetPassword={authApi.requestPasswordReset}
                  onDeleteUser={deleteUser}
                  onToggleAdmin={toggleAdmin}
                  onGrantRole={grantRole}
                />
              }
            />
            <Route path="/admin/research-areas" element={<AdminResearchAreas mode="areas" />} />
            <Route path="/admin/approvals" element={<AdminResearchAreas mode="requests" />} />
            <Route path="/admin/reports" element={<Reports />} />
            <Route path="/admin/chair-papers" element={<AdminChairPapers />} />
          </>
        )}

        {/* Fallback */}
        <Route path="*" element={<Navigate to={homePath} replace />} />
      </Route>
    </Routes>
  );
};
