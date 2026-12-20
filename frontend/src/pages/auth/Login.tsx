import { useState } from "react";
import { CreateAccount } from "@/pages/auth/CreateAccount";
import { CreateSponsor } from "@/pages/auth/CreateSponsor";
import type { AuthLoginRequest, SponsorRegistration, SponsorAccount, Registration, UserAccount, LoginMode } from "@/types/models";
import { ForgotPassword } from "@/pages/auth/ForgotPassword";

interface LoginProps {
  mode: LoginMode;
  onModeChange: (mode: LoginMode) => void;
  onLogin: (input: AuthLoginRequest) => Promise<void>;
  onCreateAccount: (user: Registration) => Promise<UserAccount>;
  onCreateSponsor: (sponsor: SponsorRegistration) => Promise<SponsorAccount>;
}

type AccountType = AuthLoginRequest["accountType"];
const loginTypes = ["academic", "sponsor", "admin"] as const;
const registrationTypes = ["academic", "sponsor"] as const;

function AccountSwitch({ value, registering, disabled, onChange }: {
  value: AccountType;
  registering: boolean;
  disabled: boolean;
  onChange: (type: AccountType) => void;
}) {
  const types: readonly AccountType[] = registering ? registrationTypes : loginTypes;
  return (
    <fieldset disabled={disabled} className="relative flex rounded-xl border border-white/10 bg-black/20 p-1">
      <legend className="sr-only">Account type</legend>
      <div aria-hidden="true" className="absolute inset-1 pointer-events-none">
        <div className="h-full rounded-lg bg-primary shadow-sm motion-safe:transition-transform motion-safe:duration-300"
          style={{ width: 100 / types.length + "%", transform: "translateX(" + types.indexOf(value) * 100 + "%)" }} />
      </div>
      {types.map(type => (
        <label key={type} className="relative flex-1 cursor-pointer">
          <input type="radio" className="peer sr-only" name="accountType" value={type}
            checked={value === type} onChange={() => onChange(type)} />
          <span className="block rounded-lg py-2.5 text-center text-sm font-medium capitalize text-copy transition-colors hover:text-white peer-checked:text-canvas peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
            {type}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function Orbit() {
  return (
    <div aria-hidden="true" className="pointer-events-none hidden lg:grid place-items-center">
      <div className="relative grid aspect-square w-full max-w-[540px] place-items-center">
        {[100, 76, 52].map(size => (
          <div key={size} className="absolute aspect-square rounded-full border border-white/[0.045] bg-white/[0.015] shadow-[inset_0_0_40px_rgba(0,0,0,.15)]"
            style={{ width: size + "%" }} />
        ))}
        <div className="relative grid aspect-square w-[28%] place-items-center rounded-full text-3xl font-semibold text-white shadow-[0_0_60px_rgba(45,212,191,.15)]"
          style={{ background: "radial-gradient(circle at 30% 30%, #123c69, #0e7490, #4f46e5)" }}>
          <svg viewBox="0 0 32 32" className="w-[56%] h-[56%]" fill="none" aria-hidden="true">
            <path stroke="#7dd3fc" strokeWidth="5" d="M23 9a10 10 0 1 0 0 14" />
            <path stroke="#2dd4bf" strokeWidth="5" d="M9 23a10 10 0 0 0 14 0" />
          </svg>
        </div>
      </div>
    </div>
  );
}

export function Login({ mode, onModeChange, onLogin, onCreateAccount, onCreateSponsor }: LoginProps) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [previous, setPrevious] = useState<AccountType>("academic");
  const registering = mode === "register" || mode === "sponsor-register";
  const type = mode === "sponsor-register" ? "sponsor" : mode === "register" || mode === "forgot-password" ? "academic" : mode;

  function change(next: LoginMode) {
    setError("");
    onModeChange(next);
  }

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await onLogin({ accountType: type, email: String(data.get("email")).trim(), password: String(data.get("password")) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  if (registering) {
    return (
      <main className="mx-auto my-auto w-full max-w-[620px] pb-6">
        <h1 className="auth-heading">Create account</h1>
        <AccountSwitch value={type} registering disabled={busy}
          onChange={next => change(next === "sponsor" ? "sponsor-register" : "register")} />
        <div hidden={type !== "academic"}>
          <CreateAccount onCreateAccount={onCreateAccount} onBackToLogin={() => change("academic")} onBusy={setBusy} />
        </div>
        <div hidden={type !== "sponsor"}>
          <CreateSponsor onCreateSponsor={onCreateSponsor} onBackToLogin={() => change("sponsor")} onBusy={setBusy} />
        </div>
      </main>
    );
  }

  return (
    <main className="my-auto grid items-center gap-12 pb-8 lg:grid-cols-2">
      <div className="mx-auto w-full max-w-[440px] lg:mx-0 lg:ml-[5%]">
        {mode === "forgot-password" ? (
          <ForgotPassword onBackToLogin={() => {
            window.history.replaceState(null, "", "/login");
            change(previous);
          }} />
        ) : (
          <>
            <h1 className="auth-heading">Login to Convene</h1>
            <AccountSwitch value={type} registering={false} disabled={busy} onChange={change} />
            <form className="mt-6 grid gap-4" onSubmit={signIn}>
              <input className="auth-input" required type="email" name="email" autoComplete="username"
                aria-label="Email" placeholder={type === "sponsor" ? "Corporate email" : "Email"} />
              <input className="auth-input" required type="password" name="password"
                autoComplete="current-password" aria-label="Password" placeholder="Password" />
              {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
              <button disabled={busy} className="auth-primary">{busy ? "Signing in…" : "Login"}</button>
            </form>
            <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm">
              <button className="auth-link" disabled={busy} onClick={() => {
                setPrevious(type);
                change("forgot-password");
              }}>Forgot password?</button>
              <button className="auth-link" disabled={busy}
                onClick={() => change(type === "sponsor" ? "sponsor-register" : "register")}>Create account →</button>
            </div>
          </>
        )}
      </div>
      <Orbit />
    </main>
  );
}
