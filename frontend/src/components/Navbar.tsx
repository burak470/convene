import type { LoginMode, Role } from "@/types/app";
import type { UserAccount } from "@/pages/auth/CreateAccount";

export interface NavbarProps {
  authed: boolean;
  isSponsor: boolean;
  sponsorCompany: string;
  activeRole: Role;
  currentUser: UserAccount | null;
  loginMode: LoginMode;
  onLogoClick: () => void;
  onLogout: () => void;
  onRoleChange: (role: Role) => void;
  onLoginModeChange: (mode: LoginMode) => void;
  onOpenSupport: () => void;
}

export const Navbar = ({
  authed,
  isSponsor,
  sponsorCompany,
  activeRole,
  currentUser,
  loginMode,
  onLogoClick,
  onLogout,
  onRoleChange,
  onLoginModeChange,
  onOpenSupport,
}: NavbarProps) => (
  <nav className="relative z-10 flex flex-wrap items-center justify-between gap-4 text-[13px] mb-8">
    <button
      type="button"
      onClick={onLogoClick}
      className={`flex items-center gap-2 text-base font-medium text-[#86868b] transition ${
        authed ? "cursor-pointer hover:text-[#f2e7d5]" : ""
      }`}
      title="Convene Home"
    >
      <span className="w-2.5 h-2.5 rounded-full bg-[#fcd386]" />
      Convene
    </button>
    {authed ? (
      isSponsor ? (
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#f2e7d5]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold">{sponsorCompany}</span>
            <span className="text-[#86868b]">· Corporate Sponsor</span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="hover:text-[#f2e7d5] cursor-pointer text-xs transition px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5"
          >
            Logout
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          {/* TOP ROLE TABS: CHAIR, REVIEWER, AUTHOR (Only for Academic Users; Hidden for Administrator) */}
          {activeRole !== "Admin" ? (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
              {(["Chair", "Reviewer", "Author"] as Role[]).map((role) => (
                <button
                  key={role}
                  onClick={() => onRoleChange(role)}
                  className={`px-3.5 py-1.5 text-xs rounded-lg font-medium transition cursor-pointer ${
                    activeRole === role
                      ? "bg-[#fcd386] text-[#1d1d1f] font-semibold shadow-sm"
                      : "text-[#86868b] hover:text-[#f2e7d5] hover:bg-white/5"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#fcd386]">
              <span className="w-2 h-2 rounded-full bg-[#fcd386] animate-pulse" />
              <span className="font-semibold uppercase tracking-wider text-[11px]">
                System Administrator
              </span>
            </div>
          )}

          {/* Logged in User Profile Pill */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#f2e7d5]">
            <span className="w-2 h-2 rounded-full bg-[#fcd386]" />
            <span className="font-semibold">
              {currentUser
                ? `${currentUser.title} ${currentUser.name.first_name} ${currentUser.name.last_name}`
                : activeRole === "Admin"
                ? "Admin (admin@convene.org)"
                : "Prof. Michael Stonebraker"}
            </span>
            <span className="text-[#86868b]">
              {currentUser
                ? `· ${currentUser.affiliation}`
                : activeRole === "Admin"
                ? "· System Administration"
                : "· MIT CSAIL"}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="hover:text-[#f2e7d5] cursor-pointer text-xs transition px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5"
          >
            Logout
          </button>
        </div>
      )
    ) : (
      /* UPPER-RIGHT OPTIONS ON LOGIN SCREEN: ADMIN, SPONSORS, SUPPORT */
      <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm">
        <button
          type="button"
          onClick={() => onLoginModeChange("admin")}
          className={`transition cursor-pointer ${
            loginMode === "admin"
              ? "text-[#fcd386] font-medium"
              : "text-[#86868b] hover:text-[#f2e7d5]"
          }`}
        >
          Admin
        </button>
        <button
          type="button"
          onClick={() => onLoginModeChange("sponsor")}
          className={`transition cursor-pointer ${
            loginMode === "sponsor"
              ? "text-[#fcd386] font-medium"
              : "text-[#86868b] hover:text-[#f2e7d5]"
          }`}
        >
          Sponsors
        </button>
        <button
          type="button"
          onClick={onOpenSupport}
          className="text-[#86868b] hover:text-[#f2e7d5] transition cursor-pointer"
        >
          Support
        </button>
      </div>
    )}
  </nav>
);
