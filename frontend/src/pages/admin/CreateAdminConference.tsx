import { useEffect, useState, type FormEvent } from "react";
import { adminApi } from "@/api/adminApi";
import type { ConferenceSummaryDTO, UserAccount } from "@/types/models";
import { Dialog } from "@/components/Dialog";
import { ConferenceFields, conferencePayload } from "@/components/ConferenceFields";
import { FormActions, AdminNotice } from "./AdminUI";
import type { ResearchArea } from "./AdminResearchAreas";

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
    setBusy(true);
    setError("");
    try {
      const conference = await adminApi.createConference(Number(data.get("chair")), conferencePayload(data));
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
        <ConferenceFields busy={busy} areas={areas}
          chairs={chairs.map(user => ({ id: user.user_id, name: name(user), email: user.email }))}
          reviewers={reviewers.map(user => ({ id: user.user_id, name: name(user), affiliation: user.affiliation }))} />
        {error && <AdminNotice error>{error}</AdminNotice>}
        <FormActions action="Create conference" busy={busy} onDismiss={onDismiss} />
      </form>}
  </Dialog>;
}
