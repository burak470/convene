import { useState, type FormEvent } from "react";
import { authApi } from "@/api";

export function ForgotPassword({ onBackToLogin }: { onBackToLogin: () => void }) {
  const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get("reset"));
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (token) {
        await authApi.resetPassword(token, value);
        window.history.replaceState(null, "", "/login");
      } else await authApi.requestPasswordReset(value.trim());
      setValue("");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 max-w-md text-[#f2e7d5]">
      <h1 className="text-3xl">Reset your password</h1>
      {done ? <p role="status">{token ? "Password updated. Sign in again."
        : "If the academic account exists, check your inbox for a link valid for 15 minutes."}</p> : <>
        <label>{token ? "New password" : "Academic account email"}
          <input required type={token ? "password" : "email"} value={value}
            minLength={token ? 8 : undefined} maxLength={token ? 128 : 254}
            autoComplete={token ? "new-password" : "email"}
            onChange={event => setValue(event.target.value)}
            className="block mt-2 w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] px-5 py-3" />
        </label>
        {error && <p role="alert" className="text-rose-300">{error}</p>}
        <button disabled={busy} className="rounded-xl bg-[#f2e7d5] text-black py-3">
          {token ? "Update password" : "Email reset link"}
        </button>
      </>}
      <button type="button" onClick={onBackToLogin}>Back to sign in</button>
    </form>
  );
}
