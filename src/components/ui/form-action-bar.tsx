"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface FormActionBarProps {
  attentionFields: string[];
  onCancel: () => void;
  onSubmit: () => void;
  submitLabel: string;
  submittingLabel?: string;
  cancelLabel?: string;
  isSubmitting?: boolean;
  validMessage?: string;
  className?: string;
}

/**
 * Global sticky bottom form action bar matching Figma 474:223219.
 * Bleeds edge-to-edge inside DashboardLayout <main> (px-4 md:px-5, py-5 md:py-6).
 */
export function FormActionBar({
  attentionFields,
  onCancel,
  onSubmit,
  submitLabel,
  submittingLabel,
  cancelLabel = "Cancel",
  isSubmitting = false,
  validMessage = "All fields valid and verified.",
  className,
}: FormActionBarProps) {
  const hasAttention = attentionFields.length > 0;

  return (
    <div
      className={cn(
        "sticky -bottom-5 md:-bottom-6 z-20 -mx-4 md:-mx-5 -mb-5 md:-mb-6 mt-8 bg-surface border-t border-border px-4 sm:px-8 pt-[17px] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
        className,
      )}
    >
      {/* Left: Validation Status (Figma 474:223220) */}
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={cn(
            "h-2 w-2 rounded-full shrink-0 transition-colors",
            hasAttention ? "bg-error" : "bg-success",
          )}
        />
        <span className="text-body-s text-text-secondary truncate">
          {hasAttention
            ? `${attentionFields.length} field${attentionFields.length > 1 ? "s" : ""} need${attentionFields.length === 1 ? "s" : ""} attention · ${attentionFields[0]}`
            : validMessage}
        </span>
      </div>

      {/* Right: Cancel + Primary Submit (Figma 474:223223) */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="h-9 px-[17.5px] rounded-[12px] border-[1.5px] border-border-input bg-surface text-label text-text hover:bg-background-subtle transition-colors cursor-pointer disabled:opacity-50"
        >
          {cancelLabel}
        </button>

        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="h-9 px-5 rounded-[12px] bg-primary hover:bg-primary-pressed text-label text-on-primary transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{submittingLabel || submitLabel}</span>
            </>
          ) : (
            <span>{submitLabel}</span>
          )}
        </button>
      </div>
    </div>
  );
}
