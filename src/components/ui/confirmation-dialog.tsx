"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "./button";

interface Props {
  title: string;
  description: string;
  confirmLabel: string;
  /** Shown on the confirm button while the action runs. */
  busyLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy: boolean;
  error?: string | null;
}

export function ConfirmationDialog({ title, description, confirmLabel, busyLabel = "Removing…", onConfirm, onCancel, busy, error }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    cancel.current?.focus();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[16px] border border-border bg-surface p-6 text-text shadow-overlay backdrop:bg-surface-inverse/40">
      <h2 id={titleId} className="font-sans text-[18px] leading-[26px] font-extrabold">{title}</h2>
      <p id={descriptionId} className="mt-2 text-body-s text-text-secondary">{description}</p>
      {error && <p role="alert" className="mt-3 text-body-s text-error">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button ref={cancel} variant="workspace" size="compact" disabled={busy} onClick={onCancel}>Cancel</Button>
        <Button variant="destructive" size="compact" disabled={busy} onClick={onConfirm}>
          {busy ? busyLabel : confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
