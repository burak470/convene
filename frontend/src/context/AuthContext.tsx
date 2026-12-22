import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { adminApi, authApi } from "@/api";
import type { AuthLoginRequest, AuthSessionResponse, LoginMode, Registration, Role, UserAccount } from "@/types/models";

function useSession() {
  const [session, setSession] = useState<AuthSessionResponse | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [selectedRole, selectRole] = useState<Role | null>(null);
  const [loginMode, setLoginMode] = useState<LoginMode>(
    location.hash.startsWith("#reset=") ? "forgot-password" : "academic",
  );
  const [users, setUsers] = useState<UserAccount[]>([]);
  const currentUser = session?.user ?? null;
  const roles = currentUser?.roles ?? [];
  const defaultRole = session?.accountType === "admin" ? "Admin" : roles[0] ?? "Author";
  const activeRole = selectedRole && roles.includes(selectedRole) ? selectedRole : defaultRole;

  useEffect(() => {
    let mounted = true;
    const clear = () => {
      setSession(null);
      selectRole(null);
      setUsers([]);
      setLoginMode("academic");
    };
    window.addEventListener("convene:expired", clear);
    authApi.getCurrentSession()
      .then(result => { if (mounted && !location.hash.startsWith("#reset=")) setSession(result); })
      .catch(() => { if (mounted) setError("Cannot reach the authentication server."); })
      .finally(() => { if (mounted) setReady(true); });
    return () => {
      mounted = false;
      window.removeEventListener("convene:expired", clear);
    };
  }, []);

  useEffect(() => {
    if (session?.accountType !== "admin") return;
    let mounted = true;
    adminApi.listUsers().then(list => { if (mounted) setUsers(list); })
      .catch(() => { if (mounted) setError("Could not load users."); });
    return () => { mounted = false; };
  }, [session]);

  const login = async (input: AuthLoginRequest) => {
    setError("");
    const result = await authApi.login(input);
    selectRole(null);
    setSession(result);
  };

  const logout = async () => {
    try {
      await authApi.logout();
      setError("");
      window.dispatchEvent(new Event("convene:expired"));
      return true;
    } catch {
      setError("Sign-out failed. Please retry.");
      return false;
    }
  };

  const deleteUser = async (id: number) => {
    await adminApi.deleteUser(id);
    setUsers(list => list.filter(user => user.user_id !== id));
  };

  const grantRole = async (id: number, role: "Chair" | "Reviewer") => {
    await adminApi.grantRole(id, role);
    setUsers(list => list.map(user => user.user_id === id && !user.roles.includes(role)
      ? { ...user, roles: [...user.roles, role] } : user));
  };

  const toggleAdmin = async (id: number) => {
    const target = users.find(user => user.user_id === id);
    if (!target) return;
    await adminApi.toggleAdminRole(id, !target.is_admin);
    setUsers(list => list.map(user => user.user_id === id ? { ...user, is_admin: !user.is_admin } : user));
  };

  const refreshSession = async () => {
    try {
      const result = await authApi.getCurrentSession();
      if (result) {
        setSession((prev) => {
          const prevRoles = prev?.user?.roles?.join(",") ?? "";
          const nextRoles = result.user?.roles?.join(",") ?? "";
          if (
            prev?.accountType === result.accountType &&
            prev?.user?.user_id === result.user?.user_id &&
            prevRoles === nextRoles &&
            prev?.user?.is_admin === result.user?.is_admin
          ) {
            return prev;
          }
          return result;
        });
      }
      return result;
    } catch {
      return null;
    }
  };

  return {
    ready, error, authed: !!session, currentUser, activeRole, loginMode, setLoginMode,
    users,
    isSponsor: session?.accountType === "sponsor",
    sponsorCompany: session?.sponsor?.name ?? "",
    sponsorId: session?.sponsor?.sponsor_id,
    setActiveRole: (role: Role) => { if (roles.includes(role)) selectRole(role); },
    login, logout, refreshSession, deleteUser, toggleAdmin, grantRole,
    createUser: async (input: Registration) => {
      const created = await authApi.registerAcademic(input);
      setUsers(list => [created, ...list.filter(user => user.user_id !== created.user_id)]);
      return created;
    },
    createAccount: authApi.registerAcademic,
    createSponsor: authApi.registerSponsor,
  };
}

export type AuthContextValue = ReturnType<typeof useSession>;
const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const value = useSession();
  if (!value.ready) return <p>Checking session…</p>;
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error("Missing AuthProvider");
  return value;
};
