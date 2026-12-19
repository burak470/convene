import { useState, type FormEvent } from "react";
import { FileText, Upload } from "lucide-react";
import { paperApi, USE_MOCK } from "@/api";
import { Dialog } from "@/components/Dialog";
import type { AuthorManuscript } from "@/types/models";

interface Props {
  paper: AuthorManuscript;
  kind: "revision" | "final";
  onDismiss: () => void;
  onSave: (paper: AuthorManuscript) => void;
}

export function ManuscriptUploadDialog({ paper, kind, onDismiss, onSave }: Props) {
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const final = kind === "final";
  const title = final ? (paper.cameraReadyUploaded ? "Replace final" : "Upload final") : "Upload revision";
  const version = "v" + (Number(paper.version.slice(1)) + 1);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!file || !/\.pdf$/i.test(file.name) || !file.size || file.size > 20 * 1024 * 1024) {
      setError("Choose a non-empty PDF up to 20 MB.");
      return;
    }
    const note = String(new FormData(event.currentTarget).get("note") ?? "").trim();
    setError("");
    setBusy(true);
    try {
      await paperApi.uploadPaperVersion(paper.id, file, final ? "Camera-ready" : note);
      onSave(final ? { ...paper, cameraReadyUploaded: true, cameraReadyFile: file.name } : {
        ...paper, version, fileName: file.name, fileSize: (file.size / 1048576).toFixed(2) + " MB",
        versions: [{ version, date: new Date().toLocaleDateString(), note, fileName: file.name }, ...paper.versions],
      });
    } catch {
      setError("Upload failed. Please try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog title={title} onDismiss={onDismiss} busy={busy}>
      <div>
        <h3>{paper.title}</h3>
        <p className="mt-1 text-muted">{paper.conference} &middot; {paper.track} &middot; {final ? paper.version : version}</p>
      </div>
      <form onSubmit={submit}>
        <label className="pdf-picker">
          {file ? <FileText size={21} /> : <Upload size={21} />}
          <span>{file?.name || "Choose PDF"}</span>
          <span className="text-muted text-xs">Max 20 MB</span>
          <input type="file" accept=".pdf,application/pdf" aria-label="Choose PDF" disabled={busy}
            onChange={e => { setFile(e.target.files?.[0]); setError(""); }} />
        </label>
        {error && <p role="alert">{error}</p>}
        {final ? (
          <label className="flex items-start gap-3">
            <input type="checkbox" required disabled={busy} className="mt-1 accent-primary" />
            I confirm the authors, affiliations, funding and publication rights are correct.
          </label>
        ) : <>
          <label>Revision note <span className="text-muted">(optional)</span>
            <textarea name="note" rows={2} disabled={busy} />
          </label>
          {paper.versions.length > 0 && (
            <details>
              <summary>Version history</summary>
              {paper.versions.map(v => (
                <div className="mt-3" key={v.version}>
                  {v.version} &middot; {v.fileName} <span className="text-muted">{v.date}</span>
                  {v.note && <p className="text-muted">{v.note}</p>}
                </div>
              ))}
            </details>
          )}
        </>}
        {USE_MOCK && <p className="text-xs text-muted">Demo mode. Files are not stored.</p>}
        <footer>
          <button type="button" className="action" disabled={busy} onClick={onDismiss}>Cancel</button>
          <button className="action primary" disabled={busy}>{busy ? "Uploading..." : title}</button>
        </footer>
      </form>
    </Dialog>
  );
}
