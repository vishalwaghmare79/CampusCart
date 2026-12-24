import { useEffect, useId, useRef } from "react";
import { Button } from "./Button";

// Uses the native dialog, which traps focus, closes on Escape and returns focus afterwards.
export const Dialog = ({ open, title, onClose, children }) => {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-raised p-6 text-ink"
    >
      <h2 id={titleId} className="text-lg font-semibold">
        {title}
      </h2>
      {open && children}
    </dialog>
  );
};

export const ConfirmDialog = ({ open, title, children, confirmLabel, cancelLabel = "Go back", onConfirm, onClose }) => (
  <Dialog open={open} title={title} onClose={onClose}>
    <div className="mt-2 text-muted">{children}</div>
    <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <Button variant="secondary" onClick={onClose}>
        {cancelLabel}
      </Button>
      <Button
        variant="danger"
        onClick={() => {
          onClose();
          onConfirm();
        }}
      >
        {confirmLabel}
      </Button>
    </div>
  </Dialog>
);
