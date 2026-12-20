import { adminApi } from "@/api/adminApi";
import type { ConferenceSummaryDTO } from "@/types/models";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Dialog } from "@/components/Dialog";
import { CreateAdminConference } from "./CreateAdminConference";
import { AdminButton, AdminCell, AdminDetails, AdminFilters, AdminNotice, AdminStatus, AdminTable } from "./AdminUI";

export interface ResearchArea {
  id: string;
  name: string;
  description: string;
  activeConferencesCount: number;
  totalSubmissionsCount: number;
}

export interface AdminResearchAreasProps {
  mode?: "areas" | "requests";
}

const errorText = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

export function AdminResearchAreas({ mode = "areas" }: AdminResearchAreasProps) {
  return mode === "areas" ? <ResearchAreas /> : <ConferenceApprovals />;
}

function ResearchAreas() {
  const [areas, setAreas] = useState<ResearchArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [deleteArea, setDeleteArea] = useState<ResearchArea | null>(null);
  useEffect(() => {
    let live = true;
    adminApi.areas().then(rows => { if (live) setAreas(rows); })
      .catch(() => { if (live) setError("Could not load research areas."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);

  async function refresh() {
    setShowAdd(false);
    setNotice("Research area added.");
    try {
      setAreas(await adminApi.areas());
      setError("");
    } catch {
      setError("Area saved, but the list could not be refreshed.");
    }
  }

  return <div className="admin-page">
    {error && <AdminNotice error onDismiss={() => setError("")}>{error}</AdminNotice>}
    {notice && <AdminNotice onDismiss={() => setNotice("")}>{notice}</AdminNotice>}
    <div className="admin-toolbar">
      <span className="admin-muted">{loading ? "" : areas.length + (areas.length === 1 ? " area" : " areas")}</span>
      <AdminButton variant="primary" onClick={() => setShowAdd(true)}><Plus size={16} /> Add area</AdminButton>
    </div>
    <AdminTable label="Research areas" columns={[
      { label: "Area", width: "46%" },
      { label: "Active conferences", width: "20%", align: "right" },
      { label: "Submissions", width: "17%", align: "right" },
      { label: "Actions", width: "17%", action: true },
    ]} rows={areas.map(area => ({
      key: area.id, cells: [
        <AdminCell title={area.name} detail={area.description} />,
        area.activeConferencesCount,
        area.totalSubmissionsCount,
        <AdminButton variant="danger" onClick={() => setDeleteArea(area)}>Delete area</AdminButton>,
      ],
    }))} empty={loading ? "Loading research areas…" : error ? "Research areas unavailable." : "No research areas yet."} />
    {showAdd && <AddArea onDismiss={() => setShowAdd(false)} onSaved={refresh} />}
    {deleteArea && <DeleteArea area={deleteArea} onDismiss={() => setDeleteArea(null)} onDeleted={() => {
      setAreas(rows => rows.filter(area => area.id !== deleteArea.id));
      setDeleteArea(null);
      setNotice("Research area deleted.");
    }} />}
  </div>;
}

function DeleteArea({ area, onDismiss, onDeleted }: { area: ResearchArea; onDismiss: () => void; onDeleted: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <Dialog title="Delete research area?" onDismiss={onDismiss} busy={busy}>
    <p>Delete <strong>{area.name}</strong>? This action cannot be undone. Areas used by conferences cannot be deleted.</p>
    {error && <AdminNotice error>{error}</AdminNotice>}
    <footer>
      <AdminButton disabled={busy} onClick={onDismiss}>Cancel</AdminButton>
      <AdminButton disabled={busy} variant="danger" onClick={async () => {
        setBusy(true);
        setError("");
        try {
          await adminApi.deleteArea(area.id);
          onDeleted();
        } catch (error) {
          setError(errorText(error, "Could not delete area."));
          setBusy(false);
        }
      }}>{busy ? "Deleting..." : "Delete area"}</AdminButton>
    </footer>
  </Dialog>;
}

function AddArea({ onDismiss, onSaved }: { onDismiss: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <Dialog title="Add research area" onDismiss={onDismiss} busy={busy}>
    <form onSubmit={async event => {
      event.preventDefault();
      if (!name.trim() || busy) return;
      setBusy(true);
      setError("");
      try {
        await adminApi.createArea(name.trim(), description.trim());
        await onSaved();
      } catch (error) {
        setError(errorText(error, "Could not add research area."));
        setBusy(false);
      }
    }}>
      <label className="admin-field">Name
        <input required value={name} maxLength={150} onChange={event => setName(event.target.value)} disabled={busy} />
      </label>
      <label className="admin-field">Description (optional)
        <textarea rows={3} maxLength={10000} value={description} onChange={event => setDescription(event.target.value)} disabled={busy} />
      </label>
      {error && <AdminNotice error>{error}</AdminNotice>}
      <footer>
        <AdminButton disabled={busy} onClick={onDismiss}>Cancel</AdminButton>
        <AdminButton type="submit" variant="primary" disabled={busy || !name.trim()}>{busy ? "Saving…" : "Add area"}</AdminButton>
      </footer>
    </form>
  </Dialog>;
}

const statusFilters = [
  { id: "all", label: "All" },
  { id: "Pending Approval", label: "Pending" },
  { id: "Approved", label: "Approved" },
  { id: "Rejected", label: "Rejected" },
] as const;

function ConferenceApprovals() {
  const [requests, setRequests] = useState<ConferenceSummaryDTO[]>([]);
  const [filter, setFilter] = useState<(typeof statusFilters)[number]["id"]>("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let live = true;
    adminApi.conferences().then(rows => { if (live) setRequests(rows); })
      .catch(() => { if (live) setError("Could not load conferences."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);
  const visible = requests.filter(request => filter === "all" || request.status === filter)
    .sort((a, b) => Number(b.status === "Pending Approval") - Number(a.status === "Pending Approval"));
  const selected = requests.find(request => request.conferenceId === selectedId);
  return <div className="admin-page">
    {error && <AdminNotice error onDismiss={() => setError("")}>{error}</AdminNotice>}
    {notice && <AdminNotice onDismiss={() => setNotice("")}>{notice}</AdminNotice>}
    <div className="admin-toolbar">
      <AdminFilters label="Conference status" options={statusFilters} value={filter} onChange={setFilter} />
      <div className="admin-actions">
        <span className="admin-muted">{loading ? "" : visible.length + (visible.length === 1 ? " conference" : " conferences")}</span>
        <AdminButton variant="primary" disabled={loading} onClick={() => setShowCreate(true)}><Plus size={16} /> Create conference</AdminButton>
      </div>
    </div>
    <AdminTable label="Conferences" columns={[
      { label: "Conference", width: "36%" },
      { label: "Dates", width: "26%" },
      { label: "Status", width: "20%" },
      { label: "Actions", width: "18%", action: true },
    ]} rows={visible.map(request => ({
      key: request.conferenceId, cells: [
        <AdminCell title={request.name} detail={request.chairName} />,
        <AdminCell title={dateRange(request.startDate, request.endDate)} detail={location(request)} />,
        <AdminStatus status={request.status} />,
        <AdminButton onClick={() => { setNotice(""); setSelectedId(request.conferenceId); }}>{request.status === "Pending Approval" ? "Review" : "View details"}</AdminButton>,
      ],
    }))} empty={loading ? "Loading conferences…" : error ? "Conferences unavailable." : "No conferences found."} />
    {showCreate && <CreateAdminConference onDismiss={() => setShowCreate(false)} onCreated={conference => {
      setRequests(rows => [...rows, conference]);
      setFilter("all");
      setShowCreate(false);
      setNotice("Conference created and published.");
    }} />}
    {selected && <ConferenceInspector key={selected.conferenceId} request={selected} onDismiss={() => setSelectedId(null)}
      onDeleted={() => {
        setRequests(rows => rows.filter(row => row.conferenceId !== selected.conferenceId));
        setSelectedId(null);
        setNotice("Conference deleted.");
      }}
      onDecided={status => {
        setRequests(rows => rows.map(row => row.conferenceId === selected.conferenceId ? { ...row, status } : row));
        setSelectedId(null);
        setNotice("Conference " + status.toLowerCase() + ".");
      }} />}
  </div>;
}

const dateRange = (start: string, end: string) => [start, end].filter(Boolean).join(" – ");
const location = (request: ConferenceSummaryDTO) => [request.locationCity, request.locationCountry].filter(Boolean).join(", ");

function ConferenceInspector({ request, onDismiss, onDecided, onDeleted }: {
  request: ConferenceSummaryDTO; onDismiss: () => void; onDecided: (status: "Approved" | "Rejected") => void; onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmReject, setConfirmReject] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  async function decide(status: "Approved" | "Rejected") {
    setBusy(true);
    setError("");
    try {
      await adminApi.decide(String(request.conferenceId), status);
      onDecided(status);
    } catch (error) {
      setError(errorText(error, "Could not save the decision."));
      setBusy(false);
    }
  }
  return <Dialog title={request.name} onDismiss={onDismiss} busy={busy}>
    <AdminDetails items={[
      { label: "Status", value: <AdminStatus status={request.status} /> },
      { label: "Chair", value: [request.chairName, request.affiliation].filter(Boolean).join(" · ") },
      { label: "Location", value: location(request) },
      { label: "Dates", value: dateRange(request.startDate, request.endDate) },
      { label: "Submission deadline", value: request.submissionDeadline },
      ...(request.reviewDeadline ? [{ label: "Review deadline", value: request.reviewDeadline }] : []),
      ...(request.registrationDeadline ? [{ label: "Registration deadline", value: request.registrationDeadline }] : []),
      { label: "Research area", value: request.researchArea },
      { label: "Tracks", value: request.tracks.map(track => track.name).join(", ") },
    ]} />
    {error && <AdminNotice error>{error}</AdminNotice>}
    {confirmDelete ? <section className="admin-confirm">
      <h3>Delete this conference?</h3>
      <p className="admin-muted">The conference, its tracks, reviewer assignments and generated report will be removed permanently. Conferences with linked submissions, sessions, attendees or sponsorship data cannot be deleted.</p>
      <div className="admin-actions">
        <AdminButton disabled={busy} onClick={() => { setConfirmDelete(false); setError(""); }}>Cancel</AdminButton>
        <AdminButton disabled={busy} variant="danger" onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await adminApi.deleteConference(request.conferenceId);
            onDeleted();
          } catch (error) {
            setError(errorText(error, "Could not delete conference."));
            setBusy(false);
          }
        }}>{busy ? "Deleting..." : "Delete conference"}</AdminButton>
      </div>
    </section> : request.status === "Pending Approval" && confirmReject ? <section className="admin-confirm">
      <h3>Reject this conference?</h3>
      <div className="admin-actions">
        <AdminButton disabled={busy} onClick={() => setConfirmReject(false)}>Cancel</AdminButton>
        <AdminButton disabled={busy} variant="danger" onClick={() => void decide("Rejected")}>{busy ? "Saving…" : "Reject conference"}</AdminButton>
      </div>
    </section> : <footer className="admin-dialog-actions" style={{ justifyContent: "space-between" }}>
      <AdminButton disabled={busy} variant="danger" onClick={() => { setConfirmDelete(true); setError(""); }}>Delete conference</AdminButton>
      {request.status === "Pending Approval" && <div className="admin-actions">
        <AdminButton disabled={busy} onClick={() => { setConfirmReject(true); setError(""); }}>Reject</AdminButton>
        <AdminButton disabled={busy} variant="primary" onClick={() => void decide("Approved")}>{busy ? "Saving..." : "Approve"}</AdminButton>
      </div>}
    </footer>}
  </Dialog>;
}

export default AdminResearchAreas;
