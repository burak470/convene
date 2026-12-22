import type { ReactNode } from "react";

export const Btn = ({
  children,
  solid,
  onClick,
  disabled,
  className,
  type = "button",
}: {
  children: ReactNode;
  solid?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit" | "reset";
}) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={`px-4 py-2 text-sm rounded-xl border border-outline transition ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"} ${solid ? "bg-primary text-canvas font-semibold hover:opacity-90" : "bg-transparent text-heading hover:bg-raised/5"} ${className ?? ""}`}
  >
    {children}
  </button>
);
export const Field = ({ label, value, wide }: { label: string; value?: string; wide?: boolean }) => (
  <label className={`block ${wide ? "col-span-2" : ""}`}>
    <span className="block text-[11px] uppercase tracking-widest text-muted mb-1">{label}</span>
    <input
      defaultValue={value}
      className="w-full rounded-xl border border-outline bg-raised text-white px-3 py-2.5 text-sm outline-none focus:border-heading"
    />
  </label>
);
export const Tag = ({
  children,
  dark,
  onClick,
}: {
  children: ReactNode;
  dark?: boolean;
  onClick?: () => void;
}) => (
  <span
    onClick={onClick}
    className={`inline-block text-[11px] px-2.5 py-0.5 rounded-full border ${onClick ? "cursor-pointer hover:opacity-80" : ""} ${dark ? "bg-primary text-canvas border-primary" : "border-outline text-muted"}`}
  >
    {children}
  </span>
);
export const Card = ({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) => (
  <section className="rounded-2xl border border-white/10 bg-white/[0.03]">
    <header className="flex items-center justify-between px-5 py-3 border-b border-white/10">
      <h3 className="text-xs uppercase tracking-widest font-medium text-heading">{title}</h3>
      {action}
    </header>
    <div className="p-5">{children}</div>
  </section>
);
export const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-sm text-left">
      <thead>
        <tr className="text-[11px] uppercase tracking-widest text-muted border-b border-outline">
          {head.map((h) => (
            <th key={h} className="py-2 pr-4 font-normal">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-white/5 hover:bg-raised/5">
            {r.map((c, j) => (
              <td key={j} className="py-3 pr-4">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
export const Stat = ({ k, v, s }: { k: string; v: string; s?: string }) => (
  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
    <div className="text-[11px] uppercase tracking-widest text-muted">{k}</div>
    <div className="text-4xl font-light mt-2 tracking-tight">{v}</div>
    {s && <div className="text-xs text-muted mt-1">{s}</div>}
  </div>
);
export const Bar = ({ pct }: { pct: number }) => (
  <div className="h-1.5 rounded-full bg-white/10 w-full">
    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
  </div>
);

export const MetricCard = ({
  label,
  value,
  subtext,
  badge,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  badge?: string;
}) => (
  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 flex flex-col justify-between hover:border-white/20 transition group">
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
        {label}
      </span>
      {badge && (
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-heading">
          {badge}
        </span>
      )}
    </div>
    <div className="text-3xl font-light text-heading group-hover:text-primary transition mt-2 tracking-tight">
      {value}
    </div>
    {subtext && <div className="text-xs text-muted mt-1 truncate">{subtext}</div>}
  </div>
);

export const HorizontalBar = ({
  label,
  value,
  max,
  subtext,
  color = "bg-primary",
}: {
  label: string;
  value: number;
  max: number;
  subtext?: string;
  color?: string;
}) => {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-heading font-medium">{label}</span>
        <span className="text-muted font-mono text-[11px]">
          {subtext || `${value} (${pct}%)`}
        </span>
      </div>
      <div className="h-2 rounded-full bg-white/10 w-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};
