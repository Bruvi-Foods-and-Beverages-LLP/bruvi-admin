"use client";

import * as React from "react";
import { Info, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import type { DraftChangeEntry, RecipeEditDraftState } from "./types";

interface DiscardDraftModalProps {
  isOpen: boolean;
  state: RecipeEditDraftState;
  changes: DraftChangeEntry[];
  onKeepEditing: () => void;
  onConfirmDiscard: () => void;
}

/**
 * A031.3 Discard Draft Modal (Figma node 813:38028)
 * Summarizes all uncommitted ingredient & method changes and notifies the draft owner on discard.
 */
export function DiscardDraftModal({
  isOpen,
  state,
  changes,
  onKeepEditing,
  onConfirmDiscard,
}: DiscardDraftModalProps) {
  if (!isOpen) return null;

  return (
    <SlideOverDrawer
      open
      onClose={onKeepEditing}
      overline={state.recipeName}
      title={<>Discard the v{state.draftVersion} draft?</>}
      subtitle={
        <>
          Its {changes.length} {changes.length === 1 ? "change is" : "changes are"} deleted{state.liveVersion ? ` and v${state.liveVersion} stays live in ${state.liveStoresCount} store${state.liveStoresCount === 1 ? "" : "s"}` : ""}. A discarded draft cannot be brought back.
        </>
      }
      widthClassName="max-w-[520px]"
      footer={
        <>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onKeepEditing}
          >
            Keep editing
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="compact"
            onClick={onConfirmDiscard}
            className="gap-1.5"
          >
            <Trash2 className="h-4 w-4" />
            <span>Discard draft</span>
          </Button>
        </>
      }
    >

      {/* Changes Summary List */}
      {changes.length > 0 && (
        <div className="rounded-[12px] border border-border bg-background-subtle/70 divide-y divide-border">
          {changes.map((ch) => (
            <div
              key={ch.id}
              className="px-4 py-3 flex items-center justify-between gap-4"
            >
              <span className="text-body-s text-text-secondary">{ch.label}</span>
              <span className="text-label text-text tnum">{ch.diffText}</span>
            </div>
          ))}
        </div>
      )}

      {/* Owner Notification Banner */}
      <div className="rounded-[12px] bg-info-surface/70 border border-info/20 px-4 py-3 flex items-start gap-2.5">
        <Info className="h-4 w-4 text-info shrink-0 mt-0.5" />
        <div className="flex flex-col">
          <span className="text-label text-text">
            {state.startedBy} started this draft
          </span>
          <span className="text-caption text-text-muted">
            The draft and its sign-offs are deleted. The live version is not affected.
          </span>
        </div>
      </div>
    </SlideOverDrawer>
  );
}
