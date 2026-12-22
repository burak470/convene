import { adminApi } from "@/api/adminApi";
import type { ConferenceSummaryDTO } from "@/types/models";
import { useEffect, useState } from "react";
import { Dialog } from "@/components/Dialog";
import { CreateAdminConference } from "./CreateAdminConference";
import { AdminButton, AdminCell, AdminDetails, AdminFilters, AdminNotice, AdminStatus, AdminTable, DirectoryToolbar, ConfirmAction, FormActions } from "./AdminUI";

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

const areaFilters = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Inactive" },
] as const;

function ResearchAreas() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof areaFilters)[number]["id"]>("all");
  const [areas, setAreas] = useState<ResearchArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editArea, setEditArea] = useState<ResearchArea | null>(null);
  const [deleteArea, setDeleteArea] = useState<ResearchArea | null>(null);
  useEffect(() => {
    let live = true;
    adminApi.areas().then(rows => { if (live) setAreas(rows); })
      .catch(() => { if (live) setError("Could not load research areas."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);

  async function refresh(message = "Research area added.") {
    setShowAdd(false);
    setEditArea(null);
    setSearch("");
    setFilter("all");
    setNotice(message);
    try {
      setAreas(await adminApi.areas());
      setError("");
    } catch {
      setError("Area saved, but the list could not be refreshed.");
    }
  }

  const query = search.trim().toLowerCase();
  const visible = areas.filter(area =>
    (filter === "all" || (filter === "active") === (area.activeConferencesCount > 0)) &&
    [area.name, area.description].some(value => value?.toLowerCase().includes(query)),
  );
  return <div className="admin-page">
    {error && <AdminNotice error onDismiss={() => setError("")}>{error}</AdminNotice>}
    {notice && <AdminNotice onDismiss={() => setNotice("")}>{notice}</AdminNotice>}
    <DirectoryToolbar label="Search research areas" search={search} onSearch={setSearch}
      action="Add area" disabled={loading} onCreate={() => setShowAdd(true)}>
      <AdminFilters label="Conference activity" options={areaFilters} value={filter} onChange={setFilter} />
    </DirectoryToolbar>
    <AdminTable label="Research areas" columns={[
      { label: "Area", width: "44%" },
      { label: "Active conferences", width: "18%", align: "right" },
      { label: "Submissions", width: "14%", align: "right" },
      { label: "Actions", width: "24%", action: true },
    ]} rows={visible.map(area => ({
      key: area.id, cells: [
        <AdminCell title={area.name} detail={area.description} />,
        area.activeConferencesCount,
        area.totalSubmissionsCount,
        <div className="flex items-center justify-end gap-1.5">
          <AdminButton className="!min-h-0 !min-w-0 !py-1 !px-2.5 !text-xs whitespace-nowrap" onClick={() => setEditArea(area)}>Edit</AdminButton>
          <AdminButton className="!min-h-0 !min-w-0 !py-1 !px-2.5 !text-xs whitespace-nowrap" variant="danger" onClick={() => setDeleteArea(area)}>Delete</AdminButton>
        </div>,
      ],
    }))} empty={loading ? "Loading research areas…" : error ? "Research areas unavailable." : query || filter !== "all" ? "No matching areas." : "No research areas yet."} />
    {showAdd && <AreaDialog onDismiss={() => setShowAdd(false)} onSaved={() => refresh("Research area added.")} />}
    {editArea && <AreaDialog area={editArea} onDismiss={() => setEditArea(null)} onSaved={() => refresh("Research area updated.")} />}
    {deleteArea && <ConfirmAction title="Delete research area?" action="Delete area"
      onCancel={() => setDeleteArea(null)} onConfirm={async () => {
        await adminApi.deleteArea(deleteArea.id);
        setAreas(rows => rows.filter(area => area.id !== deleteArea.id));
        setDeleteArea(null);
        setNotice("Research area deleted.");
      }}>
      Delete <strong>{deleteArea.name}</strong>? This cannot be undone. Areas used by conferences cannot be deleted.
    </ConfirmAction>}
  </div>;
}

function AreaDialog({ area, onDismiss, onSaved }: { area?: ResearchArea; onDismiss: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(area?.name ?? "");
  const [description, setDescription] = useState(area?.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isEdit = Boolean(area);
  return <Dialog title={isEdit ? "Edit research area" : "Add research area"} onDismiss={onDismiss} busy={busy}>
    <form onSubmit={async event => {
      event.preventDefault();
      if (!name.trim() || busy) return;
      setBusy(true);
      setError("");
      try {
        if (area) {
          await adminApi.updateArea(area.id, name.trim(), description.trim());
        } else {
          await adminApi.createArea(name.trim(), description.trim());
        }
        await onSaved();
      } catch (error) {
        setError(errorText(error, isEdit ? "Could not update research area." : "Could not add research area."));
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
      <FormActions action={isEdit ? "Save changes" : "Add area"} busy={busy} disabled={!name.trim()} onDismiss={onDismiss} />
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
  const [search, setSearch] = useState("");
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
  const query = search.trim().toLowerCase();
  const visible = requests.filter(request => (filter === "all" || request.status === filter) &&
    [request.name, request.chairName, location(request), request.researchArea, ...request.tracks.map(t => t.name)]
      .some(value => value?.toLowerCase().includes(query)))
    .sort((a, b) => Number(b.status === "Pending Approval") - Number(a.status === "Pending Approval"));
  const selected = requests.find(request => request.conferenceId === selectedId);
  return <div className="admin-page">
    {error && <AdminNotice error onDismiss={() => setError("")}>{error}</AdminNotice>}
    {notice && <AdminNotice onDismiss={() => setNotice("")}>{notice}</AdminNotice>}
    <DirectoryToolbar label="Search conferences" search={search} onSearch={setSearch}
      action="Create conference" disabled={loading} onCreate={() => setShowCreate(true)}>
      <AdminFilters label="Conference status" options={statusFilters} value={filter} onChange={setFilter} />
    </DirectoryToolbar>
    <AdminTable label="Conferences" columns={[
      { label: "Conference", width: "38%" },
      { label: "Dates", width: "25%" },
      { label: "Status", width: "19%" },
      { label: "Actions", width: "18%", action: true },
    ]} rows={visible.map(request => ({
      key: request.conferenceId, cells: [
        <AdminCell title={request.name} detail={request.chairName} />,
        <AdminCell title={dateRange(request.startDate, request.endDate)} detail={location(request)} />,
        <AdminStatus status={request.status} />,
        <AdminButton onClick={() => { setNotice(""); setSelectedId(request.conferenceId); }}>{request.status === "Pending Approval" ? "Review" : "View details"}</AdminButton>,
      ],
    }))} empty={loading ? "Loading conferences…" : error ? "Conferences unavailable." : query || filter !== "all" ? "No matching conferences." : "No conferences found."} />
    {showCreate && <CreateAdminConference onDismiss={() => setShowCreate(false)} onCreated={conference => {
      setRequests(rows => [...rows, conference]);
      setFilter("all");
      setSearch("");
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

export function ConferenceInspector({ request, onDismiss, onDecided, onDeleted }: {
  request: ConferenceSummaryDTO; onDismiss: () => void; onDecided: (status: "Approved" | "Rejected") => void; onDeleted?: () => void;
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
  if (confirmDelete && onDeleted) return <ConfirmAction title="Delete conference?" action="Delete conference"
    onCancel={() => setConfirmDelete(false)} onConfirm={async () => {
      await adminApi.deleteConference(request.conferenceId);
      onDeleted();
    }}>
    Delete <strong>{request.name}</strong>, its tracks, reviewer assignments and generated report? This cannot be undone.
  </ConfirmAction>;
  if (confirmReject) return <ConfirmAction title="Reject conference?" action="Reject conference"
    onCancel={() => setConfirmReject(false)} onConfirm={async () => {
      await adminApi.decide(String(request.conferenceId), "Rejected");
      onDecided("Rejected");
    }}>
    Reject the request for <strong>{request.name}</strong>? It will no longer be pending.
  </ConfirmAction>;
  return <Dialog title={request.name} onDismiss={onDismiss} busy={busy}>
    <AdminDetails items={[
      { label: "Status", value: <AdminStatus status={request.status} /> },
      { label: "Chair", value: [request.chairName, request.affiliation].filter(Boolean).join(" · ") },
      { label: "Location", value: location(request) },
      { label: "Dates", value: dateRange(request.startDate, request.endDate) },
      { label: "Submission deadline", value: request.submissionDeadline },
      ...(request.reviewDeadline ? [{ label: "Review deadline", value: request.reviewDeadline }] : []),
      ...(request.cameraReadyDeadline ? [{ label: "Camera-ready deadline", value: request.cameraReadyDeadline }] : []),
      { label: "Submissions per author", value: request.maxSubmissionsPerAuthor },
      { label: "Papers per reviewer", value: request.maxPapersPerReviewer },
      { label: "Review criteria", value: request.reviewCriteria.map(item => item.name).join(", ") || "Not set" },
      ...(request.registrationDeadline ? [{ label: "Registration deadline", value: request.registrationDeadline }] : []),
      { label: "Research area", value: request.researchArea || "General" },
      { label: "Tracks", value: request.tracks.map(track => track.name).join(", ") },
    ]} />
    {error && <AdminNotice error>{error}</AdminNotice>}
    <footer className="admin-dialog-actions">
      {onDeleted && <AdminButton disabled={busy} variant="danger" onClick={() => { setConfirmDelete(true); setError(""); }}>Delete conference</AdminButton>}
      {request.status === "Pending Approval" && <div className="admin-actions">
        <AdminButton disabled={busy} onClick={() => { setConfirmReject(true); setError(""); }}>Reject</AdminButton>
        <AdminButton disabled={busy} variant="primary" onClick={() => void decide("Approved")}>{busy ? "Saving..." : "Approve"}</AdminButton>
      </div>}
    </footer>
  </Dialog>;
}

export default AdminResearchAreas;
