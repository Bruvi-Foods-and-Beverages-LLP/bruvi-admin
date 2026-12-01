"use client";

import * as React from "react";
import { Clock, Droplet, GripVertical, Pencil, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, FormInput, FormTextarea } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { formatTimeSeconds } from "@/components/recipes/new/types";
import { cn } from "@/lib/utils/cn";
import {
  isEditMethodChanged,
  type EditDraftMethodStep,
  type RecipeEditDraftState,
} from "./types";

interface EditMethodTabProps {
  state: RecipeEditDraftState;
  activeSizeId: string;
  onChange: (updater: (prev: RecipeEditDraftState) => RecipeEditDraftState) => void;
}

const TARGET_SECONDS = 90;

/**
 * A031.2 Edit Draft — Method & Training (Figma node 813:37472).
 */
export function EditMethodTab({
  state,
  activeSizeId,
  onChange,
}: EditMethodTabProps) {
  const activeSize =
    state.sizes.find((s) => s.id === activeSizeId) ?? state.sizes[0];
  const steps = state.methodBySize[activeSize.id] ?? [];
  const [editingStepId, setEditingStepId] = React.useState<string | null>(
    steps.find((s) => isEditMethodChanged(s))?.id ?? steps[1]?.id ?? null
  );

  const videoInputRef = React.useRef<HTMLInputElement | null>(null);
  const totalSeconds = steps.reduce((sum, s) => sum + s.timeSeconds, 0);

  const updateSteps = (
    updater: (prev: EditDraftMethodStep[]) => EditDraftMethodStep[]
  ) => {
    onChange((prev) => ({
      ...prev,
      autosavedAt: "just now",
      methodBySize: {
        ...prev.methodBySize,
        [activeSize.id]: updater(prev.methodBySize[activeSize.id] ?? []),
      },
    }));
  };

  const handleUpdateStep = (
    stepId: string,
    patch: Partial<EditDraftMethodStep>
  ) => {
    updateSteps((prev) =>
      prev.map((s) => (s.id === stepId ? { ...s, ...patch } : s))
    );
  };

  const handleAddStep = () => {
    const newId = `edm_${Date.now()}`;
    updateSteps((prev) => [
      ...prev,
      {
        id: newId,
        title: "New step",
        instruction: "Pour 10 ml",
        timeSeconds: 10,
        station: "Bar",
        reconfirmRequired: true,
      },
    ]);
    setEditingStepId(newId);
  };

  const parseTimeInput = (val: string): number => {
    if (val.includes(":")) {
      const [m, s] = val.split(":").map((n) => parseInt(n, 10) || 0);
      return m * 60 + s;
    }
    return Math.max(0, parseInt(val, 10) || 0);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
      {/* Left: Diff-Aware Method Card */}
      <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
        <div className="p-6 pb-4 border-b border-border flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-title text-text">Method · {activeSize.name}</h2>
            <p className="text-body-s text-text-muted tnum">
              {steps.length} steps · {formatTimeSeconds(totalSeconds)} hands-on, target{" "}
              {formatTimeSeconds(TARGET_SECONDS)}
            </p>
          </div>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={handleAddStep}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Add step</span>
          </Button>
        </div>

        <div className="divide-y divide-border">
          {steps.map((step, index) => {
            const stepNum = String(index + 1).padStart(2, "0");
            const changed = isEditMethodChanged(step);
            const isEditing = editingStepId === step.id;

            if (isEditing) {
              return (
                <div
                  key={step.id}
                  className={cn(
                    "p-5 sm:p-6 flex flex-col gap-4 transition-colors",
                    changed ? "bg-warning-surface/55" : "bg-surface-brand/25"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <GripVertical className="h-4 w-4 text-text-muted mt-1 shrink-0" />
                    <span className="text-label text-text-muted mt-0.5 shrink-0 tnum">
                      {stepNum}
                    </span>

                    <div className="flex-1 flex flex-col gap-4 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-label text-text">{step.title}</span>
                        <div className="flex items-center gap-3">
                          {changed && (
                            <span className="text-caption-bold text-warning">
                              Changed
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingStepId(null)}
                            className="text-caption-bold text-primary hover:underline cursor-pointer"
                          >
                            Done
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_110px] gap-3">
                        <FormField
                          label="Amount shown to baristas"
                          htmlFor={`edit-step-inst-${step.id}`}
                        >
                          <FormInput
                            id={`edit-step-inst-${step.id}`}
                            value={step.instruction}
                            onChange={(e) =>
                              handleUpdateStep(step.id, {
                                instruction: e.target.value,
                                ingredientLabel: `${step.title} ${e.target.value.replace(/^Pour\s+/i, "")}`,
                              })
                            }
                            className="border-2 border-primary"
                          />
                        </FormField>

                        <FormField
                          label="Time"
                          htmlFor={`edit-step-time-${step.id}`}
                        >
                          <FormInput
                            id={`edit-step-time-${step.id}`}
                            value={formatTimeSeconds(step.timeSeconds)}
                            onChange={(e) =>
                              handleUpdateStep(step.id, {
                                timeSeconds: parseTimeInput(e.target.value),
                              })
                            }
                            className="tnum"
                          />
                        </FormField>
                      </div>

                      {step.baselineInstruction && (
                        <p className="text-caption text-text-muted">
                          Was &quot;{step.baselineInstruction}&quot; in v{state.liveVersion}. The KDS adjusts it for Less and Extra sweet.
                        </p>
                      )}

                      <div className="rounded-[12px] border border-border bg-surface px-4 py-3 flex items-center justify-between gap-4">
                        <div className="flex flex-col">
                          <span className="text-label text-text">
                            Baristas re-confirm this step
                          </span>
                          <span className="text-caption text-text-muted">
                            Shown once, before their next make of this drink
                          </span>
                        </div>
                        <Switch
                          checked={Boolean(step.reconfirmRequired)}
                          onCheckedChange={(v) =>
                            handleUpdateStep(step.id, { reconfirmRequired: v })
                          }
                          aria-label="Baristas re-confirm this step"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={step.id}
                className={cn(
                  "p-5 sm:px-6 flex items-start justify-between gap-4 transition-colors",
                  changed
                    ? "bg-warning-surface/55"
                    : "hover:bg-background-subtle/40"
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <GripVertical className="h-4 w-4 text-text-muted mt-1 shrink-0" />
                  <span className="text-label text-text-muted mt-0.5 shrink-0 tnum">
                    {stepNum}
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-label text-text">{step.title}</span>
                      {changed && (
                        <span className="text-caption-bold text-warning">
                          Changed
                        </span>
                      )}
                    </div>
                    <p className="text-body-s text-text-secondary">
                      {step.instruction}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {step.ingredientLabel && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-caption text-text-secondary">
                      <Droplet className="h-3.5 w-3.5 text-text-muted" />
                      <span>{step.ingredientLabel}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-caption text-text-muted tnum">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{formatTimeSeconds(step.timeSeconds)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingStepId(step.id)}
                    aria-label={`Edit ${step.title}`}
                    className="p-1.5 rounded-[8px] text-text-muted hover:text-text hover:bg-background-subtle transition-colors cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Right: On the KDS + Training note */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-title text-text">On the KDS</h3>
            <span className="text-caption text-text-muted">
              Regular sweet, {activeSize.name}
            </span>
          </div>

          <div className="rounded-[16px] bg-surface-inverse text-white p-5 shadow-raised flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/15">
              <div>
                <div className="text-label text-white">
                  {state.recipeName} · {activeSize.name[0]}
                </div>
                <div className="text-caption text-text-inverse-secondary mt-0.5">
                  Regular sweet · Regular ice
                </div>
              </div>
              <span className="text-label text-white tnum">#A-214</span>
            </div>

            <ol className="flex flex-col gap-2">
              {steps.map((s, idx) => {
                const changed = isEditMethodChanged(s);
                return (
                  <li
                    key={s.id}
                    className={cn(
                      "flex items-baseline gap-3",
                      changed ? "text-label text-white" : "text-body-s text-white/80"
                    )}
                  >
                    <span className="text-caption text-white/50 w-3 tnum">
                      {idx + 1}
                    </span>
                    <span>
                      {s.ingredientLabel || s.title}
                      {changed ? " · changed" : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
          <h3 className="text-title text-text">Training note</h3>

          <FormField
            label="Note shown with the change"
            htmlFor="training-change-note"
          >
            <FormTextarea
              id="training-change-note"
              value={state.trainingNote}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  autosavedAt: "just now",
                  trainingNote: e.target.value,
                }))
              }
              className="min-h-20"
            />
          </FormField>

          <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-label text-text">Training video</span>
              <span className="text-caption text-text-muted truncate">
                {state.trainingVideoLabel}
              </span>
            </div>
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  onChange((prev) => ({
                    ...prev,
                    autosavedAt: "just now",
                    trainingVideoLabel: `${f.name} · updated`,
                  }));
                }
              }}
            />
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => videoInputRef.current?.click()}
              className="gap-1.5 shrink-0"
            >
              <Upload className="h-4 w-4" />
              <span>Replace</span>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
