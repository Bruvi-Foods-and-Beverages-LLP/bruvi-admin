"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Camera,
  Clock,
  Droplet,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, FormInput, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";
import {
  formatTimeSeconds,
  type NewRecipeDraft,
  type RecipeIngredientRow,
  type RecipeMethodStep,
} from "./types";

interface StepMethodTrainingProps {
  draft: NewRecipeDraft;
  activeSizeId: string;
  onChange: (updater: (prev: NewRecipeDraft) => NewRecipeDraft) => void;
}

const TARGET_SECONDS = 90;

export function StepMethodTraining({
  draft,
  activeSizeId,
  onChange,
}: StepMethodTrainingProps) {
  const activeSize =
    draft.sizes.find((s) => s.id === activeSizeId) ??
    draft.sizes.find((s) => s.enabled) ??
    draft.sizes[0];

  const sizeIngredients: RecipeIngredientRow[] =
    draft.ingredientsBySize[activeSize.id] ?? [];
  const steps: RecipeMethodStep[] = draft.methodBySize[activeSize.id] ?? [];
  const [editingStepId, setEditingStepId] = React.useState<string | null>(
    steps[steps.length - 1]?.id ?? null
  );

  const videoInputRef = React.useRef<HTMLInputElement | null>(null);
  const mistakeInputRef = React.useRef<HTMLInputElement | null>(null);

  const totalSeconds = steps.reduce((sum, s) => sum + s.timeSeconds, 0);
  const diffSeconds = TARGET_SECONDS - totalSeconds;
  const progressPercent = Math.min(100, Math.round((totalSeconds / TARGET_SECONDS) * 100));

  const updateSteps = (updater: (prevSteps: RecipeMethodStep[]) => RecipeMethodStep[]) => {
    onChange((prev) => ({
      ...prev,
      methodBySize: {
        ...prev.methodBySize,
        [activeSize.id]: updater(prev.methodBySize[activeSize.id] ?? []),
      },
    }));
  };

  const handleAddStep = () => {
    const newId = `step_${Date.now()}`;
    const nextStep: RecipeMethodStep = {
      id: newId,
      title: "New preparation step",
      instruction: "",
      timeSeconds: 15,
      usesBinding: "",
      station: "Bar",
    };
    updateSteps((prev) => [...prev, nextStep]);
    setEditingStepId(newId);
  };

  const handleUpdateStep = (id: string, patch: Partial<RecipeMethodStep>) => {
    updateSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleUsesChange = (stepId: string, ingredientId: string) => {
    const ing = sizeIngredients.find((r) => r.id === ingredientId);
    if (!ing) {
      handleUpdateStep(stepId, { usesBinding: "", ingredientLabel: undefined });
      return;
    }
    const shortName = ing.name.split(" (")[0].split(",")[0];
    handleUpdateStep(stepId, {
      usesBinding: ing.id,
      ingredientLabel: `${shortName} ${ing.qty} ${ing.unit}`,
    });
  };

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    updateSteps((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleRemoveStep = (id: string) => {
    updateSteps((prev) => prev.filter((s) => s.id !== id));
    if (editingStepId === id) setEditingStepId(null);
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
      {/* Left Column: Method Card */}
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
            const isEditing = editingStepId === step.id;
            const stepNum = String(index + 1).padStart(2, "0");

            if (isEditing) {
              return (
                <div
                  key={step.id}
                  className="bg-surface-brand/25 p-5 sm:p-6 flex flex-col gap-4 border-l-2 border-l-primary"
                >
                  <div className="flex items-start gap-3">
                    <GripVertical className="h-4 w-4 text-text-muted mt-3 shrink-0" />
                    <span className="text-label text-text-muted mt-2.5 shrink-0 tnum">
                      {stepNum}
                    </span>

                    <div className="flex-1 flex flex-col gap-4 min-w-0">
                      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_110px] gap-3">
                        <FormField label="Step" htmlFor={`step-title-${step.id}`}>
                          <FormInput
                            id={`step-title-${step.id}`}
                            value={step.title}
                            onChange={(e) =>
                              handleUpdateStep(step.id, { title: e.target.value })
                            }
                          />
                        </FormField>

                        <FormField label="Time" htmlFor={`step-time-${step.id}`}>
                          <FormInput
                            id={`step-time-${step.id}`}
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

                      <FormField label="How to do it" htmlFor={`step-inst-${step.id}`}>
                        <FormTextarea
                          id={`step-inst-${step.id}`}
                          value={step.instruction}
                          onChange={(e) =>
                            handleUpdateStep(step.id, { instruction: e.target.value })
                          }
                        />
                      </FormField>

                      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_140px] gap-3">
                        <FormField label="Uses" htmlFor={`step-uses-${step.id}`}>
                          <FormSelect
                            id={`step-uses-${step.id}`}
                            value={step.usesBinding ?? ""}
                            onChange={(e) => handleUsesChange(step.id, e.target.value)}
                          >
                            <option value="">None</option>
                            {sizeIngredients.map((ing) => (
                              <option key={ing.id} value={ing.id}>
                                {ing.name} · {ing.qty} {ing.unit}
                                {ing.scalesWith !== "Fixed"
                                  ? ` at Regular ${ing.scalesWith.toLowerCase()}`
                                  : ""}
                              </option>
                            ))}
                          </FormSelect>
                        </FormField>

                        <FormField label="Station" htmlFor={`step-station-${step.id}`}>
                          <FormSelect
                            id={`step-station-${step.id}`}
                            value={step.station}
                            onChange={(e) =>
                              handleUpdateStep(step.id, { station: e.target.value })
                            }
                          >
                            <option value="Bar">Bar</option>
                            <option value="Cold Bar">Cold Bar</option>
                            <option value="Kitchen">Kitchen</option>
                          </FormSelect>
                        </FormField>
                      </div>

                      {/* Common mistake callout */}
                      <div className="rounded-[12px] border border-border bg-surface p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                            <span className="text-label text-text">Common mistake</span>
                            <input
                              type="text"
                              value={step.commonMistake ?? ""}
                              onChange={(e) =>
                                handleUpdateStep(step.id, { commonMistake: e.target.value })
                              }
                              placeholder="Describe what to avoid..."
                              className="text-caption text-text-secondary bg-transparent outline-none w-full"
                            />
                          </div>
                        </div>

                        <input
                          ref={mistakeInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              handleUpdateStep(step.id, {
                                mistakePhotoUrl: URL.createObjectURL(f),
                              });
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="workspace"
                          size="compact"
                          onClick={() => mistakeInputRef.current?.click()}
                          className="gap-1.5 shrink-0"
                        >
                          <Camera className="h-4 w-4" />
                          <span>{step.mistakePhotoUrl ? "Photo added" : "Add photo"}</span>
                        </Button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-3">
                          <Button
                            type="button"
                            variant="default"
                            size="compact"
                            onClick={() => setEditingStepId(null)}
                          >
                            Done
                          </Button>
                          <button
                            type="button"
                            onClick={() => handleRemoveStep(step.id)}
                            className="inline-flex items-center gap-1.5 text-label text-text hover:text-error transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span>Remove step</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveStep(index, -1)}
                            aria-label="Move step up"
                            className="p-1.5 rounded-[8px] border border-border bg-surface text-text-muted hover:text-text disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === steps.length - 1}
                            onClick={() => handleMoveStep(index, 1)}
                            aria-label="Move step down"
                            className="p-1.5 rounded-[8px] border border-border bg-surface text-text-muted hover:text-text disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={step.id}
                className="p-5 sm:px-6 flex items-start justify-between gap-4 hover:bg-background-subtle/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <GripVertical className="h-4 w-4 text-text-muted mt-1 shrink-0" />
                  <span className="text-label text-text-muted mt-0.5 shrink-0 tnum">
                    {stepNum}
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-label text-text">{step.title}</span>
                    <p className="text-body-s text-text-secondary">{step.instruction}</p>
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

      {/* Right Column */}
      <div className="flex flex-col gap-6">
        {/* Hands-on time Card */}
        <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-body-s text-text-secondary">Hands-on time</span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-price-l text-text tnum">
                {formatTimeSeconds(totalSeconds)}
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-3 py-1 text-caption-bold tnum",
                  diffSeconds >= 0
                    ? "bg-success-surface text-success"
                    : "bg-warning-surface text-warning"
                )}
              >
                {diffSeconds >= 0
                  ? `${diffSeconds} s under target`
                  : `${Math.abs(diffSeconds)} s over target`}
              </span>
            </div>
          </div>

          <div className="h-1.5 w-full rounded-full bg-background-subtle overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <p className="text-caption text-text-muted">
            The 4 min drip is not hands-on: baristas build the cup while it runs.
          </p>
        </section>

        {/* On the KDS Live Ticket Preview */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-title text-text">On the KDS</h3>
            <span className="text-caption text-text-muted">
              Less sweet, {activeSize.name}
            </span>
          </div>

          <div className="rounded-[16px] bg-surface-inverse text-white p-5 shadow-raised flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/15">
              <div>
                <div className="text-label text-white">
                  {draft.name.split(" · ")[0] || "New Recipe"} ·{" "}
                  {activeSize.name[0]} · {draft.servedIced ? "Iced" : "Hot"}
                </div>
                <div className="text-caption text-text-inverse-secondary mt-0.5">
                  Less sweet · Regular ice
                </div>
              </div>
              <span className="text-label text-white tnum">#A-214</span>
            </div>

            <ol className="flex flex-col gap-2 text-body-s">
              {steps.map((s, idx) => {
                const boundIng = sizeIngredients.find((r) => r.id === s.usesBinding);
                const isSweetnessModified = boundIng?.scalesWith === "Sweetness";
                const kdsLabel = isSweetnessModified && boundIng
                  ? `${boundIng.name.split(" (")[0]} ${Math.round(boundIng.qty * 0.67)} ${boundIng.unit}`
                  : s.ingredientLabel || s.title;

                return (
                  <li
                    key={s.id}
                    className={cn(
                      "flex items-baseline gap-3",
                      isSweetnessModified ? "text-label text-white" : "text-body-s text-white/80"
                    )}
                  >
                    <span className="text-caption text-white/50 w-3 tnum">
                      {idx + 1}
                    </span>
                    <span>{kdsLabel}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          <p className="text-caption text-text-muted">
            Quantities follow the order&apos;s modifiers: &quot;Less sweet&quot; scales Sweetness-bound ingredients automatically.
          </p>
        </div>

        {/* Training Card */}
        <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
          <h3 className="text-title text-text">Training</h3>

          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-label text-text">Baristas confirm the method</span>
              <span className="text-caption text-text-muted">
                Each barista reads the steps before their first make of this drink.
              </span>
            </div>
            <Switch
              checked={draft.baristasConfirmMethod}
              onCheckedChange={(v) =>
                onChange((prev) => ({ ...prev, baristasConfirmMethod: v }))
              }
              aria-label="Baristas confirm the method"
            />
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-label text-text">Training video</span>
              <span className="text-caption text-text-muted truncate">
                {draft.trainingVideoName || "Optional · up to 60 s, shown on the staff app"}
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
                  onChange((prev) => ({ ...prev, trainingVideoName: f.name }));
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
              <span>Upload</span>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
