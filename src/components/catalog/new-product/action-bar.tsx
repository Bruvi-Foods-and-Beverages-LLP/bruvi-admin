"use client";

import { Loader2, Trash2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { ProductStatus } from "@/types/catalog";

interface ActionBarProps {
  mode?: "create" | "edit";
  status?: ProductStatus;
  attention: string[];
  dirty: boolean;
  autosavedAt: string | null;
  isSubmitting: boolean;
  publishCount: number;
  primaryLabel?: string;
  onCancel: () => void;
  onSaveDraft?: () => void;
  onPublish: () => void;
  onArchive?: () => void;
  onRestore?: () => void;
}

/** Sticky full-bleed bottom action bar matching Figma 474:227529. */
export function ActionBar({
  mode = "create",
  status = "DRAFT",
  attention,
  dirty,
  autosavedAt,
  isSubmitting,
  publishCount,
  primaryLabel,
  onCancel,
  onSaveDraft,
  onPublish,
  onArchive,
  onRestore,
}: ActionBarProps) {
  const needsAttention = attention.length > 0;
  const isArchived = status === "ARCHIVED";

  const dotClass = isArchived
    ? "bg-text-muted"
    : dirty
      ? "bg-warning"
      : needsAttention
        ? "bg-error"
        : "bg-success";

  return (
    <div className="sticky -bottom-5 md:-bottom-6 z-20 -mx-4 md:-mx-5 -mb-5 md:-mb-6 mt-8 bg-surface border-t border-border px-4 sm:px-8 min-h-[72px] py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-raised">
      <div className="flex items-center gap-2 min-w-0 flex-wrap" role="status" aria-live="polite">
        <span className={cn("h-2 w-2 shrink-0 rounded-full transition-colors", dotClass)} />
        <span className="text-label text-text">
          {isArchived
            ? "Archived"
            : dirty
              ? "Unsaved changes"
              : needsAttention
                ? `${attention.length} item${attention.length > 1 ? "s" : ""} need${attention.length === 1 ? "s" : ""} attention · ${attention[0]}`
                : "All required details are filled in"}
        </span>
        {!isArchived && (
          <span className="text-body-s text-text-secondary">
            {mode === "create" && autosavedAt
              ? `· Draft autosaved ${autosavedAt}`
              : needsAttention && dirty
                ? `· ${attention.length} required`
                : !dirty
                  ? "· No changes yet"
                  : ""}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
        {mode === "edit" && onArchive && !isArchived && (
          <button
            type="button"
            onClick={onArchive}
            disabled={isSubmitting}
            className="h-12 px-5 rounded-[12px] border border-error/30 bg-surface text-label-button text-error hover:bg-error-surface transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            <span>Archive</span>
          </button>
        )}

        {isArchived && onRestore && (
          <button
            type="button"
            onClick={onRestore}
            disabled={isSubmitting}
            className="h-12 px-5 rounded-[12px] border border-border-strong bg-surface text-label-button text-text hover:bg-background-subtle transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restore product</span>
          </button>
        )}

        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="h-12 px-5 rounded-[12px] bg-transparent text-label-button text-text-secondary hover:text-text hover:bg-background-subtle transition-colors cursor-pointer disabled:opacity-50"
        >
          Cancel
        </button>

        {!isArchived && onSaveDraft && (
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={isSubmitting}
            className="h-12 px-5 rounded-[12px] border border-border-strong bg-surface text-label-button text-text hover:bg-background-subtle transition-colors cursor-pointer disabled:opacity-50"
          >
            {status === "ACTIVE" ? "Unpublish" : "Save draft"}
          </button>
        )}

        {!isArchived && (
          <button
            type="button"
            onClick={onPublish}
            disabled={isSubmitting}
            className="h-12 px-6 rounded-[12px] bg-primary hover:bg-primary-pressed text-label-button text-on-primary transition-colors cursor-pointer inline-flex items-center gap-2 disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving…</span>
              </>
            ) : (
              <span>
                {primaryLabel ??
                  (mode === "edit"
                    ? "Save changes"
                    : `Publish to ${publishCount} store${publishCount === 1 ? "" : "s"}`)}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
