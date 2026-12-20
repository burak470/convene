import { useState } from "react";
import type { UserAccount } from "@/types/models";
import { Dialog } from "@/components/Dialog";
import { AdminButton, AdminCell, AdminDetails, AdminFilters, AdminNotice, DirectoryToolbar, ConfirmAction, AdminTable } from "./AdminUI";

import { CreateUser } from "./CreateUser";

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
  const [creating, setCreating] = useState(false);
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
    <DirectoryToolbar label="Search users" search={search} onSearch={setSearch}
      action="Create user" onCreate={() => setCreating(true)}>
      <AdminFilters label="Account type" options={filters} value={filter} onChange={setFilter} />
    </DirectoryToolbar>
    {creating && <CreateUser onDismiss={() => setCreating(false)} onCreated={() => {
      setCreating(false);
      setSearch("");
      setFilter("all");
      setNotice("Academic user created.");
    }} />}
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

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage({ text: success });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Operation failed. Please try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  if (confirm === "delete") return <ConfirmAction title="Delete account?" action="Delete account"
    onCancel={() => setConfirm(null)} onConfirm={async () => { await onDeleteUser(user.user_id); onDeleted(); }}>
    Delete <strong>{user.email}</strong>? This cannot be undone.
  </ConfirmAction>;
  if (confirm === "admin") return <ConfirmAction title={user.is_admin ? "Remove admin access?" : "Grant admin access?"}
    action={user.is_admin ? "Remove access" : "Grant access"} danger={user.is_admin}
    onCancel={() => setConfirm(null)} onConfirm={async () => {
      await onToggleAdmin(user.user_id);
      setConfirm(null);
      setMessage({ text: user.is_admin ? "Admin access removed." : "Admin access granted." });
    }}>
    <strong>{user.email}</strong> will {user.is_admin ? "lose" : "gain"} permission to manage the platform.
  </ConfirmAction>;

  return <Dialog title={fullName(user)} onDismiss={onDismiss} busy={busy}>
    <AdminDetails items={[
      { label: "Email", value: user.email },
      { label: "Affiliation", value: user.affiliation },
      { label: "Phone", value: user.phone_numbers.join(", ") },
      { label: "Location", value: [user.address.city, user.address.country, user.address.zip_code].filter(Boolean).join(", ") },
    ]} />
    <section className="admin-section">
      <AdminDetails items={[{ label: "Roles", value: userRoles(user) }]} />
      {!isSelf && <div className="admin-actions">
        {availableRoles.map(role => <AdminButton key={role} disabled={busy}
          onClick={() => void run(() => onGrantRole(user.user_id, role), role + " role granted.")}>Grant {role}</AdminButton>)}
        <AdminButton disabled={busy} onClick={() => { setMessage(null); setConfirm("admin"); }}>
          {user.is_admin ? "Remove admin access" : "Grant admin access"}
        </AdminButton>
      </div>}
    </section>
    {message && <AdminNotice error={message.error} onDismiss={() => setMessage(null)}>{message.text}</AdminNotice>}
    <footer className="admin-dialog-actions">
      {!isSelf && <AdminButton variant="danger" disabled={busy} onClick={() => { setMessage(null); setConfirm("delete"); }}>Delete account</AdminButton>}
      <AdminButton disabled={busy} onClick={() => void run(() => onResetPassword(user.email), "Password reset requested.")}>Reset password</AdminButton>
    </footer>
  </Dialog>;
}
