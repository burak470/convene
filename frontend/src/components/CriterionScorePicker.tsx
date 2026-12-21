import type { ConferenceCriterionDTO } from "@/types/models";

interface CriterionScorePickerProps {
  criterion: ConferenceCriterionDTO;
  value: number;
  onChange: (nextScore: number) => void;
}

/**
 * Single Responsibility: renders an integer score selector strictly bounded by
 * a conference review criterion's [minScore, maxScore] range.
 */
export function CriterionScorePicker({
  criterion,
  value,
  onChange,
}: CriterionScorePickerProps) {
  const { name, minScore, maxScore } = criterion;
  const span = maxScore - minScore + 1;
  const clamped = Math.min(maxScore, Math.max(minScore, value));

  return (
    <div className="p-3 rounded-xl bg-black/20 border border-white/5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-[#f2e7d5] truncate" title={name}>
          {name}
        </span>
        <span className="text-sm font-bold text-[#fcd386] font-mono shrink-0">
          {clamped} / {maxScore}
        </span>
      </div>

      {span <= 11 ? (
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${Math.min(span, 10)}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: span }, (_, idx) => minScore + idx).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              className={`py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                clamped === n
                  ? "bg-[#fcd386] text-[#1d1d1f] border-[#fcd386]"
                  : "border-[#4d4d4d] bg-[#2d2d2d] text-[#86868b] hover:text-white"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={minScore}
            max={maxScore}
            step={1}
            value={clamped}
            onChange={(e) => onChange(Number(e.target.value))}
            className="flex-1 accent-[#fcd386] cursor-pointer"
          />
          <input
            type="number"
            min={minScore}
            max={maxScore}
            step={1}
            value={clamped}
            onChange={(e) => {
              const parsed = Math.trunc(Number(e.target.value));
              if (!Number.isNaN(parsed)) {
                onChange(Math.min(maxScore, Math.max(minScore, parsed)));
              }
            }}
            className="w-16 rounded-lg border border-[#4d4d4d] bg-[#2d2d2d] text-white px-2 py-1 text-xs font-mono text-center outline-none focus:border-[#fcd386]"
          />
        </div>
      )}

      <div className="text-[10px] text-[#86868b]">
        Integer range: {minScore} – {maxScore}
      </div>
    </div>
  );
}
