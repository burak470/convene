import { useEffect, useState, type FormEvent } from "react";
import { adminApi } from "@/api/adminApi";
import type { ConferenceSummaryDTO, UserAccount } from "@/types/models";
import { Dialog } from "@/components/Dialog";
import { AdminButton, AdminNotice } from "./AdminUI";
import type { ResearchArea } from "./AdminResearchAreas";

const dateFields = [
  ["startDate", "Start date", "date", true],
  ["endDate", "End date", "date", true],
  ["submissionDeadline", "Submission deadline (UTC)", "datetime-local", true],
  ["reviewDeadline", "Review deadline (UTC)", "datetime-local", true],
  ["registrationDeadline", "Registration deadline (optional, UTC)", "datetime-local", false],
] as const;

export function CreateAdminConference({ onDismiss, onCreated }: {
  onDismiss: () => void;
  onCreated: (conference: ConferenceSummaryDTO) => void;
}) {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [areas, setAreas] = useState<ResearchArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([adminApi.listUsers(), adminApi.areas()])
      .then(([users, areas]) => { if (live) { setUsers(users); setAreas(areas); } })
      .catch(() => { if (live) setLoadError("Could not load chairs and research areas. Close and try again."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);
  const chairs = users.filter(user => user.roles.includes("Chair"));
  const reviewers = users.filter(user => user.roles.includes("Reviewer"));
  const name = (user: UserAccount) => [user.name.first_name, user.name.last_name].join(" ");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || loading || loadError || !chairs.length) return;
    const data = new FormData(event.currentTarget);
    const read = (field: string) => String(data.get(field) ?? "").trim();
    const tracks = read("tracks").split(/\r?\n/).map(name => name.trim()).filter(Boolean);
    if (!tracks.length || tracks.some(track => track.length > 150)) {
      setError("Enter at least one track, with at most 150 characters per name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const conference = await adminApi.createConference(Number(read("chair")), {
        name: read("name"), locationCity: read("city"), locationCountry: read("country"),
        startDate: read("startDate"), endDate: read("endDate"),
        submissionDeadline: read("submissionDeadline"), reviewDeadline: read("reviewDeadline"),
        registrationDeadline: read("registrationDeadline") || undefined,
        areaId: Number(read("area")) || undefined,
        tracks: tracks.map(name => ({ name })),
        reviewerIds: data.getAll("reviewer").map(Number),
      });
      onCreated(conference);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not create conference.");
      setBusy(false);
    }
  }

  return <Dialog title="Create conference" size="wide" onDismiss={onDismiss} busy={busy}>
    {loading ? <p className="admin-muted">Loading...</p> : loadError ? <AdminNotice error>{loadError}</AdminNotice> : !chairs.length ?
      <AdminNotice error>Grant an academic user the Chair role in User management before creating a conference.</AdminNotice> :
      <form onSubmit={submit}>
        <fieldset className="admin-form-grid" disabled={busy}>
          <label className="admin-field admin-field-wide">Conference name
            <input required name="name" maxLength={200} />
          </label>
          <label className="admin-field">Chair
            <select name="chair" required defaultValue="">
              <option value="" disabled>Select chair</option>
              {chairs.map(user => <option value={user.user_id} key={user.user_id}>{name(user)} ({user.email})</option>)}
            </select>
          </label>
          <label className="admin-field">Research area
            <select name="area"><option value="">General</option>
              {areas.map(area => <option key={area.id} value={area.id}>{area.name}</option>)}
            </select>
          </label>
          <label className="admin-field">City<input name="city" required maxLength={100} /></label>
          <label className="admin-field">Country<input name="country" required maxLength={100} /></label>
          {dateFields.map(([name, label, type, required]) => <label className="admin-field" key={name}>
            {label}<input name={name} type={type} required={required} />
          </label>)}
          <label className="admin-field admin-field-wide">Tracks (one per line)
            <textarea name="tracks" required rows={3} placeholder="Databases" />
          </label>
          {reviewers.length > 0 && <details className="admin-field-wide">
            <summary>Reviewers (optional)</summary>
            <div className="admin-reviewer-list">{reviewers.map(user => <label key={user.user_id}>
              <input type="checkbox" name="reviewer" value={user.user_id} /> {name(user)} <span className="admin-muted">{user.affiliation}</span>
            </label>)}</div>
          </details>}
        </fieldset>
        {error && <AdminNotice error>{error}</AdminNotice>}
        <footer>
          <AdminButton disabled={busy} onClick={onDismiss}>Cancel</AdminButton>
          <AdminButton disabled={busy} variant="primary" type="submit">{busy ? "Creating..." : "Create conference"}</AdminButton>
        </footer>
      </form>}
  </Dialog>;
}
