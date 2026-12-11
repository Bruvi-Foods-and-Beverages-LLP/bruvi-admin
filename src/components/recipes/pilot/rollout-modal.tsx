"use client";

import * as React from "react";
import { Info, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";
import type { PilotResultsState } from "./types";

interface RolloutModalProps {
  isOpen: boolean;
  state: PilotResultsState;
  onClose: () => void;
  onConfirmRollout: (notifyBaristas: boolean) => void;
  /** Active baristas across every store, i.e. who the push reaches; null while unknown. */
  baristasCount?: number | null;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

/**
 * A033.2 Roll Out to All Stores Modal (Figma node 813:40081)
 */
export function RolloutModal(props: RolloutModalProps) {
  // Mounted only while open, so the toggle starts on each time.
  if (!props.isOpen) return null;
  return <RolloutDialog {...props} />;
}

function RolloutDialog({
  state,
  onClose,
  onConfirmRollout,
  baristasCount = null,
  isSubmitting = false,
  errorMessage = null,
}: RolloutModalProps) {
  const [notifyBaristas, setNotifyBaristas] = React.useState(true);

  return (
    <SlideOverDrawer
      open
      onClose={isSubmitting ? () => {} : onClose}
      overline={state.recipeName}
      title={<>Roll v{state.pilotVersion} out to all {state.totalStoresCount} stores?</>}
      subtitle={
        <>
          v{state.pilotVersion} goes live in all {state.totalStoresCount} stores as soon as you confirm
          {state.baseVersion
            ? `. v${state.baseVersion} is retired and kept in the version history.`
            : "."}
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
            variant="default"
            size="compact"
            onClick={() => onConfirmRollout(notifyBaristas)}
            disabled={isSubmitting}
            className="gap-1.5"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Roll out v{state.pilotVersion}
          </Button>
        </>
      }
    >

      {/* Changes & Cost/Margin Summary */}
      <div className="rounded-[12px] border border-border bg-background-subtle/70 divide-y divide-border">
        {state.rolloutChanges.map((item) => (
          <div
            key={item.id}
            className="px-4 py-3 flex items-center justify-between gap-4"
          >
            <span className="text-body-s text-text-secondary">{item.label}</span>
            <span
              className={cn(
                "text-label tnum",
                item.highlight ? "text-success" : "text-text"
              )}
            >
              {item.value}
            </span>
          </div>
        ))}
      </div>

      <div className="rounded-[12px] bg-info-surface/70 border border-info/20 px-4 py-3 flex items-start gap-2.5">
        <Info className="h-4 w-4 text-info shrink-0 mt-0.5" />
        <span className="flex flex-col gap-0.5">
          <span className="text-caption-bold text-text">KDS and staff app will show the new steps</span>
          <span className="text-caption text-text-secondary">
            Every store makes v{state.pilotVersion} as soon as you confirm.
          </span>
        </span>
      </div>

      <div className="flex items-center justify-between gap-4">
        <span className="flex min-w-0 flex-col">
          <span className="text-label text-text">Notify baristas now</span>
          <span className="text-caption text-text-muted">
            {baristasCount === null
              ? "Push to the baristas in every store"
              : baristasCount === 0
                ? "No baristas are assigned to a store yet"
                : `Push to ${baristasCount} barista${baristasCount === 1 ? "" : "s"}`}
          </span>
        </span>
        <Switch
          checked={notifyBaristas}
          onCheckedChange={setNotifyBaristas}
          disabled={isSubmitting}
          aria-label="Notify baristas now"
        />
      </div>

      {errorMessage && (
        <p className="text-body-s text-error" role="alert">
          {errorMessage}
        </p>
      )}
    </SlideOverDrawer>
  );
}
