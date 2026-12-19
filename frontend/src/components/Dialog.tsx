import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

interface DialogProps {
  title: string;
  children: ReactNode;
  onDismiss: () => void;
  size?: "compact" | "regular" | "wide";
  busy?: boolean;
}

export function Dialog({ title, children, onDismiss, size = "regular", busy = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return createPortal(
    <dialog ref={ref} className="app-dialog" data-size={size} aria-labelledby={id}
      onCancel={event => {
        event.preventDefault();
        if (!busy) onDismiss();
      }}
      onClick={event => {
        if (event.target === event.currentTarget && !busy) onDismiss();
      }}>
      <div className="dialog-content">
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="dialog-close" aria-label="Close" onClick={onDismiss} disabled={busy}>
            <X size={18} />
          </button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
