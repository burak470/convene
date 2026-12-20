import { useState } from "react";
import type { UserAccount } from "@/types/models";
import { Dialog } from "@/components/Dialog";
import { AdminButton, AdminCell, AdminDetails, AdminFilters, AdminNotice, AdminSearch, AdminTable } from "./AdminUI";

interface UserDirectoryProps {
  users: UserAccount[];
  currentUserId?: number;
  onDeleteUser: (userId: number) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onGrantRole: (id: number, role: "Chair" | "Reviewer") => Promise<void>;
  onToggleAdmin: (userId: number) => Promise<void>;
}

const fullName = (user: UserAccount) => [user.title, user.name.first_name, user.name.last_name].filter(Boolean).join(" ");
const userRoles = (user: UserAccount) => [
  ...(user.is_admin ? ["Admin"] : []),
  ...user.roles.filter(role => role !== "Admin"),
].join(", ") || "Academic";

const filters = [
  { id: "all", label: "All" },
  { id: "academic", label: "Academic" },
  { id: "admin", label: "Admins" },
] as const;

export function UserDirectory(props: UserDirectoryProps) {
  const { users, currentUserId } = props;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const selected = users.find(user => user.user_id === selectedId);
  const query = search.trim().toLowerCase();
  const filtered = users.filter(user =>
    (filter === "all" || (filter === "admin" ? user.is_admin : !user.is_admin)) &&
    [fullName(user), user.email, user.affiliation, String(user.user_id)].some(value => value?.toLowerCase().includes(query)),
  );

  return <div className="admin-page">
    {notice && <AdminNotice onDismiss={() => setNotice("")}>{notice}</AdminNotice>}
    <div className="admin-toolbar">
      <AdminSearch value={search} onChange={setSearch} label="Search users" />
      <AdminFilters label="Account type" options={filters} value={filter} onChange={setFilter} />
    </div>
    <AdminTable label="Users" columns={[
      { label: "User", width: "38%" },
      { label: "Affiliation", width: "25%" },
      { label: "Roles", width: "19%" },
      { label: "Actions", width: "18%", action: true },
    ]} rows={filtered.map(user => ({
      key: user.user_id,
      cells: [
        <AdminCell title={fullName(user)} detail={user.email} />,
        user.affiliation || "—",
        userRoles(user),
        <AdminButton onClick={() => { setNotice(""); setSelectedId(user.user_id); }}>Inspect User</AdminButton>,
      ],
    }))} empty={query || filter !== "all" ? "No matching users." : "No users found."} />
    {selected && <UserInspector key={selected.user_id} user={selected} isSelf={selected.user_id === currentUserId}
      onDismiss={() => setSelectedId(null)}
      onDeleted={() => { setSelectedId(null); setNotice("User deleted."); }}
      onDeleteUser={props.onDeleteUser} onResetPassword={props.onResetPassword}
      onGrantRole={props.onGrantRole} onToggleAdmin={props.onToggleAdmin} />}
  </div>;
}

type InspectorProps = Pick<UserDirectoryProps, "onDeleteUser" | "onResetPassword" | "onGrantRole" | "onToggleAdmin"> & {
  user: UserAccount;
  isSelf: boolean;
  onDismiss: () => void;
  onDeleted: () => void;
};

function UserInspector({ user, isSelf, onDismiss, onDeleted, onDeleteUser, onResetPassword, onGrantRole, onToggleAdmin }: InspectorProps) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [confirm, setConfirm] = useState<"admin" | "delete" | null>(null);
  const availableRoles = (["Chair", "Reviewer"] as const).filter(role => !user.roles.includes(role));

  async function run(action: () => Promise<void>, success: string, deleted = false) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      if (deleted) { onDeleted(); return; }
      setConfirm(null);
      setMessage({ text: success });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Operation failed. Please try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return <Dialog title={fullName(user)} onDismiss={onDismiss} busy={busy}>
    <AdminDetails items={[
      { label: "Email", value: user.email },
      { label: "Affiliation", value: user.affiliation },
      { label: "Phone", value: user.phone_numbers.join(", ") },
      { label: "Location", value: [user.address.city, user.address.country, user.address.zip_code].filter(Boolean).join(", ") },
    ]} />
    <section className="admin-section">
      <AdminDetails items={[{ label: "Roles", value: userRoles(user) }]} />
      {!isSelf && !confirm && <div className="admin-actions">
        {availableRoles.map(role => <AdminButton key={role} disabled={busy}
          onClick={() => void run(() => onGrantRole(user.user_id, role), role + " role granted.")}>Grant {role}</AdminButton>)}
        <AdminButton disabled={busy} onClick={() => { setMessage(null); setConfirm("admin"); }}>
          {user.is_admin ? "Remove admin access" : "Grant admin access"}
        </AdminButton>
      </div>}
    </section>
    {message && <AdminNotice error={message.error} onDismiss={() => setMessage(null)}>{message.text}</AdminNotice>}
    {confirm ? <section className="admin-confirm">
      <h3>{confirm === "delete" ? "Delete this account?" : user.is_admin ? "Remove admin access?" : "Grant admin access?"}</h3>
      <p className="admin-muted">{confirm === "delete" ? "This action cannot be undone." : user.is_admin ? "The user will no longer have administrative permissions." : "The user will be able to manage the platform."}</p>
      <div className="admin-actions">
        <AdminButton disabled={busy} onClick={() => setConfirm(null)}>Cancel</AdminButton>
        <AdminButton disabled={busy} variant={confirm === "delete" ? "danger" : "primary"} onClick={() => {
          if (confirm === "delete") void run(() => onDeleteUser(user.user_id), "User deleted.", true);
          else void run(() => onToggleAdmin(user.user_id), user.is_admin ? "Admin access removed." : "Admin access granted.");
        }}>{busy ? "Saving…" : confirm === "delete" ? "Delete account" : user.is_admin ? "Remove access" : "Grant access"}</AdminButton>
      </div>
    </section> : <footer className="admin-dialog-actions" style={{ justifyContent: "space-between" }}>
      <AdminButton disabled={busy} onClick={() => void run(() => onResetPassword(user.email), "Password reset requested.")}>Reset password</AdminButton>
      {!isSelf && <AdminButton variant="danger" disabled={busy} onClick={() => { setMessage(null); setConfirm("delete"); }}>Delete account</AdminButton>}
    </footer>}
  </Dialog>;
}
