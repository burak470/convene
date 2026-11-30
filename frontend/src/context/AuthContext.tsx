import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { adminApi, authApi } from "@/api";
import type { LoginMode, Role, SponsorAccount, UserAccount } from "@/types/models";
import { initialMockUsers } from "@/pages/auth/CreateAccount";
import { initialMockSponsors } from "@/pages/auth/CreateSponsor";

export interface AuthContextValue {
  authed: boolean;
  isSponsor: boolean;
  sponsorCompany: string;
  activeRole: Role;
  currentUser: UserAccount | null;
  loginMode: LoginMode;
  users: UserAccount[];
  setActiveRole: (role: Role) => void;
  setLoginMode: (mode: LoginMode) => void;
  login: (mode: "academic" | "sponsor" | "admin", companyName?: string) => void;
  loginWithAccount: (user: UserAccount) => void;
  logout: () => void;
  createAccount: (newUser: UserAccount) => void;
  createSponsor: (newSponsor: SponsorAccount) => void;
  deleteUser: (userId: string) => void;
  toggleAdmin: (userId: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [authed, setAuthed] = useState(false);
  const [isSponsor, setIsSponsor] = useState(false);
  const [sponsorCompany, setSponsorCompany] = useState("Acme Data Systems");
  const [activeRole, setActiveRole] = useState<Role>("Chair");
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [loginMode, setLoginMode] = useState<LoginMode>("academic");
  const [users, setUsers] = useState<UserAccount[]>(initialMockUsers);
  const [, setSponsors] = useState<SponsorAccount[]>(initialMockSponsors);

  useEffect(() => {
    adminApi
      .listUsers()
      .then((list) => {
        if (list.length > 0) setUsers(list);
      })
      .catch(() => {
        // Fallback to initial state if backend is not yet running
      });
  }, []);

  const login = (mode: "academic" | "sponsor" | "admin", companyName?: string) => {
    setAuthed(true);
    if (mode === "sponsor") {
      setIsSponsor(true);
      if (companyName) setSponsorCompany(companyName);
    } else if (mode === "admin") {
      setIsSponsor(false);
      setActiveRole("Admin");
    } else {
      setIsSponsor(false);
      setActiveRole("Chair");
    }
  };

  const loginWithAccount = (user: UserAccount) => {
    setCurrentUser(user);
    setAuthed(true);
    setIsSponsor(false);
    setActiveRole(user.is_admin ? "Admin" : "Chair");
  };

  const logout = () => {
    void authApi.logout();
    setAuthed(false);
    setCurrentUser(null);
    setIsSponsor(false);
    setLoginMode("academic");
    setActiveRole("Chair");
  };

  const createAccount = (newUser: UserAccount) => {
    void authApi.registerAcademic(newUser);
    setUsers((prev) => [newUser, ...prev]);
  };

  const createSponsor = (newSponsor: SponsorAccount) => {
    void authApi.registerSponsor(newSponsor);
    setSponsors((prev) => [newSponsor, ...prev]);
  };

  const deleteUser = (userId: string) => {
    void adminApi.deleteUser(userId);
    setUsers((prev) => prev.filter((u) => u.user_id !== userId));
  };

  const toggleAdmin = (userId: string) => {
    const target = users.find((u) => u.user_id === userId);
    if (target) {
      void adminApi.toggleAdminRole(userId, !target.is_admin);
    }
    setUsers((prev) =>
      prev.map((u) => (u.user_id === userId ? { ...u, is_admin: !u.is_admin } : u)),
    );
  };

  return (
    <AuthContext.Provider
      value={{
        authed,
        isSponsor,
        sponsorCompany,
        activeRole,
        currentUser,
        loginMode,
        users,
        setActiveRole,
        setLoginMode,
        login,
        loginWithAccount,
        logout,
        createAccount,
        createSponsor,
        deleteUser,
        toggleAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
};
