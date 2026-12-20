import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Search, X } from "lucide-react";
import "./admin.css";

export function AdminButton({ variant = "secondary", className = "", type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "quiet";
}) {
  return <button type={type} className={`admin-button admin-button--${variant} ${className}`} {...props} />;
}

export function AdminFilters<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly { id: T; label: string }[]; value: T; onChange: (value: T) => void;
}) {
  return <div className="admin-filters" role="group" aria-label={label}>
    {options.map(option => <button type="button" key={option.id} aria-pressed={value === option.id}
      onClick={() => onChange(option.id)}>{option.label}</button>)}
  </div>;
}

export function AdminSearch({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return <div className="admin-search">
    <Search size={17} aria-hidden="true" />
    <input type="text" aria-label={label} placeholder={label + "…"} value={value} onChange={event => onChange(event.target.value)} />
    {value && <button type="button" aria-label="Clear search" onClick={() => onChange("")}><X size={16} /></button>}
  </div>;
}

export type AdminColumn = { label: string; width?: string; align?: "right"; action?: boolean };
export type AdminRow = { key: string | number; cells: ReactNode[] };

export function AdminTable({ label, columns, rows, empty = "No results found." }: {
  label: string; columns: AdminColumn[]; rows: AdminRow[]; empty?: string;
}) {
  return <div className="admin-table-wrap">
    <table className="admin-table" aria-label={label} role="table">
      <colgroup>{columns.map(column => <col key={column.label} style={{ width: column.width }} />)}</colgroup>
      <thead role="rowgroup"><tr role="row">{columns.map(column =>
        <th key={column.label} scope="col" role="columnheader" className={column.align === "right" || column.action ? "admin-align-right" : undefined}>{column.label}</th>
      )}</tr></thead>
      <tbody role="rowgroup">
        {rows.length ? rows.map(row => <tr role="row" key={row.key}>{row.cells.map((cell, index) =>
          <td role="cell" key={index} data-label={columns[index].label}
            className={columns[index].action ? "admin-cell-action" : columns[index].align === "right" ? "admin-align-right" : undefined}>
            <div className="admin-cell-content">{cell}</div>
          </td>
        )}</tr>) : <tr className="admin-empty-row" role="row"><td role="cell" colSpan={columns.length}>{empty}</td></tr>}
      </tbody>
    </table>
  </div>;
}

export function AdminCell({ title, detail }: { title: ReactNode; detail?: ReactNode }) {
  return <div className="admin-cell-main"><span>{title || "—"}</span>{detail && <span className="admin-muted">{detail}</span>}</div>;
}

export function AdminNotice({ children, error = false, onDismiss }: { children: ReactNode; error?: boolean; onDismiss?: () => void }) {
  return <div className={`admin-notice${error ? " admin-notice--error" : ""}`} role={error ? "alert" : "status"}>
    <span>{children}</span>
    {onDismiss && <button type="button" aria-label="Dismiss message" onClick={onDismiss}><X size={16} /></button>}
  </div>;
}

export function AdminDetails({ items }: { items: { label: string; value: ReactNode }[] }) {
  return <dl className="admin-details">{items.map(item => <div key={item.label}>
    <dt>{item.label}</dt><dd>{item.value || "—"}</dd>
  </div>)}</dl>;
}

export function AdminStatus({ status }: { status: "Pending Approval" | "Approved" | "Rejected" }) {
  return <span className="admin-status" data-status={status}><span aria-hidden="true" />{status === "Pending Approval" ? "Pending" : status}</span>;
}
