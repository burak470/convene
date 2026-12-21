import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/Dialog";
import { useAuth } from "@/context/AuthContext";
import { AdminNotice, FormActions } from "./AdminUI";

export function CreateUser({ onDismiss, onCreated }: { onDismiss: () => void; onCreated: () => void }) {
  const { createUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const field = (key: string) => String(data.get(key) ?? "").trim();
    if (data.get("password") !== data.get("confirm")) {
      const confirm = event.currentTarget.querySelector<HTMLInputElement>('[name="confirm"]');
      confirm?.setCustomValidity("Passwords do not match.");
      confirm?.reportValidity();
      return;
    }
    setBusy(true);
    setError("");
    try {
      await createUser({
        name: { first_name: field("first"), last_name: field("last") },
        title: field("title"), affiliation: field("affiliation"), email: field("email").toLowerCase(),
        password: String(data.get("password")), phone_numbers: [field("phone")],
        address: { country: field("country"), city: field("city"), zip_code: field("zip") },
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create user.");
      setBusy(false);
    }
  }

  return <Dialog title="Create user" size="wide" busy={busy} onDismiss={onDismiss}>
    <form onSubmit={submit} autoComplete="off" onInput={event =>
      event.currentTarget.querySelector<HTMLInputElement>('[name="confirm"]')?.setCustomValidity("")}>
      <fieldset className="admin-form-grid" disabled={busy}>
        <label className="admin-field">First name<input required name="first" maxLength={80} /></label>
        <label className="admin-field">Last name<input required name="last" maxLength={80} /></label>
        <label className="admin-field">Email<input required type="email" name="email" maxLength={254} /></label>
        <label className="admin-field">Phone<input required type="tel" name="phone" maxLength={30} /></label>
        <label className="admin-field">Affiliation<input required name="affiliation" maxLength={200} /></label>
        <label className="admin-field">Title (optional)<input name="title" maxLength={100} /></label>
        <label className="admin-field">Country<input required name="country" maxLength={100} /></label>
        <label className="admin-field">City<input required name="city" maxLength={100} /></label>
        <label className="admin-field admin-field-wide">ZIP code (optional)<input name="zip" maxLength={20} /></label>
        <label className="admin-field">Password<input required name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} placeholder="At least 8 characters" /></label>
        <label className="admin-field">Confirm password<input required name="confirm" type="password" autoComplete="new-password" maxLength={128} /></label>
      </fieldset>
      {error && <AdminNotice error>{error}</AdminNotice>}
      <FormActions action="Create user" busy={busy} onDismiss={onDismiss} />
    </form>
  </Dialog>;
}
