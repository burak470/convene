import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { conferenceApi, type DirectoryItem } from "@/api/conferenceApi";
import { ConferenceFields, conferencePayload } from "@/components/ConferenceFields";
import { useConference } from "@/context/ConferenceContext";

export const Create = () => {
  const { addConference } = useConference();
  const navigate = useNavigate();
  const [areas, setAreas] = useState<DirectoryItem[]>([]);
  const [reviewers, setReviewers] = useState<DirectoryItem[]>([]);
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
    setSaving(true);
    setError("");
    try {
      const created = await conferenceApi.createConference(conferencePayload(data));
      addConference(created);
      navigate("/chair/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create conference.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="conference-create-panel">
      <ConferenceFields busy={saving} areas={areas} reviewers={reviewers} />
      {error && <p role="alert" className="text-danger">{error}</p>}
      <footer>
        <button type="submit" disabled={saving} className="action primary">
          {saving ? "Saving…" : "Submit for approval"}
        </button>
      </footer>
    </form>
  );
};
