import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import type { CreateConferenceRequest } from "@/types/models";
import type { DirectoryItem } from "@/api/conferenceApi";
import "./ConferenceFields.css";

const dateFields = [
  ["startDate", "Start date", "date", true],
  ["endDate", "End date", "date", true],
  ["submissionDeadline", "Submission deadline (UTC)", "datetime-local", true],
  ["reviewDeadline", "Review deadline (UTC)", "datetime-local", true],
  ["registrationDeadline", "Registration deadline (optional, UTC)", "datetime-local", false],
] as const;

export function conferencePayload(data: FormData): CreateConferenceRequest {
  const read = (key: string) => String(data.get(key) ?? "").trim();
  const names = data.getAll("track").map(value => String(value).trim());
  const descriptions = data.getAll("trackDescription");
  if (names.some(name => !name)) throw new Error("Enter a name for each track.");
  if (new Set(names.map(name => name.toLowerCase())).size !== names.length) {
    throw new Error("Track names must be unique.");
  }
  return {
    name: read("name"), locationCity: read("city"), locationCountry: read("country"),
    startDate: read("startDate"), endDate: read("endDate"),
    submissionDeadline: read("submissionDeadline"), reviewDeadline: read("reviewDeadline"),
    registrationDeadline: read("registrationDeadline") || undefined,
    areaId: Number(read("area")) || undefined,
    tracks: names.map((name, index) => ({ name, description: String(descriptions[index] ?? "").trim() || undefined })),
    reviewerIds: data.getAll("reviewer").map(Number),
  };
}

function TrackFields() {
  const nextId = useRef(1);
  const [ids, setIds] = useState([0]);
  return <fieldset className="admin-field admin-field-wide conference-tracks">
    <legend>Tracks</legend>
    {ids.map((id, index) => <div key={id} className="conference-track">
      <input name="track" required maxLength={150} placeholder="Track name" aria-label={"Track " + (index + 1) + " name"}
        autoFocus={id > 0} />
      <input name="trackDescription" maxLength={10000} placeholder="Description (optional)"
        aria-label={"Track " + (index + 1) + " description"} />
      {ids.length > 1 && <button type="button" aria-label={"Remove track " + (index + 1)}
        onClick={() => setIds(current => current.filter(value => value !== id))}><X size={16} /></button>}
    </div>)}
    <button type="button" className="conference-add-track" onClick={() => {
      const id = nextId.current++;
      setIds(current => [...current, id]);
    }}><Plus size={16} aria-hidden="true" /> Add track</button>
  </fieldset>;
}

export function ConferenceFields({ busy, chairs, areas, reviewers }: {
  busy: boolean; chairs?: (DirectoryItem & { email: string })[];
  areas: { id: number | string; name: string }[]; reviewers: DirectoryItem[];
}) {
  return (
  <fieldset className="admin-form-grid" disabled={busy}>
    <label className="admin-field admin-field-wide">Conference name
      <input required name="name" maxLength={200} />
    </label>
    {chairs && <label className="admin-field">Chair
      <select name="chair" required defaultValue="">
        <option value="" disabled>Select chair</option>
        {chairs.map(user => <option value={user.id} key={user.id}>{user.name} ({user.email})</option>)}
      </select>
    </label>}
    <label className={chairs ? "admin-field" : "admin-field admin-field-wide"}>Research area
      <select name="area"><option value="">General</option>
        {areas.map(area => <option key={area.id} value={area.id}>{area.name}</option>)}
      </select>
    </label>
    <label className="admin-field">City<input name="city" required maxLength={100} /></label>
    <label className="admin-field">Country<input name="country" required maxLength={100} /></label>
    {dateFields.map(([name, label, type, required]) => <label className={required ? "admin-field" : "admin-field admin-field-wide"} key={name}>
      {label}<input name={name} type={type} required={required} />
    </label>)}
    <TrackFields />
    {reviewers.length > 0 && <details className="admin-field-wide">
      <summary>Reviewers (optional)</summary>
      <div className="admin-reviewer-list">{reviewers.map(user => <label key={user.id}>
        <input type="checkbox" name="reviewer" value={user.id} /> {user.name} <span className="admin-muted">{user.affiliation}</span>
      </label>)}</div>
    </details>}
  </fieldset>
  );
}
