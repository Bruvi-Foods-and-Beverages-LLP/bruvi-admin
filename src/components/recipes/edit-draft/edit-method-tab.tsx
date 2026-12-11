"use client";

import * as React from "react";
import { Clock, Droplet, GripVertical, Pencil, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, FormInput, FormTextarea } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import {
  choicePhrase,
  formatQty,
  formatTimeSeconds,
  methodIngredients,
  parseTimeInput,
  shortIngredientName,
  sizeNameOf,
  stepIngredientIds,
  usesLabelAcrossSizes,
} from "@/components/recipes/new/types";
import { useScaleGroups } from "@/components/recipes/new/use-recipe-catalog";
import { StorageApi } from "@/lib/api/storage";
import { recipeApiError } from "@/lib/api/recipes";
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

const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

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

  const totalSeconds = steps.reduce((sum, s) => sum + s.timeSeconds, 0);
  const sizeName = sizeNameOf(activeSize.name);
  const rows = state.ingredientsBySize[activeSize.id] ?? [];
  // "Uses" with today's amounts in every size, as the new-recipe page shows it.
  const items = methodIngredients(state.sizes.filter((s) => s.enabled), state.ingredientsBySize);
  const usesLabelOf = (s: EditDraftMethodStep) =>
    usesLabelAcrossSizes(stepIngredientIds(s).filter((id) => items.some((i) => i.ingredientId === id)), items) ??
    s.ingredientLabel;
  const { groups } = useScaleGroups("");
  const videoInput = React.useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [videoError, setVideoError] = React.useState<string | null>(null);

  // The KDS ticket at each modifier's default choice ("Regular sweet · Regular ice").
  const boundGroups = groups.filter((g) => rows.some((r) => r.scalesWith === g.value));
  const defaultChoice = (g: (typeof groups)[number]) =>
    g.options.find((o) => o.isDefault) ?? g.options.find((o) => o.multiplier === 1) ?? g.options[0];
  const ticketChoices = boundGroups
    .map((g) => {
      const o = defaultChoice(g);
      return o?.ticket ?? "";
    })
    .filter(Boolean);
  const ticketLine = (s: EditDraftMethodStep) => {
    const used = rows.filter((r) => r.ingredientId && stepIngredientIds(s).includes(r.ingredientId));
    return used.length > 0
      ? used.map((r) => `${shortIngredientName(r.name)} ${formatQty(r.qty)} ${r.unit}`).join(", ")
      : s.ingredientLabel || s.title;
  };
  /** "The KDS adjusts it for Less and Extra sweet." when the step's ingredient follows a modifier. */
  const adjustsNote = (s: EditDraftMethodStep) => {
    const used = rows.filter((r) => r.ingredientId && stepIngredientIds(s).includes(r.ingredientId));
    const group = groups.find((g) => used.some((r) => r.scalesWith === g.value));
    if (!group) return "";
    const def = defaultChoice(group);
    const others = group.options.filter((o) => o.id !== def?.id && o.multiplier > 0).map((o) => o.name);
    if (others.length === 0) return "";
    const noun = choicePhrase("", group.name).trim();
    const list = others.length === 1 ? others[0] : `${others.slice(0, -1).join(", ")} and ${others[others.length - 1]}`;
    return ` The KDS adjusts it for ${list} ${noun}.`;
  };

  const uploadVideo = async (file: File) => {
    setVideoError(null);
    if (!file.type.startsWith("video/")) return setVideoError("Choose a video file.");
    if (file.size > MAX_VIDEO_BYTES) return setVideoError("Videos can be up to 50 MB.");
    setUploading(true);
    try {
      const res = await StorageApi.uploadImage(file, { bucket: "bruvi-products", folder: "recipes/training" });
      onChange((prev) => ({ ...prev, autosavedAt: "unsaved", trainingVideoUrl: res.url, trainingVideoName: file.name }));
    } catch (err) {
      setVideoError(recipeApiError(err, "Video upload failed."));
    } finally {
      setUploading(false);
    }
  };

  const updateSteps = (
    updater: (prev: EditDraftMethodStep[]) => EditDraftMethodStep[]
  ) => {
    // One method serves every size: a change made on any size's tab applies to all of them.
    onChange((prev) => {
      const next = updater(prev.methodBySize[activeSize.id] ?? []);
      const keys = new Set([...Object.keys(prev.methodBySize), ...prev.sizes.map((sz) => sz.id)]);
      return {
        ...prev,
        autosavedAt: "unsaved",
        methodBySize: Object.fromEntries([...keys].map((k) => [k, next])),
      };
    });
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
        title: `Step ${prev.length + 1}`,
        instruction: "",
        timeSeconds: 0,
        station: state.stationDetail,
        reconfirmRequired: true,
      },
    ]);
    setEditingStepId(newId);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-4 items-start">
      {/* Left: Diff-Aware Method Card */}
      <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
        <div className="p-6 pb-4 border-b border-border flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-title text-text">
              Method · {state.sizes.filter((sz) => sz.enabled).length > 1 ? "All sizes" : sizeName}
            </h2>
            <p className="text-body-s text-text-muted tnum">
              {steps.length} step{steps.length === 1 ? "" : "s"} · {formatTimeSeconds(totalSeconds)} hands-on
              {state.targetMakeTimeSeconds ? `, target ${formatTimeSeconds(state.targetMakeTimeSeconds)}` : ""}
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
                              handleUpdateStep(step.id, { instruction: e.target.value })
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
                          Was &quot;{step.baselineInstruction}&quot; in v{state.liveVersion}.{adjustsNote(step)}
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
                <div className="flex flex-1 items-start gap-3 min-w-0">
                  <GripVertical className="h-4 w-4 text-text-muted mt-1 shrink-0" />
                  <span className="text-label text-text-muted mt-0.5 shrink-0 tnum">
                    {stepNum}
                  </span>
                  <div className="flex flex-1 flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-label text-text break-words">{step.title}</span>
                      {changed && (
                        <span className="text-caption-bold text-warning">
                          Changed
                        </span>
                      )}
                    </div>
                    {step.instruction && step.instruction !== step.title && (
                      <p className="text-body-s text-text-secondary break-words">
                        {step.instruction}
                      </p>
                    )}
                    {usesLabelOf(step) && (
                      <p className="flex items-start gap-1.5 text-caption text-text-secondary">
                        <Droplet className="h-3.5 w-3.5 text-text-muted mt-0.5 shrink-0" />
                        <span className="break-words">{usesLabelOf(step)}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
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
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-title text-text">On the KDS</h3>
            <span className="text-caption text-text-muted">
              {[ticketChoices[0], sizeName].filter(Boolean).join(", ")}
            </span>
          </div>

          <div className="rounded-[16px] bg-primary text-white p-5 shadow-raised flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/15">
              <div>
                <div className="text-label text-white">
                  {state.recipeName} · {sizeName.charAt(0).toUpperCase()}
                </div>
                {ticketChoices.length > 0 && (
                  <div className="text-caption text-text-inverse-secondary mt-0.5">{ticketChoices.join(" · ")}</div>
                )}
              </div>
              <span className="text-label text-white tnum">#{state.recipeCode}</span>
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
                      {ticketLine(s)}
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
                  autosavedAt: "unsaved",
                  trainingNote: e.target.value,
                }))
              }
              className="min-h-20"
            />
          </FormField>

          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="text-label text-text">Training video</span>
              <span className="text-caption text-text-muted truncate">
                {state.trainingVideoName
                  ? `New video: ${state.trainingVideoName}`
                  : state.trainingVideoUrl
                    ? state.liveVersion > 0 && state.trainingVideoUrl === state.liveTrainingVideoUrl
                      ? `v${state.liveVersion} video still matches`
                      : "Video attached"
                    : "Optional · up to 50 MB"}
              </span>
            </div>
            <input
              ref={videoInput}
              type="file"
              accept="video/mp4,video/quicktime,video/webm"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadVideo(f);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => videoInput.current?.click()}
              disabled={uploading}
              className="gap-1.5 shrink-0"
            >
              <Upload className="h-4 w-4" />
              <span>{uploading ? "Uploading…" : state.trainingVideoUrl ? "Replace" : "Upload"}</span>
            </Button>
          </div>
          {videoError && (
            <p className="text-caption text-error" role="alert">
              {videoError}
            </p>
          )}

        </section>
      </div>
    </div>
  );
}
