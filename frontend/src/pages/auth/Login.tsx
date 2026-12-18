import { useEffect, useState } from "react";
import { CreateAccount, type UserAccount } from "@/pages/auth/CreateAccount";
import { CreateSponsor, type SponsorAccount } from "@/pages/auth/CreateSponsor";
import { ForgotPassword } from "@/pages/auth/ForgotPassword";
import { USE_MOCK } from "@/api/client";
import { sponsorshipApi } from "@/api/sponsorshipApi";

export interface LoginProps {
  mode: "academic" | "sponsor" | "admin" | "register" | "sponsor-register" | "forgot-password";
  onModeChange: (mode: "academic" | "sponsor" | "admin" | "register" | "sponsor-register" | "forgot-password") => void;
  onLogin: (mode: "academic" | "sponsor" | "admin", companyName?: string) => void;
  onCreateAccount: (user: UserAccount) => void;
  onLoginWithAccount: (user: UserAccount) => void;
  onCreateSponsor?: (sponsor: SponsorAccount) => void;
}

export const Login = ({
  mode,
  onModeChange,
  onLogin,
  onCreateAccount,
  onLoginWithAccount,
  onCreateSponsor,
}: LoginProps) => {
  const [email, setEmail] = useState(
    mode === "sponsor" ? "partnerships@acmedata.com" : mode === "admin" ? "admin@Convene.org" : "",
  );
  const [sponsorCompany] = useState("Acme Data Systems");
  const [password, setPassword] = useState("••••••••••••");
  const [sponsorError, setSponsorError] = useState<string | null>(null);
  const [sponsorLoading, setSponsorLoading] = useState(false);

  useEffect(() => {
    if (mode === "sponsor") {
      setSponsorError(null);
      setEmail((prev) => prev || "partnerships@acmedata.com");
    }
  }, [mode]);

  const handleSponsorLogin = async () => {
    setSponsorError(null);
    if (USE_MOCK) {
      const derivedCompany =
        sponsorCompany ||
        (email
          ? email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
          : "Acme Data Systems");
      onLogin("sponsor", derivedCompany);
      return;
    }

    setSponsorLoading(true);
    try {
      const res = await sponsorshipApi.loginSponsor({
        email: email.trim(),
        password,
      });
      onLogin("sponsor", res.sponsor.name);
    } catch (err) {
      setSponsorError(err instanceof Error ? err.message : "Invalid sponsor credentials");
    } finally {
      setSponsorLoading(false);
    }
  };

  if (mode === "register") {
    return (
      <CreateAccount
        onBackToLogin={() => onModeChange("academic")}
        onCreateAccount={onCreateAccount}
        onLoginWithAccount={onLoginWithAccount}
      />
    );
  }

  if (mode === "sponsor-register") {
    return (
      <CreateSponsor
        onBackToLogin={() => onModeChange("sponsor")}
        onCreateSponsor={onCreateSponsor || (() => {})}
        onLoginAsSponsor={(companyName) => onLogin("sponsor", companyName)}
      />
    );
  }

  if (mode === "forgot-password") {
    return <ForgotPassword onBackToLogin={() => onModeChange("academic")} />;
  }

  return (
    <div className="relative flex-1 flex items-center min-h-[460px]">
      <div className="relative z-10 flex flex-col gap-5 max-w-[420px] w-full">
        {mode === "sponsor" ? (
          <>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#fcd386]/15 border border-[#fcd386]/30 text-[#fcd386] text-[11px] font-semibold uppercase tracking-wider mb-2">
                Corporate Sponsorship Portal
              </span>
              <h1 className="text-4xl sm:text-[42px] font-medium tracking-tight text-[#f2e7d5] mb-1">
                Sponsor Login
              </h1>
              <p className="text-xs leading-relaxed text-[#86868b]">
                Sign in to browse sponsorship packages created by chairs awaiting requests, track
                exhibition booth allocations, and submit sponsorship funding.
              </p>
            </div>

            <input
              type="email"
              placeholder="Corporate Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-5 py-3.5 outline-none focus:border-[#fcd386]"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-5 py-3.5 outline-none focus:border-[#fcd386]"
            />

            {sponsorError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                ⛔ {sponsorError}
              </div>
            )}

            <button
              type="button"
              disabled={sponsorLoading}
              onClick={() => void handleSponsorLogin()}
              className="rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold py-4 hover:opacity-90 cursor-pointer transition shadow-lg disabled:opacity-50"
            >
              {sponsorLoading ? "Signing in..." : "Login to Sponsor Portal"}
            </button>

            <div className="flex items-center justify-between text-xs text-[#86868b] pt-1">
              <button
                type="button"
                onClick={() => onModeChange("academic")}
                className="hover:text-[#f2e7d5] transition cursor-pointer"
              >
                ← Back to Academic Login
              </button>
              <button
                type="button"
                onClick={() => onModeChange("forgot-password")}
                className="text-[#fcd386] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <div className="pt-2 text-xs text-[#86868b] border-t border-white/5">
              New sponsor organization?{" "}
              <button
                type="button"
                onClick={() => onModeChange("sponsor-register")}
                className="text-[#fcd386] font-semibold hover:underline cursor-pointer transition"
              >
                Register as a Corporate Sponsor →
              </button>
            </div>
          </>
        ) : mode === "admin" ? (
          <>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/10 border border-white/20 text-[#f2e7d5] text-[11px] font-semibold uppercase tracking-wider mb-2">
                Convene Platform Administration
              </span>
              <h1 className="text-4xl sm:text-[42px] font-medium tracking-tight text-[#f2e7d5] mb-1">
                Admin Login
              </h1>
              <p className="text-xs leading-relaxed text-[#86868b]">
                Sign in with system administrator credentials to access platform-wide telemetry,
                statistical reports, and multi-conference oversight.
              </p>
            </div>

            <input
              type="email"
              placeholder="Admin Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-5 py-3.5 outline-none focus:border-[#f2e7d5]"
            />
            <input
              type="password"
              placeholder="Security Key / Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-5 py-3.5 outline-none focus:border-[#f2e7d5]"
            />

            <button
              type="button"
              onClick={() => onLogin("admin")}
              className="rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold py-4 hover:opacity-90 cursor-pointer transition shadow-lg"
            >
              Login as Administrator
            </button>

            <div className="flex items-center justify-between text-xs text-[#86868b] pt-1">
              <button
                type="button"
                onClick={() => onModeChange("academic")}
                className="hover:text-[#f2e7d5] transition cursor-pointer"
              >
                ← Back to Academic Login
              </button>
              <button
                type="button"
                onClick={() => onModeChange("forgot-password")}
                className="text-[#fcd386] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-4xl sm:text-[42px] font-medium tracking-tight text-[#f2e7d5] mb-1">
              Login to Convene
            </h1>
            <input
              placeholder="Enter e-mail"
              defaultValue="michael.stonebraker@mit.edu"
              className="rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-5 py-4 outline-none focus:border-[#f2e7d5]"
            />
            <input
              type="password"
              placeholder="Password"
              defaultValue="••••••••••••"
              className="rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-5 py-4 outline-none focus:border-[#f2e7d5]"
            />
            <p className="text-xs leading-relaxed text-[#6e6e73]">
              Your account is the e-mail you registered with. One account can be author, reviewer,
              or chair in different conferences.
            </p>
            <button
              type="button"
              onClick={() => onLogin("academic")}
              className="rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold py-4 hover:opacity-90 cursor-pointer transition"
            >
              Login
            </button>
            <div className="text-[13px] text-[#86868b] space-y-2">
              <div>
                <button
                  type="button"
                  onClick={() => onModeChange("forgot-password")}
                  className="text-[#fcd386] hover:underline cursor-pointer font-medium"
                >
                  Forgot your password?
                </button>
              </div>
              <div>
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={() => onModeChange("register")}
                  className="text-[#fcd386] font-semibold hover:underline cursor-pointer transition"
                >
                  Create one now →
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="hidden md:flex pointer-events-none absolute right-[-60px] top-1/2 -translate-y-1/2 w-[500px] h-[500px] items-center justify-center">
        {[500, 380, 260].map((d, i) => (
          <div
            key={d}
            className="absolute rounded-full border border-white/[0.03]"
            style={{
              width: d,
              height: d,
              background: `rgba(255,255,255,${0.01 * (i + 1)})`,
              boxShadow: "inset 0 0 40px rgba(0,0,0,.2)",
            }}
          />
        ))}
        <div
          className="relative w-[140px] h-[140px] rounded-full grid place-items-center text-white text-3xl font-semibold"
          style={{
            background:
              mode === "sponsor"
                ? "radial-gradient(circle at 30% 30%, #fcd386, #f59e0b, #b45309)"
                : "radial-gradient(circle at 30% 30%, #4a8deb, #fcd386, #e35d5b)",
            boxShadow: "0 0 60px rgba(252,211,134,.15)",
          }}
        >
          {mode === "sponsor" ? "SP" : "DB"}
        </div>
      </div>
    </div>
  );
};
