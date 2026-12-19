import type { ReactNode } from "react";

export const Btn = ({
  children,
  solid,
  onClick,
  disabled,
  className,
}: {
  children: ReactNode;
  solid?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`px-4 py-2 text-sm rounded-xl border border-[#4d4d4d] transition ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"} ${solid ? "bg-[#fcd386] text-[#1d1d1f] font-semibold hover:opacity-90" : "bg-transparent text-[#f2e7d5] hover:bg-[#2d2d2d]/5"} ${className ?? ""}`}
  >
    {children}
  </button>
);
export const Field = ({ label, value, wide }: { label: string; value?: string; wide?: boolean }) => (
  <label className={`block ${wide ? "col-span-2" : ""}`}>
    <span className="block text-[11px] uppercase tracking-widest text-[#86868b] mb-1">{label}</span>
    <input
      defaultValue={value}
      className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3 py-2.5 text-sm outline-none focus:border-[#f2e7d5]"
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
    className={`inline-block text-[11px] px-2.5 py-0.5 rounded-full border ${onClick ? "cursor-pointer hover:opacity-80" : ""} ${dark ? "bg-[#fcd386] text-[#1d1d1f] border-[#fcd386]" : "border-[#4d4d4d] text-[#a0a0a5]"}`}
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
      <h3 className="text-xs uppercase tracking-widest font-medium text-[#f2e7d5]">{title}</h3>
      {action}
    </header>
    <div className="p-5">{children}</div>
  </section>
);
export const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-sm text-left">
      <thead>
        <tr className="text-[11px] uppercase tracking-widest text-[#86868b] border-b border-[#4d4d4d]">
          {head.map((h) => (
            <th key={h} className="py-2 pr-4 font-normal">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-white/5 hover:bg-[#2d2d2d]/5">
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
    <div className="text-[11px] uppercase tracking-widest text-[#86868b]">{k}</div>
    <div className="text-4xl font-light mt-2 tracking-tight">{v}</div>
    {s && <div className="text-xs text-[#86868b] mt-1">{s}</div>}
  </div>
);
export const Bar = ({ pct }: { pct: number }) => (
  <div className="h-1.5 rounded-full bg-white/10 w-full">
    <div className="h-full rounded-full bg-[#fcd386]" style={{ width: `${pct}%` }} />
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
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
        {label}
      </span>
      {badge && (
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[#f2e7d5]">
          {badge}
        </span>
      )}
    </div>
    <div className="text-3xl font-light text-[#f2e7d5] group-hover:text-[#fcd386] transition mt-2 tracking-tight">
      {value}
    </div>
    {subtext && <div className="text-xs text-[#86868b] mt-1 truncate">{subtext}</div>}
  </div>
);

export const HorizontalBar = ({
  label,
  value,
  max,
  subtext,
  color = "bg-[#fcd386]",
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
        <span className="text-[#f2e7d5] font-medium">{label}</span>
        <span className="text-[#86868b] font-mono text-[11px]">
          {subtext || `${value} (${pct}%)`}
        </span>
      </div>
      <div className="h-2 rounded-full bg-white/10 w-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};
