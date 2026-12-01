"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField, FormSelect } from "@/components/ui/form-field";
import { cn } from "@/lib/utils/cn";

export interface ArchiveRecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmArchive: (payload: { reason: string; archivePrepRecipe: boolean }) => void;
  recipeName: string;
  recipeCode: string;
  soldYesterday?: number;
  liveStoresCount?: number;
  grossMarginPercent?: number;
  targetMarginPercent?: number;
  stockSummary?: string;
  prepRecipeName?: string;
}

const ARCHIVE_REASONS = [
  "Margin below target",
  "Seasonal menu rotation",
  "Low customer demand",
  "Ingredient discontinued",
];

/**
 * A031.4 Archive Recipe Modal (Figma node 813:38814)
 */
export function ArchiveRecipeModal({
  isOpen,
  onClose,
  onConfirmArchive,
  recipeName,
  recipeCode,
  soldYesterday = 31,
  liveStoresCount = 12,
  grossMarginPercent = 66.0,
  targetMarginPercent = 75,
  stockSummary = "4.2 kg · Supply notified",
  prepRecipeName = "Paneer tikka filling",
}: ArchiveRecipeModalProps) {
  const [reason, setReason] = React.useState(ARCHIVE_REASONS[0]);
  const [archivePrep, setArchivePrep] = React.useState(true);

  if (!isOpen) return null;

  const isMarginBelowTarget = grossMarginPercent < targetMarginPercent;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/45 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="archive-recipe-title"
    >
      <Card variant="modal" className="max-w-[520px] p-6 sm:p-7 flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <span className="text-overline text-text-muted">
            {recipeName} · {recipeCode}
          </span>
          <h2 id="archive-recipe-title" className="text-heading-m text-text">
            Archive this recipe?
          </h2>
          <p className="text-body-s text-text-secondary">
            It comes off the menu in all {liveStoresCount} stores at closing tonight. Past orders, costing and versions stay in reports, and you can restore it from Archived.
          </p>
        </div>

        {/* Impact Summary Card */}
        <div className="rounded-[12px] border border-border bg-background-subtle/70 divide-y divide-border">
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">Sold yesterday</span>
            <span className="text-label text-text tnum">
              {soldYesterday} across {liveStoresCount} stores
            </span>
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">Gross margin</span>
            <span
              className={cn(
                "text-label tnum",
                isMarginBelowTarget ? "text-warning" : "text-success"
              )}
            >
              {grossMarginPercent.toFixed(1)}% ·{" "}
              {isMarginBelowTarget
                ? `below ${targetMarginPercent}%`
                : `above ${targetMarginPercent}%`}
            </span>
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">Store stock</span>
            <span className="text-label text-text tnum">{stockSummary}</span>
          </div>
        </div>

        <FormField label="Reason" htmlFor="archive-reason">
          <FormSelect
            id="archive-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          >
            {ARCHIVE_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </FormSelect>
        </FormField>

        {prepRecipeName && (
          <Checkbox
            checked={archivePrep}
            onCheckedChange={(v) => setArchivePrep(Boolean(v))}
            title={`Also archive "${prepRecipeName}"`}
            description="Prep recipe used only by this item"
          />
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="compact"
            onClick={() =>
              onConfirmArchive({ reason, archivePrepRecipe: archivePrep })
            }
          >
            Archive recipe
          </Button>
        </div>
      </Card>
    </div>
  );
}
