"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface SlideOverDrawerProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Small caps line above the title, e.g. the recipe name. */
  overline?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onSubmit?: (e: React.FormEvent) => void;
  widthClassName?: string;
}

/**
 * Global right-side slide-over drawer matching Figma 474:229375.
 */
export function SlideOverDrawer({
  open,
  onClose,
  title,
  subtitle,
  overline,
  children,
  footer,
  onSubmit,
  widthClassName = "max-w-[420px]",
}: SlideOverDrawerProps) {
  const titleId = React.useId();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    const previousFocus = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;

  const content = (
    <>
      <div className="flex shrink-0 flex-col gap-1 border-b border-border px-4 pt-4 pb-[17px] sm:px-6 sm:pt-6">
        {overline && <span className="text-overline text-text-muted">{overline}</span>}
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className="min-w-0 break-words font-sans text-[20px] leading-[28px] font-extrabold text-text">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-[12px] text-text-secondary transition-colors hover:bg-background-subtle hover:text-text cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {subtitle && <p className="text-body-s text-text-secondary">{subtitle}</p>}
      </div>

      <div data-drawer-body className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
        <div className="flex min-w-0 flex-col gap-5 px-4 py-5 sm:p-6">{children}</div>
      </div>

      {footer && (
        <div data-drawer-footer className="flex max-h-[55dvh] shrink-0 flex-wrap items-center justify-end gap-2 overflow-y-auto overscroll-contain border-t border-border bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-[17px] sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
          {footer}
        </div>
      )}
    </>
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={cn(
        "fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full overflow-hidden border-0 bg-surface p-0 text-text shadow-overlay backdrop:bg-black/40 backdrop:backdrop-blur-xs",
        widthClassName,
      )}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex h-full min-h-0 min-w-0 flex-col border-l border-border">
        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex flex-1 flex-col min-h-0">
            {content}
          </form>
        ) : (
          content
        )}
      </div>
    </dialog>
  );
}
