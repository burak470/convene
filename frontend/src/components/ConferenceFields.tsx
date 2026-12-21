import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import type { CreateConferenceRequest } from "@/types/models";
import type { DirectoryItem } from "@/api/conferenceApi";
import { ReviewCriteriaEditor } from "@/components/ReviewCriteriaEditor";
import "./ConferenceFields.css";

const dateFields = [
  ["startDate", "Start date", "date", true],
  ["endDate", "End date", "date", true],
  ["submissionDeadline", "Submission deadline (UTC)", "datetime-local", true],
  ["reviewDeadline", "Review deadline (UTC)", "datetime-local", true],
  ["cameraReadyDeadline", "Camera-ready deadline (UTC)", "datetime-local", true],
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
  const criterionNames = data.getAll("criterion").map(value => String(value).trim());
  const criterionMins = data.getAll("criterionMin").map(value => Number(value));
  const criterionMaxs = data.getAll("criterionMax").map(value => Number(value));
  if (!criterionNames.length || criterionNames.some(name => !name)) {
    throw new Error("Enter a name for each criterion.");
  }
  if (new Set(criterionNames.map(name => name.toLowerCase())).size !== criterionNames.length) {
    throw new Error("Review criteria must be unique.");
  }
  const reviewCriteria = criterionNames.map((name, index) => {
    const minScore = criterionMins[index];
    const maxScore = criterionMaxs[index];
    if (!Number.isInteger(minScore) || !Number.isInteger(maxScore) || minScore < 0 || maxScore > 100 || maxScore <= minScore) {
      throw new Error(`Criterion "${name}" must have an integer score range with min >= 0 and min < max <= 100.`);
    }
    return { name, minScore, maxScore };
  });
  if (read("submissionDeadline") >= read("reviewDeadline") || read("reviewDeadline") >= read("cameraReadyDeadline")
      || read("cameraReadyDeadline") >= read("startDate") + "T00:00") {
    throw new Error("Set deadlines in order before the start date: submission, review, then camera-ready.");
  }
  return {
    reviewCriteria, cameraReadyDeadline: read("cameraReadyDeadline"),
    maxSubmissionsPerAuthor: Number(read("maxSubmissionsPerAuthor")),
    maxPapersPerReviewer: Number(read("maxPapersPerReviewer")),
    name: read("name"), locationCity: read("city"), locationCountry: read("country"),
    startDate: read("startDate"), endDate: read("endDate"),
    submissionDeadline: read("submissionDeadline"), reviewDeadline: read("reviewDeadline"),
    registrationDeadline: read("registrationDeadline") || undefined,
    areaId: Number(read("area")) || undefined,
    tracks: names.map((name, index) => ({ name, description: String(descriptions[index] ?? "").trim() || undefined })),
    reviewerIds: data.getAll("reviewer").map(Number),
  };
}

function NamedFields({ criteria = false }: { criteria?: boolean }) {
  const field = criteria ? "criterion" : "track";
  const nextId = useRef(1);
  const [ids, setIds] = useState([0]);
  return <fieldset className="admin-field admin-field-wide conference-tracks">
    <legend>{criteria ? "Review criteria" : "Tracks"}</legend>
    {ids.map((id, index) => <div key={id} className="conference-track">
      <input name={field} required maxLength={150} placeholder={criteria ? "Criterion name" : "Track name"} aria-label={field + " " + (index + 1) + " name"}
        autoFocus={id > 0} />
      {!criteria && <input name="trackDescription" maxLength={10000} placeholder="Description (optional)"
        aria-label={"Track " + (index + 1) + " description"} />}
      {ids.length > 1 && <button type="button" aria-label={"Remove " + field + " " + (index + 1)}
        onClick={() => setIds(current => current.filter(value => value !== id))}><X size={16} /></button>}
    </div>)}
    <button type="button" className="conference-add-track" onClick={() => {
      const id = nextId.current++;
      setIds(current => [...current, id]);
    }}><Plus size={16} aria-hidden="true" /> Add {field}</button>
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
    {dateFields.map(([name, label, type, required]) => <label className="admin-field" key={name}>
      {label}<input name={name} type={type} required={required} />
    </label>)}
    <label className="admin-field">Submissions per author
      <input name="maxSubmissionsPerAuthor" type="number" min={1} max={2147483647} required defaultValue={5} />
    </label>
    <label className="admin-field">Papers per reviewer
      <input name="maxPapersPerReviewer" type="number" min={1} max={2147483647} required defaultValue={5} />
    </label>
    <NamedFields />
    <ReviewCriteriaEditor />
    {reviewers.length > 0 && <details className="admin-field-wide">
      <summary>Invite reviewers (optional)</summary>
      <div className="admin-reviewer-list">{reviewers.map(user => <label key={user.id}>
        <input type="checkbox" name="reviewer" value={user.id} /> {user.name} <span className="admin-muted">{user.affiliation}</span>
      </label>)}</div>
    </details>}
  </fieldset>
  );
}
