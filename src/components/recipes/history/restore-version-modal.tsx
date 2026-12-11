"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { FormField, FormInput } from "@/components/ui/form-field";
import type { RecipeVersionRecord } from "./types";

interface RestoreVersionModalProps {
  isOpen: boolean;
  recipeName: string;
  version: RecipeVersionRecord | null;
  liveVersionNumber: number | null;
  openDraftVersionNumber?: number | null;
  liveSizeLabels?: string[];
  nextDraftVersionNumber: number;
  onClose: () => void;
  onConfirmRestore: (version: RecipeVersionRecord, reason: string) => void;
}

/**
 * A035.2 Restore Version Modal (Figma node 813:44386)
 */
export function RestoreVersionModal(props: RestoreVersionModalProps) {
  // Mounted per opening (and per version), so the reason starts from the version picked.
  if (!props.isOpen || !props.version) return null;
  return <RestoreVersionDialog key={props.version.id} {...props} />;
}

function RestoreVersionDialog({
  isOpen,
  recipeName,
  version,
  liveVersionNumber,
  openDraftVersionNumber,
  liveSizeLabels = [],
  nextDraftVersionNumber,
  onClose,
  onConfirmRestore,
}: RestoreVersionModalProps) {
  const [reason, setReason] = React.useState(() => (version ? `Restore ${version.label}: ${version.summary}` : ""));

  if (!isOpen || !version) return null;

  const droppedSizes = liveSizeLabels.filter((l) => !version.sizeLabels.includes(l));

  return (
    <SlideOverDrawer
      open
      onClose={onClose}
      overline={recipeName}
      title={<>Restore {version.label} as a new draft?</>}
      subtitle={
        <>
          This opens {version.label} as the starting point for a new draft.
          {liveVersionNumber ? ` v${liveVersionNumber} stays live.` : ""}
          {openDraftVersionNumber
            ? ` Submitting it replaces the open v${openDraftVersionNumber} draft.`
            : ""}{" "}
          Nothing reaches stores until the new draft is approved and published.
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
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            disabled={!reason.trim()}
            onClick={() => onConfirmRestore(version, reason.trim())}
            className="gap-1.5"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Open as v{nextDraftVersionNumber} draft</span>
          </Button>
        </>
      }
    >

      {/* Snapshot Summary */}
      <div className="rounded-[12px] border border-border bg-background-subtle/70 divide-y divide-border">
        <div className="px-4 py-3 flex items-center justify-between gap-4">
          <span className="text-body-s text-text-secondary">
            Copied from {version.label}
          </span>
          <span className="text-label text-text">{version.summary}</span>
        </div>
        <div className="px-4 py-3 flex items-center justify-between gap-4">
          <span className="text-body-s text-text-secondary">Sizes</span>
          <span className="text-label text-text">
            {version.sizeLabels.length ? version.sizeLabels.join(", ") : "No sizes"}
          </span>
        </div>
        <div className="px-4 py-3 flex items-center justify-between gap-4">
          <span className="text-body-s text-text-secondary">
            Cost · {version.sizeLabel ?? "default size"}
          </span>
          <span className="text-label text-text tnum">
            {version.costInr !== null ? `₹${version.costInr.toFixed(2)}` : "Not costed"}
            {version.marginPercent !== null ? ` · margin ${version.marginPercent.toFixed(1)}%` : ""}
          </span>
        </div>
      </div>

      {droppedSizes.length > 0 && (
        <div className="rounded-[12px] bg-warning-surface/75 border border-warning/20 px-4 py-3 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <div className="flex flex-col">
            <span className="text-label text-text">
              {version.label} had no {droppedSizes.join(", ")} size
            </span>
            <span className="text-caption text-text-muted">
              The new draft starts without those quantities; add them before you submit, or they come off the menu.
            </span>
          </div>
        </div>
      )}

      <FormField
        label="Reason for the change"
        htmlFor="restore-reason-input"
      >
        <FormInput
          id="restore-reason-input"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </SlideOverDrawer>
  );
}
