"use client";

import * as React from "react";
import { FormCard } from "@/components/ui/form-card";
import { FormField, FormInput, FormTextarea } from "@/components/ui/form-field";
import type { DraftChangeEntry, RecipeEditDraftState } from "./types";

interface EditReasonTabProps {
  state: RecipeEditDraftState;
  changes: DraftChangeEntry[];
  onChange: (updater: (prev: RecipeEditDraftState) => RecipeEditDraftState) => void;
}

export function EditReasonTab({
  state,
  changes,
  onChange,
}: EditReasonTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
      <FormCard
        title="Reason for change"
        description="Recorded in the version history and shown to approvers before this draft goes live."
      >
        <div className="flex flex-col gap-5">
          <FormField label="Summary reason" htmlFor="reason-tab-summary" required>
            <FormInput
              id="reason-tab-summary"
              value={state.reasonForChange}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  autosavedAt: "just now",
                  reasonForChange: e.target.value,
                }))
              }
              placeholder="e.g. Customer feedback: too sweet"
            />
          </FormField>

          <FormField label="Barista training note" htmlFor="reason-tab-training">
            <FormTextarea
              id="reason-tab-training"
              value={state.trainingNote}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  autosavedAt: "just now",
                  trainingNote: e.target.value,
                }))
              }
              placeholder="Explain what baristas should watch for when this version rolls out..."
            />
          </FormField>
        </div>
      </FormCard>

      <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
        <div>
          <h3 className="text-title text-text">
            Changes in v{state.draftVersion}
          </h3>
          <p className="text-caption text-text-muted">
            Compared against v{state.liveVersion} live
          </p>
        </div>

        {changes.length === 0 ? (
          <p className="text-body-s text-text-muted">
            No ingredient or method changes recorded yet.
          </p>
        ) : (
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
      </section>
    </div>
  );
}
