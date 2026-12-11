"use client";

import * as React from "react";
import { AlertTriangle, Camera, Droplet, GripVertical, Pencil, Plus, Timer, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MultiSelect } from "@/components/ui/multi-select";
import { FormField, FormInput, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { StorageApi } from "@/lib/api/storage";
import { recipeApiError } from "@/lib/api/recipes";
import type { RecipeKdsStationOption } from "@/types/recipes";
import { cn } from "@/lib/utils/cn";
import {
  formatQty,
  formatTimeSeconds,
  parseTimeInput,
  sampleKdsOrder,
  shortIngredientName,
  stepRows,
  amountsLabel,
  methodIngredients,
  stepIngredientIds,
  usesLabelAcrossSizes,
  type MethodIngredient,
  type NewRecipeDraft,
  type RecipeIngredientRow,
  type RecipeMethodStep,
  type RecipeScaleGroup,
  type RecipeSizeConfig,
} from "./types";

interface StepMethodTrainingProps {
  draft: NewRecipeDraft;
  /** Size whose quantities the method shows. */
  activeSize: RecipeSizeConfig;
  onChange: (updater: (prev: NewRecipeDraft) => NewRecipeDraft) => void;
  scaleGroups: RecipeScaleGroup[];
  kdsStations: RecipeKdsStationOption[];
}

const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export function StepMethodTraining({ draft, activeSize, onChange, scaleGroups, kdsStations }: StepMethodTrainingProps) {
  // The KDS preview shows one cup; the method itself is shared by every size.
  const rows: RecipeIngredientRow[] = draft.ingredientsBySize[activeSize.id] ?? [];
  const enabledSizes = draft.sizes.filter((s) => s.enabled);
  const items = methodIngredients(enabledSizes, draft.ingredientsBySize);
  const steps = draft.method;
  const [editingStepId, setEditingStepId] = React.useState<string | null>(null);
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState<string | null>(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const videoInputRef = React.useRef<HTMLInputElement | null>(null);
  const photoInputRef = React.useRef<HTMLInputElement | null>(null);
  const photoStepRef = React.useRef<string | null>(null);

  const totalSeconds = steps.reduce((sum, s) => sum + (s.timeSeconds || 0), 0);
  const target = draft.targetMakeSeconds;
  const diffSeconds = target - totalSeconds;
  const progressPercent = target > 0 ? Math.min(100, Math.round((totalSeconds / target) * 100)) : 0;

  const updateSteps = (updater: (prev: RecipeMethodStep[]) => RecipeMethodStep[]) =>
    onChange((prev) => ({
      ...prev,
      method: updater(prev.method),
      activity: { ...prev.activity, methodAt: new Date().toISOString() },
    }));

  const handleUpdateStep = (id: string, patch: Partial<RecipeMethodStep>) =>
    updateSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const handleAddStep = () => {
    const id = `step_${Date.now()}`;
    updateSteps((prev) => [...prev, { id, title: "", instruction: "", timeSeconds: 0, station: draft.stationDetail }]);
    setEditingStepId(id);
  };

  const handleRemoveStep = (id: string) => {
    updateSteps((prev) => prev.filter((s) => s.id !== id));
    if (editingStepId === id) setEditingStepId(null);
  };

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    updateSteps((prev) => {
      const next = [...prev];
      const from = next.findIndex((s) => s.id === dragId);
      const to = next.findIndex((s) => s.id === targetId);
      if (from < 0 || to < 0) return prev;
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDragId(null);
  };

  const upload = async (file: File, kind: "photo" | "video", stepId?: string) => {
    setUploadError(null);
    if (kind === "video" && file.size > MAX_VIDEO_BYTES) {
      setUploadError("The video is over 50 MB. Keep it under 60 seconds.");
      return;
    }
    setUploading(kind === "video" ? "video" : stepId ?? "photo");
    try {
      const res = await StorageApi.uploadImage(file, {
        bucket: "bruvi-products",
        folder: kind === "video" ? "recipes/training" : "recipes/mistakes",
      });
      if (kind === "video") onChange((prev) => ({ ...prev, trainingVideoUrl: res.url, trainingVideoName: file.name }));
      else if (stepId) handleUpdateStep(stepId, { mistakePhotoUrl: res.url });
    } catch (err) {
      setUploadError(recipeApiError(err, kind === "video" ? "Video upload failed." : "Photo upload failed."));
    } finally {
      setUploading(null);
    }
  };

  const rowsFor = (step: RecipeMethodStep) => stepRows(step, rows);
  const usedIds = (step: RecipeMethodStep) => stepIngredientIds(step).filter((id) => items.some((i) => i.ingredientId === id));
  /** "Condensed milk · Regular 14 · Large 20 · Jumbo 27 ml" */
  const usesOptionLabel = (item: MethodIngredient) => {
    const group = scaleGroups.find((g) => g.value === item.scalesWith);
    const def = group?.options.find((o) => o.isDefault) ?? group?.options.find((o) => o.multiplier === 1);
    const unit = item.amounts[0]?.unit ?? "";
    const sameUnit = item.amounts.every((a) => a.unit === unit);
    const perSize =
      item.amounts.length > 1
        ? item.amounts.map((a) => `${a.sizeName} ${formatQty(a.qty)}${sameUnit ? "" : ` ${a.unit}`}`).join(" · ") + (sameUnit ? ` ${unit}` : "")
        : amountsLabel(item);
    return `${shortIngredientName(item.name)} · ${perSize}${group && def ? ` at ${def.ticket}` : ""}`;
  };

  // KDS preview: one sample order with a lighter choice on the first modifier that has one.
  const sample = sampleKdsOrder(rows, scaleGroups);
  const changedPick = sample.picks.find((p) => p.changed);
  const pickFor = (row: RecipeIngredientRow | undefined) =>
    row ? sample.picks.find((p) => p.group.value === row.scalesWith) : undefined;
  const servedLabel = draft.servedIced && !draft.servedHot ? "Iced" : draft.servedHot && !draft.servedIced ? "Hot" : "Iced";
  const changedRow = changedPick ? rows.find((r) => r.scalesWith === changedPick.group.value) : undefined;
  const stationOptions = Array.from(new Set([draft.stationDetail, ...kdsStations.map((k) => k.label)].filter(Boolean)));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-4 items-start">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && photoStepRef.current) void upload(f, "photo", photoStepRef.current);
          e.target.value = "";
        }}
      />

      <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
        <div className="px-5 pt-5 pb-4 border-b border-border flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-title text-text">
              Method · {enabledSizes.length > 1 ? "All sizes" : enabledSizes[0]?.name ?? activeSize.name}
            </h2>
            <p className="text-caption text-text-secondary tnum">
              {enabledSizes.length > 1 && <>{enabledSizes.map((s) => s.name).join(", ")} · </>}
              {steps.length} step{steps.length === 1 ? "" : "s"} · {formatTimeSeconds(totalSeconds)} hands-on, target{" "}
              {formatTimeSeconds(target)}
            </p>
          </div>
          <Button type="button" variant="workspace" size="compact" onClick={handleAddStep} className="gap-1.5">
            <Plus className="h-4 w-4" />
            <span>Add step</span>
          </Button>
        </div>

        {steps.length === 0 && (
          <p className="px-5 py-10 text-center text-body-s text-text-secondary">
            No steps yet. Add the first thing a barista does.
          </p>
        )}

        <div className="divide-y divide-border">
          {steps.map((step, index) => {
            const stepNum = String(index + 1).padStart(2, "0");
            const stepIds = usedIds(step);
            const usesChip = usesLabelAcrossSizes(stepIds, items) ?? step.ingredientLabel;
            const dragProps = {
              draggable: true,
              onDragStart: () => setDragId(step.id),
              onDragOver: (e: React.DragEvent) => e.preventDefault(),
              onDrop: () => handleDrop(step.id),
            };

            if (editingStepId === step.id) {
              return (
                <div key={step.id} {...dragProps} className="bg-surface-brand/40 border-l-2 border-l-primary px-5 py-5 flex gap-3">
                  <GripVertical className="h-4 w-4 text-text-muted mt-1 shrink-0 cursor-grab" />
                  <span className="text-title text-primary tnum shrink-0 w-7">{stepNum}</span>
                  <div className="flex-1 flex flex-col gap-4 min-w-0">
                    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_96px] gap-3">
                      <FormField label="Step" htmlFor={`step-title-${step.id}`}>
                        <FormInput
                          id={`step-title-${step.id}`}
                          value={step.title}
                          autoFocus
                          maxLength={128}
                          onChange={(e) => handleUpdateStep(step.id, { title: e.target.value })}
                          placeholder="Step name"
                          className="h-12"
                        />
                      </FormField>
                      <FormField label="Time" htmlFor={`step-time-${step.id}`}>
                        <FormInput
                          id={`step-time-${step.id}`}
                          defaultValue={formatTimeSeconds(step.timeSeconds)}
                          onBlur={(e) => {
                            const secs = parseTimeInput(e.target.value);
                            e.target.value = formatTimeSeconds(secs);
                            handleUpdateStep(step.id, { timeSeconds: secs });
                          }}
                          placeholder="m:ss"
                          className="h-12 tnum"
                        />
                      </FormField>
                    </div>

                    <FormField label="How to do it" htmlFor={`step-inst-${step.id}`}>
                      <FormTextarea
                        id={`step-inst-${step.id}`}
                        value={step.instruction}
                        onChange={(e) => handleUpdateStep(step.id, { instruction: e.target.value })}
                        placeholder="What the barista does, in the order they do it."
                        className="min-h-20"
                      />
                    </FormField>

                    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_140px] gap-3">
                      <FormField label="Uses" htmlFor={`step-uses-${step.id}`}>
                        <MultiSelect
                          id={`step-uses-${step.id}`}
                          value={stepIds}
                          onChange={(ids) => {
                            const picked = items.filter((i) => ids.includes(i.ingredientId)).map((i) => i.ingredientId);
                            handleUpdateStep(step.id, {
                              usesBindings: picked,
                              usesBinding: undefined,
                              ingredientLabel: usesLabelAcrossSizes(picked, items),
                            });
                          }}
                          placeholder="No ingredient"
                          emptyText="Add ingredients in step 2 first."
                          options={items.map((i) => ({
                            value: i.ingredientId,
                            label: usesOptionLabel(i),
                            shortLabel: `${shortIngredientName(i.name)} ${amountsLabel(i)}`,
                          }))}
                        />
                      </FormField>
                      <FormField label="Station" htmlFor={`step-station-${step.id}`}>
                        <FormSelect
                          id={`step-station-${step.id}`}
                          value={step.station || draft.stationDetail}
                          onChange={(e) => handleUpdateStep(step.id, { station: e.target.value })}
                          className="h-12"
                        >
                          {stationOptions.map((label) => (
                            <option key={label} value={label}>
                              {label}
                            </option>
                          ))}
                        </FormSelect>
                      </FormField>
                    </div>

                    <div className="rounded-[12px] border border-border bg-surface px-3 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <AlertTriangle className="h-5 w-5 text-warning shrink-0" />
                        <div className="flex flex-col flex-1 min-w-0">
                          <label htmlFor={`step-mistake-${step.id}`} className="text-label text-text">
                            Common mistake
                          </label>
                          <textarea
                            id={`step-mistake-${step.id}`}
                            rows={2}
                            value={step.commonMistake ?? ""}
                            onChange={(e) => handleUpdateStep(step.id, { commonMistake: e.target.value })}
                            placeholder="What goes wrong, and how it looks when it does."
                            className="text-caption text-text-secondary bg-transparent outline-none resize-none w-full"
                          />
                        </div>
                      </div>
                      {step.mistakePhotoUrl ? (
                        <div className="relative h-12 w-16 shrink-0 rounded-[8px] overflow-hidden border border-border">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={step.mistakePhotoUrl} alt="Common mistake" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            aria-label="Remove photo"
                            onClick={() => handleUpdateStep(step.id, { mistakePhotoUrl: undefined })}
                            className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-surface/90 flex items-center justify-center cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="workspace"
                          size="compact"
                          disabled={uploading === step.id}
                          onClick={() => {
                            photoStepRef.current = step.id;
                            photoInputRef.current?.click();
                          }}
                          className="gap-1.5 shrink-0"
                        >
                          <Camera className="h-4 w-4" />
                          <span>{uploading === step.id ? "Uploading…" : "Add photo"}</span>
                        </Button>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <Button
                        type="button"
                        variant="default"
                        size="compact"
                        disabled={!step.title.trim()}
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
                  </div>
                </div>
              );
            }

            return (
              <div
                key={step.id}
                {...dragProps}
                className={cn("px-5 py-4 flex items-start gap-3 transition-colors", dragId === step.id ? "opacity-50" : "hover:bg-background-subtle/40")}
              >
                <GripVertical className="h-4 w-4 text-text-muted mt-1 shrink-0 cursor-grab" />
                <span className="text-title text-primary tnum shrink-0 w-7">{stepNum}</span>
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <span className="text-label text-text break-words">{step.title || "Untitled step"}</span>
                  {step.instruction && <p className="text-body-s text-text-secondary break-words">{step.instruction}</p>}
                  {usesChip && (
                    <p className="flex items-start gap-1.5 text-caption-bold text-text">
                      <Droplet className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <span className="break-words">{usesChip}</span>
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1 text-caption-bold text-text tnum">
                    <Timer className="h-3.5 w-3.5" />
                    <span>{formatTimeSeconds(step.timeSeconds)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingStepId(step.id)}
                    aria-label={`Edit ${step.title || "step"}`}
                    className="p-1 rounded-[8px] text-text hover:bg-background-subtle cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex flex-col gap-4">
        <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-3">
          <span className="text-caption text-text-secondary">Hands-on time</span>
          <div className="flex items-end justify-between gap-2 -mt-2">
            <span className="text-price-xl text-text tnum">{formatTimeSeconds(totalSeconds)}</span>
            {steps.length > 0 && (
              <span
                className={cn(
                  "mb-1 inline-flex items-center rounded-full px-2.5 py-1 text-caption-bold tnum",
                  diffSeconds >= 0 ? "bg-success-surface text-success" : "bg-warning-surface text-warning"
                )}
              >
                {diffSeconds >= 0 ? `${diffSeconds} s under target` : `${Math.abs(diffSeconds)} s over target`}
              </span>
            )}
          </div>
          <div className="h-2 w-full rounded-full bg-background-subtle overflow-hidden">
            <div
              className={cn("h-full rounded-full transition-all", diffSeconds >= 0 ? "bg-primary" : "bg-warning")}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-caption text-text-secondary">
            Count only the time a barista is busy; a drip or a steep that runs on its own is not hands-on.
          </p>
        </section>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="text-title text-text">On the KDS</h3>
            <span className="text-caption text-text-secondary">
              {[changedPick?.option?.ticket, activeSize.name]
                .filter(Boolean)
                .join(", ")}
            </span>
          </div>

          <div className="rounded-[16px] bg-primary text-white p-4 shadow-raised flex flex-col gap-3">
            <div className="pb-3 border-b border-white/20">
              <div className="flex items-start justify-between gap-3">
                <span className="text-label text-white">
                  {shortIngredientName(draft.name.split(" · ")[0] || "New recipe")} · {activeSize.name.charAt(0)} · {servedLabel}
                </span>
                <span className="text-price-xs text-white">#{draft.code || "NEW"}</span>
              </div>
              {sample.picks.length > 0 && (
                <span className="text-caption-bold text-white/80">
                  {sample.picks.map((p) => p.option?.ticket ?? "").join(" · ")}
                </span>
              )}
            </div>
            {steps.length === 0 ? (
              <p className="text-caption text-white/70">Steps show here as you add them.</p>
            ) : (
              <ol className="flex flex-col gap-1.5">
                {steps.map((s, idx) => {
                  const used = rowsFor(s);
                  const parts = used.map((r) => {
                    const p = pickFor(r);
                    return { text: `${shortIngredientName(r.name)} ${formatQty(p ? r.qty * p.option.multiplier : r.qty)} ${r.unit}`, changed: !!p?.changed };
                  });
                  const pick = { changed: parts.some((p) => p.changed) };
                  const text = parts.length > 0 ? parts.map((p) => p.text).join(", ") : s.title || s.instruction;
                  return (
                    <li key={s.id} className="flex items-baseline gap-3">
                      <span className="text-caption text-white/60 w-3 tnum">{idx + 1}</span>
                      <span className={cn("text-body-s", pick?.changed ? "font-bold text-white" : "text-white/85")}>{text}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
          <p className="text-caption text-text-secondary">
            {changedPick && changedRow
              ? `Quantities follow the order's modifiers: “${changedPick.option?.ticket}” shows ${formatQty(
                  changedRow.qty * changedPick.option.multiplier
                )} ${changedRow.unit}, not ${formatQty(changedRow.qty)}.`
              : "Quantities follow the order's modifiers once an ingredient scales with one."}
          </p>
        </div>

        <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-4">
          <h3 className="text-title text-text">Training</h3>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-label text-text">Baristas confirm the method</span>
              <span className="text-caption text-text-secondary">
                Each barista reads the steps before their first make of this drink.
              </span>
            </div>
            <Switch
              checked={draft.baristasConfirmMethod}
              onCheckedChange={(v) => onChange((prev) => ({ ...prev, baristasConfirmMethod: v }))}
              aria-label="Baristas confirm the method"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="text-label text-text">Training video</span>
              <span className="text-caption text-text-secondary truncate">
                {draft.trainingVideoUrl
                  ? draft.trainingVideoName || "Uploaded"
                  : "Optional · up to 60 s, shown on the staff app"}
              </span>
            </div>
            <input
              ref={videoInputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f, "video");
                e.target.value = "";
              }}
            />
            {draft.trainingVideoUrl ? (
              <Button
                type="button"
                variant="workspace"
                size="compact"
                onClick={() => onChange((prev) => ({ ...prev, trainingVideoUrl: "", trainingVideoName: "" }))}
                className="gap-1.5 shrink-0"
              >
                <X className="h-4 w-4" />
                <span>Remove</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="workspace"
                size="compact"
                disabled={uploading === "video"}
                onClick={() => videoInputRef.current?.click()}
                className="gap-1.5 shrink-0"
              >
                <Upload className="h-4 w-4" />
                <span>{uploading === "video" ? "Uploading…" : "Upload"}</span>
              </Button>
            )}
          </div>
          {uploadError && (
            <p className="text-caption text-error" role="alert">
              {uploadError}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
