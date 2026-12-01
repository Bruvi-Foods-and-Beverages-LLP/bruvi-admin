"use client";

import * as React from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";
import type { PilotResultsState } from "./types";

interface RolloutModalProps {
  isOpen: boolean;
  state: PilotResultsState;
  onClose: () => void;
  onConfirmRollout: (notifyBaristas: boolean) => void;
}

/**
 * A033.2 Roll Out to All Stores Modal (Figma node 813:40081)
 */
export function RolloutModal({
  isOpen,
  state,
  onClose,
  onConfirmRollout,
}: RolloutModalProps) {
  const [notifyBaristas, setNotifyBaristas] = React.useState(true);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/45 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rollout-modal-title"
    >
      <Card variant="modal" className="max-w-[520px] p-6 sm:p-7 flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <span className="text-overline text-text-muted">{state.recipeName}</span>
          <h2 id="rollout-modal-title" className="text-heading-m text-text">
            Roll v{state.pilotVersion} out to all {state.totalStoresCount} stores?
          </h2>
          <p className="text-body-s text-text-secondary">
            v{state.pilotVersion} replaces v{state.baseVersion} in the other{" "}
            {state.rolloutStoresCount} stores from {state.rolloutDateLabel} at opening. v
            {state.baseVersion} is retired and kept in the version history.
          </p>
        </div>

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

        {/* Barista Confirmation Notice */}
        <div className="rounded-[12px] bg-info-surface/70 border border-info/20 px-4 py-3 flex items-start gap-2.5">
          <Info className="h-4 w-4 text-info shrink-0 mt-0.5" />
          <div className="flex flex-col">
            <span className="text-label text-text tnum">
              {state.baristasToConfirm} baristas confirm step 2 before their first make
            </span>
            <span className="text-caption text-text-muted">
              The KDS shows the new amount; the staff app asks for a tap to confirm.
            </span>
          </div>
        </div>

        {/* Notify Toggle */}
        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex flex-col">
            <span className="text-label text-text">Notify baristas now</span>
            <span className="text-caption text-text-muted tnum">
              Push to {state.baristasToConfirm} baristas, reminder {state.rolloutDateLabel} 6:00 am
            </span>
          </div>
          <Switch
            checked={notifyBaristas}
            onCheckedChange={setNotifyBaristas}
            aria-label="Notify baristas now"
          />
        </div>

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
            onClick={() => onConfirmRollout(notifyBaristas)}
          >
            Roll out v{state.pilotVersion}
          </Button>
        </div>
      </Card>
    </div>
  );
}
