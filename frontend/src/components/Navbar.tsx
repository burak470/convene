import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Menu, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { getDefaultRouteForRole } from "@/types/app";

interface NavbarProps {
  menuOpen: boolean;
  toggleMenu: () => void;
  closeMenu: () => void;
}

export function Navbar({ menuOpen, toggleMenu, closeMenu }: NavbarProps) {
  const { authed, activeRole, currentUser, isSponsor, sponsorCompany, setActiveRole, setLoginMode } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const profile = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const name = isSponsor ? sponsorCompany : [currentUser?.name.first_name, currentUser?.name.last_name].join(" ").trim();
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const roles = currentUser?.roles ?? [];

  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!profile.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function home() {
    closeMenu();
    if (!authed) setLoginMode("academic");
    navigate(!authed ? "/login" : isSponsor ? "/sponsor/apply" : getDefaultRouteForRole(activeRole));
  }

  return (
    <header className={authed ? "topbar" : "mb-8 flex"}>
      {authed && (
        <button className="menu-toggle" onClick={toggleMenu} aria-expanded={menuOpen}
          aria-controls="sidebar" aria-label={menuOpen ? "Close navigation" : "Open navigation"}>
          {menuOpen ? <X /> : <Menu />}
        </button>
      )}
      <button className="brand" onClick={home}>
        <span aria-hidden="true" className="brand-mark" />Convene
      </button>
      {authed && (
        <div className="profile" ref={profile}>
          <button ref={trigger} className="profile-button" aria-expanded={open} aria-controls="profile-panel"
            aria-label={"Profile · " + name + " · " + (isSponsor ? "Sponsor" : activeRole)}
            onClick={() => { closeMenu(); setOpen(!open); }}>
            {isSponsor ? "Sponsor" : activeRole}
            <span className="avatar">{initials}</span>
            <ChevronDown size={15} />
          </button>
          {open && (
            <div id="profile-panel" className="profile-panel">
              <strong>{name}</strong>
              {currentUser && <><span>{currentUser.email}</span><span>{currentUser.affiliation}</span></>}
              {roles.length > 1 && (
                <div className="role-list" role="group" aria-label="Switch role">
                  {roles.map(role => (
                    <button key={role} aria-pressed={activeRole === role} onClick={() => {
                      setActiveRole(role);
                      setOpen(false);
                      trigger.current?.focus();
                      navigate(getDefaultRouteForRole(role));
                    }}>
                      {role}{activeRole === role && <Check size={16} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
