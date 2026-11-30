import type { Role, Screen } from "@/types/app";

export interface SidebarProps {
  activeRole: Role;
  activeScreenId: string;
  onSelectScreen: (screenId: string) => void;
  currentRoleScreens: Screen[];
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
}

export const Sidebar = ({
  activeRole,
  activeScreenId: id,
  onSelectScreen: setId,
  currentRoleScreens,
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
}: SidebarProps) => (
  <nav className="lg:w-64 shrink-0 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible">
    <div className="hidden lg:block px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#86868b]/70">
      {activeRole} Functionality
    </div>

    {/* ROLE: CHAIR SIDEBAR */}
    {activeRole === "Chair" ? (
      <div className="space-y-2 w-full">
        {/* Top Level 1: Dashboard Tab */}
        <button
          type="button"
          onClick={() => setId("dash")}
          className={`w-full flex gap-2.5 items-center text-left px-3.5 py-2.5 text-sm rounded-xl transition cursor-pointer border ${
            id === "dash"
              ? "bg-[#fcd386] text-[#1d1d1f] font-semibold border-[#fcd386] shadow-sm"
              : "border-white/10 bg-white/[0.02] text-[#f2e7d5] hover:bg-white/5"
          }`}
        >
          <span className="text-[10px] tabular-nums opacity-60 font-mono">00</span>
          <span>Dashboard</span>
        </button>

        {/* Top Level 2: My Conferences Accordion */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden">
          <button
            type="button"
            onClick={() => {
              const nextState = !chairMyConferencesExpanded;
              setChairMyConferencesExpanded(nextState);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm transition cursor-pointer ${
              id !== "dash" && id !== "create" && chairMyConferencesExpanded
                ? "bg-white/[0.06] text-[#f2e7d5]"
                : "hover:bg-white/[0.04] text-[#86868b] hover:text-[#f2e7d5]"
            }`}
          >
            <div className="flex items-center gap-2.5 font-medium">
              <span className="text-sm">📁</span>
              <span>My Conferences</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#86868b]">
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-[#86868b] font-mono">
                {chairConferences.length}
              </span>
              <span>{chairMyConferencesExpanded ? "▾" : "▸"}</span>
            </div>
          </button>

          {/* Sub-tabs below My Conferences: Chair's conferences listed by name */}
          {chairMyConferencesExpanded && (
            <div className="px-2 pb-2 pt-1 border-t border-white/5 space-y-1.5">
              {chairConferences.map((confName) => {
                const isConfActive = activeChairConference === confName;
                return (
                  <div
                    key={confName}
                    className="rounded-lg overflow-hidden border border-white/5 bg-white/[0.01]"
                  >
                    {/* Specific Conference Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChairConference(confName);
                        if (id === "dash" || id === "create") {
                          setId("conf-overview");
                        }
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs transition cursor-pointer ${
                        isConfActive && id !== "dash" && id !== "create"
                          ? "bg-white/[0.08] text-[#f2e7d5] font-semibold"
                          : "text-[#86868b] hover:bg-white/5 hover:text-[#f2e7d5]"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#fcd386]"></span>
                        <span>{confName}</span>
                      </div>
                      <span className="text-[10px] text-[#86868b]">
                        {isConfActive ? "▾" : "▸"}
                      </span>
                    </button>

                    {/* Corresponding additional sub-tabs appear when conference is clicked */}
                    {isConfActive && (
                      <div className="px-2 pb-2 pt-1 space-y-1 bg-black/20 border-t border-white/5">
                        {currentRoleScreens
                          .filter((x) => x.id !== "dash" && x.id !== "create")
                          .map((x) => {
                            const isScreenActive =
                              id === x.id && activeChairConference === confName;
                            return (
                              <button
                                key={x.id}
                                type="button"
                                onClick={() => {
                                  setActiveChairConference(confName);
                                  setId(x.id);
                                }}
                                className={`w-full flex items-center gap-2 text-left px-2.5 py-1.5 text-xs rounded-md transition cursor-pointer ${
                                  isScreenActive
                                    ? "bg-[#fcd386] text-[#1d1d1f] font-semibold shadow-sm"
                                    : "text-[#86868b] hover:bg-white/5 hover:text-[#f2e7d5]"
                                }`}
                              >
                                <span className="text-[10px] font-mono opacity-60">
                                  {x.no}
                                </span>
                                <span className="truncate">{x.label}</span>
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Level 3: Create Conference Tab */}
        {currentRoleScreens
          .filter((x) => x.id === "create")
          .map((x) => (
            <button
              key={x.id}
              onClick={() => setId(x.id)}
              className={`w-full flex gap-2.5 items-center text-left px-3.5 py-2.5 text-sm rounded-xl transition cursor-pointer border ${
                id === x.id
                  ? "bg-[#fcd386] text-[#1d1d1f] font-semibold border-[#fcd386]"
                  : "border-white/10 bg-white/[0.02] text-[#f2e7d5] hover:bg-white/5"
              }`}
            >
              <span className="text-base text-[#fcd386] leading-none">+</span>
              <span>{x.label}</span>
            </button>
          ))}
      </div>
    ) : activeRole === "Reviewer" ? (
      /* ROLE: REVIEWER SIDEBAR */
      <div className="space-y-2 w-full">
        {/* Tab 1: Dashboard */}
        <button
          type="button"
          onClick={() => setId("dash")}
          className={`w-full flex gap-2.5 items-center text-left px-3.5 py-2.5 text-sm rounded-xl transition cursor-pointer border ${
            id === "dash"
              ? "bg-[#fcd386] text-[#1d1d1f] font-semibold border-[#fcd386] shadow-sm"
              : "border-white/10 bg-white/[0.02] text-[#f2e7d5] hover:bg-white/5"
          }`}
        >
          <span className="text-[10px] tabular-nums opacity-60 font-mono">00</span>
          <span>Dashboard</span>
        </button>

        {/* Tab 2: My Conferences Accordion */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden">
          <button
            type="button"
            onClick={() =>
              setReviewerMyConferencesExpanded(!reviewerMyConferencesExpanded)
            }
            className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm transition cursor-pointer ${
              id !== "dash" && reviewerMyConferencesExpanded
                ? "bg-white/[0.06] text-[#f2e7d5]"
                : "hover:bg-white/[0.04] text-[#86868b] hover:text-[#f2e7d5]"
            }`}
          >
            <div className="flex items-center gap-2.5 font-medium">
              <span className="text-sm">📁</span>
              <span>My Conferences</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#86868b]">
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-[#86868b] font-mono">
                {reviewerConferences.length}
              </span>
              <span>{reviewerMyConferencesExpanded ? "▾" : "▸"}</span>
            </div>
          </button>

          {/* Sub-tabs below My Conferences: Reviewer's conferences listed by name */}
          {reviewerMyConferencesExpanded && (
            <div className="px-2 pb-2 pt-1 border-t border-white/5 space-y-1.5">
              {reviewerConferences.map((confName) => {
                const isConfActive = activeReviewerConference === confName;
                return (
                  <div
                    key={confName}
                    className="rounded-lg overflow-hidden border border-white/5 bg-white/[0.01]"
                  >
                    {/* Specific Conference Tab */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveReviewerConference(confName);
                        if (id === "dash") {
                          setId("bid");
                        }
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs transition cursor-pointer ${
                        isConfActive && id !== "dash"
                          ? "bg-white/[0.08] text-[#f2e7d5] font-semibold"
                          : "text-[#86868b] hover:bg-white/5 hover:text-[#f2e7d5]"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#fcd386]"></span>
                        <span>{confName}</span>
                      </div>
                      <span className="text-[10px] text-[#86868b]">
                        {isConfActive ? "▾" : "▸"}
                      </span>
                    </button>

                    {/* Sub-tabs for this specific conference: Paper Bidding and Submit Review */}
                    {isConfActive && (
                      <div className="px-2 pb-2 pt-1 space-y-1 bg-black/20 border-t border-white/5">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveReviewerConference(confName);
                            setId("bid");
                          }}
                          className={`w-full flex items-center gap-2 text-left px-2.5 py-1.5 text-xs rounded-md transition cursor-pointer ${
                            id === "bid" && activeReviewerConference === confName
                              ? "bg-[#fcd386] text-[#1d1d1f] font-semibold shadow-sm"
                              : "text-[#86868b] hover:bg-white/5 hover:text-[#f2e7d5]"
                          }`}
                        >
                          <span className="text-[10px] font-mono opacity-60">01</span>
                          <span>Paper Bidding</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveReviewerConference(confName);
                            setId("review");
                          }}
                          className={`w-full flex items-center gap-2 text-left px-2.5 py-1.5 text-xs rounded-md transition cursor-pointer ${
                            id === "review" && activeReviewerConference === confName
                              ? "bg-[#fcd386] text-[#1d1d1f] font-semibold shadow-sm"
                              : "text-[#86868b] hover:bg-white/5 hover:text-[#f2e7d5]"
                          }`}
                        >
                          <span className="text-[10px] font-mono opacity-60">02</span>
                          <span>Submit Review</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    ) : (
      /* ROLE: AUTHOR OR ADMIN SIDEBAR */
      currentRoleScreens.map((x) => (
        <button
          key={x.id}
          onClick={() => setId(x.id)}
          className={`flex gap-3 items-baseline whitespace-nowrap text-left px-4 py-2.5 text-sm rounded-xl transition cursor-pointer ${
            id === x.id
              ? "bg-[#fcd386] text-[#1d1d1f] font-medium"
              : "hover:bg-white/5 hover:text-[#f2e7d5]"
          }`}
        >
          <span className="text-[11px] tabular-nums opacity-60">{x.no}</span>
          {x.label}
        </button>
      ))
    )}
  </nav>
);
