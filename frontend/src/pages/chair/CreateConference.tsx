import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { conferenceApi, type DirectoryItem } from "@/api/conferenceApi";
import { Card } from "@/components/ui";
import { useConference } from "@/context/ConferenceContext";

const field = "block w-full mt-1.5 rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 focus:border-[#fcd386] outline-none";
const dates = [
  ["startDate", "Start date", "date", true],
  ["endDate", "End date", "date", true],
  ["submissionDeadline", "Submission deadline", "datetime-local", true],
  ["reviewDeadline", "Review deadline", "datetime-local", true],
  ["registrationDeadline", "Registration deadline", "datetime-local", false],
] as const;

export const Create = () => {
  const { addConference } = useConference();
  const navigate = useNavigate();
  const [areas, setAreas] = useState<DirectoryItem[]>([]);
  const [reviewers, setReviewers] = useState<DirectoryItem[]>([]);
  const [tracks, setTracks] = useState([{ name: "", description: "" }]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([conferenceApi.areas(), conferenceApi.reviewers()])
      .then(([a, r]) => { setAreas(a); setReviewers(r); })
      .catch(() => setError("Could not load areas and reviewers. Refresh to retry."));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    setSaving(true);
    setError("");
    try {
      const created = await conferenceApi.createConference({
        name: read("name"), locationCity: read("city"), locationCountry: read("country"),
        startDate: read("startDate"), endDate: read("endDate"),
        submissionDeadline: read("submissionDeadline"), reviewDeadline: read("reviewDeadline"),
        registrationDeadline: read("registrationDeadline") || undefined,
        areaId: Number(read("area")) || undefined,
        tracks, reviewerIds: data.getAll("reviewer").map(Number),
      });
      addConference(created);
      navigate("/chair/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create conference.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid lg:grid-cols-3 gap-5 text-xs text-[#f2e7d5]">
      <div className="lg:col-span-2 space-y-5">
        <Card title="Conference details">
          <div className="grid sm:grid-cols-2 gap-4">
            <label>Conference name<input required name="name" maxLength={200} className={field} /></label>
            <label>Research area<select name="area" className={field}>
              <option value="">General</option>
              {areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select></label>
            <label>City<input name="city" required maxLength={100} className={field} /></label>
            <label>Country<input name="country" required maxLength={100} className={field} /></label>
          </div>
        </Card>
        <Card title="Dates and deadlines">
          <div className="grid sm:grid-cols-2 gap-4">
            {dates.map(([name, label, type, required]) => (
              <label key={name}>{label}{!required && " (optional)"}
                <input name={name} required={required} type={type} className={field} />
              </label>
            ))}
          </div>
          <p className="mt-3 text-[#aaa]">Enter deadlines in UTC. Reviews must close before the conference starts.</p>
        </Card>
        <Card title="Research tracks">
          {tracks.map((track, index) => (
            <div key={index} className="flex gap-2 mb-3 items-center">
              {(["name", "description"] as const).map(key => (
                <input key={key} className={field} required={key === "name"} maxLength={key === "name" ? 150 : 10000}
                  placeholder={key === "name" ? "Track name" : "Description (optional)"}
                  aria-label={"Track " + (index + 1) + " " + key} value={track[key]}
                  onChange={e => setTracks(tracks.map((t, i) => i === index ? { ...t, [key]: e.target.value } : t))} />
              ))}
              {tracks.length > 1 && <button type="button" onClick={() => setTracks(tracks.filter((_, i) => i !== index))}>Remove</button>}
            </div>
          ))}
          <button type="button" className="text-[#fcd386]" onClick={() => setTracks([...tracks, { name: "", description: "" }])}>+ Add track</button>
        </Card>
      </div>
      <div className="space-y-4">
        <Card title="Program committee">
          {!reviewers.length && <p>No reviewers available.</p>}
          {reviewers.map(r => <label className="flex items-start gap-2 py-2" key={r.id}>
            <input type="checkbox" name="reviewer" value={r.id} />
            <span>{r.name}<small className="block text-[#aaa]">{r.affiliation}</small></span>
          </label>)}
        </Card>
        <p>Authors can browse this conference after an administrator approves it.</p>
        {error && <p role="alert" className="text-rose-300">{error}</p>}
        <button disabled={saving} className="w-full py-3 rounded-xl bg-[#fcd386] text-black font-semibold disabled:opacity-50">
          {saving ? "Saving…" : "Submit for approval"}
        </button>
      </div>
    </form>
  );
};
