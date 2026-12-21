import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";

/**
 * Single Responsibility: renders and manages dynamic conference review criteria
 * (automatically scored 1–10) inside conference creation forms.
 */
export function ReviewCriteriaEditor() {
  const nextId = useRef(1);
  const [ids, setIds] = useState([0]);

  return (
    <fieldset className="admin-field admin-field-wide conference-tracks">
      <legend>Review criteria (scored 1–10)</legend>
      {ids.map((id, index) => (
        <div key={id} className="conference-criterion-row">
          <input
            name="criterion"
            required
            maxLength={150}
            placeholder="Criterion name (e.g. Originality, Rigor)"
            aria-label={`Criterion ${index + 1} name`}
            autoFocus={id > 0}
          />
          {ids.length > 1 && (
            <button
              type="button"
              aria-label={`Remove criterion ${index + 1}`}
              onClick={() => setIds((current) => current.filter((value) => value !== id))}
            >
              <X size={16} />
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        className="conference-add-track"
        onClick={() => {
          const id = nextId.current++;
          setIds((current) => [...current, id]);
        }}
      >
        <Plus size={16} aria-hidden="true" /> Add criterion
      </button>
    </fieldset>
  );
}
