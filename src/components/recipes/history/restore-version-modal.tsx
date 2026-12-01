"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormInput } from "@/components/ui/form-field";
import type { RecipeVersionRecord } from "./types";

interface RestoreVersionModalProps {
  isOpen: boolean;
  recipeName: string;
  version: RecipeVersionRecord | null;
  liveVersionNumber: number;
  openDraftVersionNumber?: number;
  nextDraftVersionNumber: number;
  onClose: () => void;
  onConfirmRestore: (version: RecipeVersionRecord, reason: string) => void;
}

/**
 * A035.2 Restore Version Modal (Figma node 813:44386)
 */
export function RestoreVersionModal({
  isOpen,
  recipeName,
  version,
  liveVersionNumber,
  openDraftVersionNumber,
  nextDraftVersionNumber,
  onClose,
  onConfirmRestore,
}: RestoreVersionModalProps) {
  const [reason, setReason] = React.useState(
    "Bring back the richer 35% cream; regulars at Indiranagar ask for it"
  );

  React.useEffect(() => {
    if (version) {
      setReason(
        `Restore ${version.label}: ${version.summary}`
      );
    }
  }, [version]);

  if (!isOpen || !version) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/45 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restore-version-title"
    >
      <Card variant="modal" className="max-w-[520px] p-6 sm:p-7 flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <span className="text-overline text-text-muted">{recipeName}</span>
          <h2 id="restore-version-title" className="text-heading-m text-text">
            Restore {version.label} as a new draft?
          </h2>
          <p className="text-body-s text-text-secondary">
            This copies {version.label} into a v{nextDraftVersionNumber} draft. v{liveVersionNumber} stays live
            {openDraftVersionNumber
              ? ` and the v${openDraftVersionNumber} draft is not touched`
              : ""}
            . Nothing reaches stores until v{nextDraftVersionNumber} is approved.
          </p>
        </div>

        {/* Snapshot Summary */}
        <div className="rounded-[12px] border border-border bg-background-subtle/70 divide-y divide-border">
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">
              Copied from {version.label}
            </span>
            <span className="text-label text-text tnum">7 ingredients · 4 steps</span>
          </div>
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">Sizes</span>
            <span className="text-label text-text">
              {version.hadJumbo ? "Regular, Large and Jumbo" : "Regular and Large"}
            </span>
          </div>
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">
              Cost · Large, today
            </span>
            <span className="text-label text-text tnum">
              ₹{version.largeCostInr.toFixed(2)} · margin {version.marginPercent.toFixed(1)}%
            </span>
          </div>
        </div>

        {!version.hadJumbo && (
          <div className="rounded-[12px] bg-warning-surface/75 border border-warning/20 px-4 py-3 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
            <div className="flex flex-col">
              <span className="text-label text-text">
                {version.label} had no Jumbo size
              </span>
              <span className="text-caption text-text-muted">
                v{nextDraftVersionNumber} starts without Jumbo quantities; add them before you submit, or Jumbo comes off the menu.
              </span>
            </div>
          </div>
        )}

        <FormField
          label={`Reason for v${nextDraftVersionNumber}`}
          htmlFor="restore-reason-input"
        >
          <FormInput
            id="restore-reason-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </FormField>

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
            variant="default"
            size="compact"
            onClick={() => onConfirmRestore(version, reason)}
            className="gap-1.5"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restore as v{nextDraftVersionNumber} draft</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
