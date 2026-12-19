import { authorPaperReviewsData } from "@/data/mockData";
import { useState } from "react";
import { FileText, LockKeyhole, MessageSquareText, Search, Upload } from "lucide-react";
import type { AuthorManuscript } from "@/types/models";

const filters = ["All", "Under review", "Decided"] as const;
type Filter = typeof filters[number];

function matches(paper: AuthorManuscript, filter: Filter) {
  if (filter === "Under review") return paper.status === "Under Review";
  if (filter === "Decided") return paper.status === "Accepted" || paper.status === "Rejected";
  return true;
}

interface ManuscriptListProps {
  papers: AuthorManuscript[];
  onReviews: (paper: AuthorManuscript) => void;
  onRevision: (paper: AuthorManuscript) => void;
  onCameraReady: (paper: AuthorManuscript) => void;
}

export function ManuscriptList({ papers, onReviews, onRevision, onCameraReady }: ManuscriptListProps) {
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const visible = papers.filter(p => matches(p, filter) &&
    [p.title, p.conference, p.track, p.status].some(value => value.toLowerCase().includes(term)));

  return (
    <section aria-label="Manuscripts">
      <div className="list-toolbar">
        <div className="list-filters" role="group" aria-label="Filter manuscripts">
          {filters.map(key => (
            <button key={key} aria-pressed={key === filter} onClick={() => setFilter(key)}>
              {key}<span>{papers.filter(p => matches(p, key)).length}</span>
            </button>
          ))}
        </div>
        <label className="list-search">
          <Search size={16} />
          <input type="search" aria-label="Search manuscripts" placeholder="Search manuscripts"
            value={query} onChange={event => setQuery(event.target.value)} />
        </label>
      </div>
      <div className="paper-list">
        {visible.map(paper => (
          <article className="paper-row" key={paper.id}>
            <div className="paper-summary">
              <FileText size={19} className="paper-icon" />
              <div>
                <h2>{paper.title}</h2>
                <p>{paper.conference} · {paper.track} · <span className="font-mono">{paper.version}</span></p>
              </div>
            </div>
            <span className="status" data-status={paper.status}>{paper.status}</span>
            <div className="paper-actions">
              {matches(paper, "Decided") && authorPaperReviewsData[paper.title] && (
                <button className="action" onClick={() => onReviews(paper)}>
                  <MessageSquareText />Reviews
                </button>
              )}
              {paper.status === "Accepted" && (
                <button className="action primary" onClick={() => onCameraReady(paper)}>
                  <Upload />{paper.cameraReadyUploaded ? "Replace final" : "Upload final"}
                </button>
              )}
              {paper.status === "Submitted" && !paper.isDeadlinePassed && (
                <button className="action primary" onClick={() => onRevision(paper)}>
                  <Upload />Upload revision
                </button>
              )}
              {(paper.status === "Under Review" || (paper.status === "Submitted" && paper.isDeadlinePassed)) &&
                <span className="locked"><LockKeyhole size={14} />Revisions closed</span>}
            </div>
          </article>
        ))}
        {!visible.length && (
          <div className="empty-list" role="status">
            <FileText size={26} />
            {papers.length ? "No matching manuscripts" : "No manuscripts yet"}
            {papers.length > 0 && (
              <button className="auth-link" onClick={() => { setFilter("All"); setQuery(""); }}>Clear filters</button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
