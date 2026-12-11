"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { cn } from "@/lib/utils/cn";

export interface ArchiveRecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmArchive: () => void;
  recipeName: string;
  recipeCode: string;
  liveStoresCount: number;
  grossMarginPercent: number | null;
  targetMarginPercent: number;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

/**
 * A031.4 Archive Recipe Modal (Figma node 813:38814)
 */
export function ArchiveRecipeModal({
  isOpen,
  onClose,
  onConfirmArchive,
  recipeName,
  recipeCode,
  liveStoresCount,
  grossMarginPercent,
  targetMarginPercent,
  isSubmitting = false,
  errorMessage,
}: ArchiveRecipeModalProps) {
  if (!isOpen) return null;

  const isMarginBelowTarget =
    grossMarginPercent !== null && grossMarginPercent < targetMarginPercent;

  return (
    <SlideOverDrawer
      open
      onClose={isSubmitting ? () => {} : onClose}
      overline={<>{recipeName} · {recipeCode}</>}
      title={<>Archive this recipe?</>}
      subtitle={
        <>
          {liveStoresCount > 0
            ? `It is live in ${liveStoresCount} store${liveStoresCount === 1 ? "" : "s"}. `
            : ""}
          Archiving hides it from the recipe list. Past orders, costing and versions stay in reports.
        </>
      }
      widthClassName="max-w-[520px]"
      footer={
        <>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="compact"
            onClick={onConfirmArchive}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Archiving…" : "Archive recipe"}
          </Button>
        </>
      }
    >

      {/* Impact Summary Card */}
      <div className="rounded-[12px] border border-border bg-background-subtle/70 divide-y divide-border">
        <div className="px-4 py-3 flex items-center justify-between gap-4">
          <span className="text-body-s text-text-secondary">Gross margin</span>
          <span
            className={cn(
              "text-label tnum",
              isMarginBelowTarget ? "text-warning" : "text-success"
            )}
          >
            {grossMarginPercent === null
              ? "Not costed"
              : `${grossMarginPercent.toFixed(1)}% · ${
                  isMarginBelowTarget ? "below" : "at or above"
                } ${targetMarginPercent}%`}
          </span>
        </div>

      </div>

      {errorMessage && (
        <p className="text-body-s text-error" role="alert">
          {errorMessage}
        </p>
      )}
    </SlideOverDrawer>
  );
}
