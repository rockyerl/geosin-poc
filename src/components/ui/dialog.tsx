import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  className?: string;
  children: ReactNode;
}

// Native <dialog>: modal focus trap, Esc and focus return to the opener come from the platform.
// A child marked data-autofocus gets focus on open. React's autoFocus would run while the
// dialog is still closed, so the open happens in a layout effect and focus follows it.
export function Dialog({ open, onClose, labelledBy, className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      el.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && el.open) el.close();
  }, [open]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handle = () => onClose();
    el.addEventListener("close", handle);
    el.addEventListener("cancel", handle);
    return () => {
      el.removeEventListener("close", handle);
      el.removeEventListener("cancel", handle);
    };
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className={cn(
        "m-auto rounded-xl border border-border bg-popover p-0 text-popover-foreground shadow-elevation-3 backdrop:bg-background/70",
        className,
      )}
    >
      {open ? children : null}
    </dialog>
  );
}
