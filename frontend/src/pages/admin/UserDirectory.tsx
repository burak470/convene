import React, { useState } from "react";
import type { UserAccount } from "@/pages/auth/CreateAccount";

interface UserDirectoryProps {
  users: UserAccount[];
  onCreateNewUser: () => void;
  onDeleteUser?: (userId: number) => void;
  onResetPassword?: (email: string) => void;
  onGrantRole: (id: number, role: "Chair" | "Reviewer") => Promise<void>;
  onToggleAdmin?: (userId: number) => void;
}

export const UserDirectory: React.FC<UserDirectoryProps> = ({
  users,
  onCreateNewUser,
  onDeleteUser,
  onResetPassword,
  onToggleAdmin, onGrantRole,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "academic">("all");
  const [selectedUser, setSelectedUser] = useState<UserAccount | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleResetPassword = async (user: UserAccount) => {
    try {
      await onResetPassword?.(user.email);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Operation failed. Please retry.");
      return;
    }
    showToast("Password reset link requested.");
  };

  const handleDeleteUser = async (user: UserAccount) => {
    if (!window.confirm("Delete " + user.email + " and their account data?")) return;
    try {
      await onDeleteUser?.(user.user_id);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Operation failed. Please retry.");
      return;
    }
    setSelectedUser(null);
    showToast(`🗑 User account ${user.user_id} (${user.name.first_name} ${user.name.last_name}) removed from database.`);
  };

  const handleToggleAdmin = async (user: UserAccount) => {
    const nextStatus = !user.is_admin;
    try {
      await onToggleAdmin?.(user.user_id);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Operation failed. Please retry.");
      return;
    }
    setSelectedUser((prev) => (prev ? { ...prev, is_admin: nextStatus } : null));
    showToast(
      nextStatus
        ? `🛡 User ${user.name.first_name} ${user.name.last_name} (${user.user_id}) promoted to System Administrator.`
        : `👤 User ${user.name.first_name} ${user.name.last_name} (${user.user_id}) demoted to Academic User.`
    );
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.name.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.affiliation ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(u.user_id).includes(searchTerm.toLowerCase());

    if (roleFilter === "admin") return matchesSearch && u.is_admin;
    if (roleFilter === "academic") return matchesSearch && !u.is_admin;
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="p-4 rounded-xl border border-[#fcd386]/30 bg-[#fcd386]/10 text-xs text-[#fcd386] flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">✓</span>
            <span>{toastMsg}</span>
          </div>
          <button
            onClick={() => setToastMsg(null)}
            className="cursor-pointer font-bold ml-4 hover:opacity-80"
          >
            ✕
          </button>
        </div>
      )}

      {/* Filter and Search Bar with Action */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search by name, email, user_id, affiliation..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386] placeholder:text-[#666]"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#86868b] hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 justify-between sm:justify-end">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
            {(
              [
                { id: "all", label: `All (${users.length})` },
                { id: "academic", label: `Academic (${users.filter((u) => !u.is_admin).length})` },
                { id: "admin", label: `Admins (${users.filter((u) => u.is_admin).length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setRoleFilter(tab.id)}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition cursor-pointer ${
                  roleFilter === tab.id
                    ? "bg-[#fcd386] text-[#1d1d1f] font-semibold shadow-sm"
                    : "text-[#86868b] hover:text-[#f2e7d5] hover:bg-white/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onCreateNewUser}
            className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90 transition shadow-sm flex items-center gap-1.5 whitespace-nowrap"
          >
            <span className="text-base leading-none">+</span>
            <span>Create New User</span>
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-[#86868b] bg-white/[0.02]">
                <th className="py-3 px-4 font-normal">user_id</th>
                <th className="py-3 px-4 font-normal">Name & Title</th>
                <th className="py-3 px-4 font-normal">Email</th>
                <th className="py-3 px-4 font-normal">Affiliation</th>
                <th className="py-3 px-4 font-normal">{"{phone_numbers}"}</th>
                <th className="py-3 px-4 font-normal">address (Country / City)</th>
                <th className="py-3 px-4 font-normal">Role</th>
                <th className="py-3 px-4 font-normal text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#86868b]">
                    No users found matching your search.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr
                    key={u.user_id}
                    className="hover:bg-white/[0.03] transition group"
                  >
                    <td className="py-3 px-4 font-mono text-[#fcd386] whitespace-nowrap">
                      {u.user_id}
                    </td>
                    <td className="py-3 px-4 text-[#f2e7d5] whitespace-nowrap">
                      <span className="text-[#86868b] mr-1">{u.title}</span>
                      <span className="font-medium">
                        {u.name.first_name} {u.name.last_name}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#86868b] font-mono whitespace-nowrap">
                      {u.email}
                    </td>
                    <td className="py-3 px-4 text-[#f2e7d5] whitespace-nowrap">
                      {u.affiliation}
                    </td>
                    <td className="py-3 px-4 text-[#86868b] whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <span>📞 {u.phone_numbers[0]}</span>
                        {u.phone_numbers.length > 1 && (
                          <span className="px-1.5 py-0.2 rounded bg-white/10 text-[10px] text-[#fcd386]">
                            +{u.phone_numbers.length - 1}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#86868b] whitespace-nowrap">
                      {u.address.city}, {u.address.country}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {u.is_admin ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#fcd386]/20 text-[#fcd386] border border-[#fcd386]/30">
                          is_admin: true
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-white/5 text-[#86868b] border border-white/10">
                          Academic
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedUser(u)}
                        className="px-2.5 py-1 rounded-lg border border-white/10 text-[11px] text-[#f2e7d5] hover:bg-white/10 transition cursor-pointer"
                      >
                        Inspect Record
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected User Modal / Detail Drawer */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-[650px] max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#1e1e1f] p-6 text-[#86868b] shadow-2xl space-y-5 animate-fadeIn">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-semibold bg-[#fcd386]/20 text-[#fcd386]">
                    {selectedUser.user_id}
                  </span>
                  {selectedUser.is_admin && (
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/20 text-emerald-300">
                      System Administrator
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-medium text-[#f2e7d5]">
                  {selectedUser.title} {selectedUser.name.first_name} {selectedUser.name.last_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="text-lg text-[#86868b] hover:text-white transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Structured Schema Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#86868b] block">
                  name (composite)
                </span>
                <p className="text-[#f2e7d5]">
                  First Name: <span className="font-semibold">{selectedUser.name.first_name}</span>
                </p>
                <p className="text-[#f2e7d5]">
                  Last Name: <span className="font-semibold">{selectedUser.name.last_name}</span>
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#86868b] block">
                  email & affiliation
                </span>
                <p className="text-[#fcd386] font-mono">{selectedUser.email}</p>
                <p className="text-[#f2e7d5]">{selectedUser.affiliation}</p>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#86868b] block">
                  {"{phone_numbers}"} (multivalued)
                </span>
                <div className="space-y-1">
                  {selectedUser.phone_numbers.map((phone, i) => (
                    <div key={i} className="text-[#f2e7d5] font-mono flex items-center gap-1.5">
                      <span>📞</span>
                      <span>{phone}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#86868b] block">
                  address (composite)
                </span>
                <p className="text-[#f2e7d5]">Country: {selectedUser.address.country}</p>
                <p className="text-[#f2e7d5]">City: {selectedUser.address.city}</p>
                <p className="text-[#f2e7d5]">Zip Code: {selectedUser.address.zip_code}</p>
              </div>
            </div>

            <div className="flex gap-3 text-xs items-center">
              {(["Chair", "Reviewer"] as const).map(role => selectedUser.roles.includes(role)
                ? <span key={role} className="text-emerald-300">{role}</span>
                : <button key={role} type="button" className="rounded-lg border border-white/20 p-2"
                    onClick={async () => {
                      const id = selectedUser.user_id;
                      try {
                        await onGrantRole(id, role);
                        setSelectedUser(u => u?.user_id === id && !u.roles.includes(role)
                          ? { ...u, roles: [...u.roles, role] } : u);
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : "Could not grant role.");
                      }
                    }}>Grant {role}</button>)}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleResetPassword(selectedUser)}
                  className="px-3 py-1.5 rounded-lg border border-white/20 text-[#f2e7d5] hover:bg-white/5 transition cursor-pointer text-xs flex items-center gap-1.5"
                >
                  <span>🔑</span>
                  <span>Reset Password</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleAdmin(selectedUser)}
                  className={`px-3 py-1.5 rounded-lg border transition cursor-pointer text-xs flex items-center gap-1.5 font-medium ${
                    selectedUser.is_admin
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                      : "border-[#fcd386]/50 bg-[#fcd386]/10 text-[#fcd386] hover:bg-[#fcd386]/20"
                  }`}
                >
                  <span>🛡</span>
                  <span>{selectedUser.is_admin ? "Revoke Admin Role" : "Promote to Admin"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteUser(selectedUser)}
                  className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 transition cursor-pointer text-xs flex items-center gap-1.5"
                >
                  <span>🗑</span>
                  <span>Delete Account</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-4 py-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-xs cursor-pointer hover:opacity-90 transition self-end sm:self-auto"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
