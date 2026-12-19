import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Dialog } from "./Dialog";

export function LogoutDialog({ onDismiss, afterLogout }: { onDismiss: () => void; afterLogout?: () => void }) {
  const { logout, error } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    if (await logout()) {
      afterLogout?.();
      navigate("/login", { replace: true });
    } else setBusy(false);
  }

  return (
    <Dialog title="Log out?" size="compact" onDismiss={onDismiss} busy={busy}>
      <p>{afterLogout ? "Creating a user will log you out. Continue?" : "Are you sure you want to log out of Convene?"}</p>
      {error && <p role="alert">{error}</p>}
      <footer>
        <button className="action" disabled={busy} onClick={onDismiss}>Cancel</button>
        <button className="action danger" disabled={busy} onClick={confirm}>{busy ? "Logging out…" : "Log out"}</button>
      </footer>
    </Dialog>
  );
}
