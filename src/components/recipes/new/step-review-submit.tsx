"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Pencil } from "lucide-react";
import { FormField, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { PhinIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";
import {
  computeMarginPercent,
  computeSizeCost,
  formatTimeSeconds,
  type LaunchMode,
  type NewRecipeDraft,
  type NewRecipeStep,
} from "./types";

interface StepReviewSubmitProps {
  draft: NewRecipeDraft;
  onChange: (updater: (prev: NewRecipeDraft) => NewRecipeDraft) => void;
  onJumpToStep: (step: NewRecipeStep) => void;
}

const START_WINDOWS = [
  "Mon 19 Oct, at opening",
  "Immediately upon approval",
  "Mon 26 Oct, at opening",
];

export function StepReviewSubmit({
  draft,
  onChange,
  onJumpToStep,
}: StepReviewSubmitProps) {
  const enabledSizes = draft.sizes.filter((s) => s.enabled);
  const primarySizeId = enabledSizes[0]?.id ?? "large";
  const defaultMethod = draft.methodBySize[primarySizeId] ?? [];
  const totalMethodSeconds = defaultMethod.reduce((sum, s) => sum + s.timeSeconds, 0);

  const servedLabel =
    [draft.servedHot && "Hot", draft.servedIced && "Iced"]
      .filter(Boolean)
      .join(" · ") || "Iced";

  const sizeSummary = enabledSizes.map((s) => s.name).join(" · ") || "—";

  const sizeMetrics = enabledSizes.map((s) => {
    const ing = draft.ingredientsBySize[s.id] ?? [];
    const cost = computeSizeCost(ing);
    const margin = computeMarginPercent(s.priceInr, cost);
    return { size: s, count: ing.length, cost, margin };
  });

  const allIngredients = enabledSizes.flatMap((s) => draft.ingredientsBySize[s.id] ?? []);
  const uniqueAllergens = Array.from(
    new Set(allIngredients.map((r) => r.allergen).filter(Boolean) as string[])
  );
  const maxCaffeine = Math.max(
    0,
    ...enabledSizes.map((s) =>
      (draft.ingredientsBySize[s.id] ?? []).reduce(
        (sum, r) => sum + (r.caffeineMg ?? 0),
        0
      )
    )
  );

  const allAboveTarget =
    sizeMetrics.length > 0 &&
    sizeMetrics.every((m) => m.count > 0 && m.margin >= draft.targetMarginPercent);

  const allStepsTimed =
    defaultMethod.length > 0 && defaultMethod.every((s) => s.timeSeconds > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
      {/* Left Column */}
      <div className="flex flex-col gap-6 min-w-0">
        {/* Summary Card */}
        <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col sm:flex-row gap-5">
          <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-[12px] bg-surface-warm border border-border flex items-center justify-center shrink-0 overflow-hidden">
            {draft.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={draft.photoUrl}
                alt={draft.name || "Recipe"}
                className="h-full w-full object-cover"
              />
            ) : (
              <PhinIcon size={36} categoryColor />
            )}
          </div>

          <div className="flex-1 flex flex-col gap-3 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-title text-text truncate">
                  {draft.name || "Untitled recipe"}
                </h2>
                <p className="text-caption text-text-muted mt-0.5">
                  {draft.code || "NO-CODE"} · {draft.category} · {draft.station}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onJumpToStep(1)}
                className="inline-flex items-center gap-1.5 text-label text-text hover:text-primary shrink-0 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit basics</span>
              </button>
            </div>

            <p className="text-body-s text-text-secondary">
              {draft.description || "No training description added yet."}
            </p>

            <div className="pt-3 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="flex flex-col">
                <span className="text-caption text-text-muted">Sizes</span>
                <span className="text-label text-text">{sizeSummary}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-caption text-text-muted">Served</span>
                <span className="text-label text-text">{servedLabel}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-caption text-text-muted">Method</span>
                <span className="text-label text-text tnum">
                  {defaultMethod.length} steps · {formatTimeSeconds(totalMethodSeconds)}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-caption text-text-muted">Owner</span>
                <span className="text-label text-text truncate">
                  {draft.owner.split(" · ")[0]}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Costing by size Card */}
        <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
          <div className="p-6 pb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text">Costing by size</h2>
              <p className="text-caption text-text-muted">
                Supplier prices as of today, 7:10 am
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToStep(2)}
              className="inline-flex items-center gap-1.5 text-label text-text hover:text-primary shrink-0 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit ingredients</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse">
              <thead>
                <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                  <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                    Size
                  </th>
                  <th className="px-4 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                    Ingredients
                  </th>
                  <th className="px-4 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                    Cost / serve
                  </th>
                  <th className="px-4 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                    Menu price
                  </th>
                  <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                    Margin
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sizeMetrics.map(({ size, count, cost, margin }) => (
                  <tr key={size.id} className="h-14">
                    <td className="px-6 text-label text-text">
                      {size.name} · {size.volumeLabel}
                    </td>
                    <td className="px-4 text-right text-body-s text-text-secondary tnum">
                      {count}
                    </td>
                    <td className="px-4 text-right text-price-xs text-text tnum">
                      ₹{cost.toFixed(2)}
                    </td>
                    <td className="px-4 text-right text-price-xs text-text tnum">
                      ₹{size.priceInr}
                    </td>
                    <td
                      className={cn(
                        "px-6 text-right text-price-xs tnum",
                        margin >= draft.targetMarginPercent ? "text-success" : "text-warning"
                      )}
                    >
                      {margin.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Checks Card */}
        <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
          <h2 className="text-title text-text">Checks</h2>
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-2.5">
              {allAboveTarget ? (
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
              )}
              <span className="text-label-semi text-text">
                {allAboveTarget
                  ? `All enabled sizes are costed and above the ${draft.targetMarginPercent}% margin target`
                  : `One or more sizes are uncosted or below the ${draft.targetMarginPercent}% margin target`}
              </span>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
              <span className="text-label-semi text-text tnum">
                Allergens set:{" "}
                {uniqueAllergens.length > 0 ? uniqueAllergens.join(", ").toLowerCase() : "none"}
                {maxCaffeine > 0 ? `, caffeine about ${maxCaffeine} mg` : ""}, veg
              </span>
            </div>

            <div className="flex items-start gap-2.5">
              {allStepsTimed ? (
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
              )}
              <span className="text-label-semi text-text tnum">
                Every step has a time; hands-on {formatTimeSeconds(totalMethodSeconds)} against a 1:30 target
              </span>
            </div>

            {!draft.trainingVideoName && (
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="text-label text-text">No training video</span>
                  <span className="text-caption text-text-muted">
                    Optional. Baristas will still confirm the written method before their first make.
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Right Column: Launch + Approval */}
      <div className="flex flex-col gap-6">
        <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
          <div>
            <h3 className="text-title text-text">Launch</h3>
            <p className="text-caption text-text-muted">
              Where the drink goes live once it is approved.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {(
              [
                {
                  id: "pilot",
                  title: "Pilot in 2 stores first",
                  subtitle: "Indiranagar and Koramangala for 7 days, then review",
                },
                {
                  id: "all",
                  title: "All 12 stores",
                  subtitle: "Straight onto every menu and KDS",
                },
              ] as Array<{ id: LaunchMode; title: string; subtitle: string }>
            ).map((opt) => {
              const selected = draft.launchMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, launchMode: opt.id }))}
                  className={cn(
                    "w-full text-left rounded-[12px] p-3.5 flex items-start gap-3 transition-all cursor-pointer",
                    selected
                      ? "border-2 border-primary bg-surface-brand/40"
                      : "border border-border bg-surface hover:bg-background-subtle"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                      selected ? "border-primary" : "border-border-input"
                    )}
                  >
                    {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
                  </span>
                  <span className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-label text-text">{opt.title}</span>
                    <span className="text-caption text-text-muted">{opt.subtitle}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <FormField
            label="Start"
            htmlFor="launch-start"
            hint="The menu item stays hidden in other stores until rollout."
          >
            <FormSelect
              id="launch-start"
              value={draft.launchStart}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, launchStart: e.target.value }))
              }
            >
              {START_WINDOWS.map((win) => (
                <option key={win} value={win}>
                  {win}
                </option>
              ))}
            </FormSelect>
          </FormField>
        </section>

        <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
          <div>
            <h3 className="text-title text-text">Approval</h3>
            <p className="text-caption text-text-muted">
              Submitting sends the recipe to these people.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-8 w-8 rounded-full bg-surface-brand text-primary text-caption-bold flex items-center justify-center shrink-0">
                  TL
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-label text-text truncate">Tran L. · Bev R&amp;D</span>
                  <span className="text-caption text-text-muted truncate">
                    Taste and method sign-off
                  </span>
                </div>
              </div>
              <span className="rounded-full bg-background-subtle border border-border px-2.5 py-0.5 text-caption-bold text-text-secondary shrink-0">
                Required
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-8 w-8 rounded-full bg-surface-brand text-primary text-caption-bold flex items-center justify-center shrink-0">
                  RD
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-label text-text truncate">Rahul D. · Finance</span>
                  <span className="text-caption text-text-muted truncate">
                    {allAboveTarget
                      ? `Not needed: margin is above ${draft.targetMarginPercent}%`
                      : `Required: margin below ${draft.targetMarginPercent}%`}
                  </span>
                </div>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-caption-bold shrink-0",
                  allAboveTarget
                    ? "bg-success-surface text-success"
                    : "bg-warning-surface text-warning"
                )}
              >
                {allAboveTarget ? "Skipped" : "Required"}
              </span>
            </div>
          </div>

          <FormField label="Note for the approver" htmlFor="approver-note">
            <FormTextarea
              id="approver-note"
              value={draft.approverNote}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, approverNote: e.target.value }))
              }
              placeholder="Add tasting notes or rollout context for the approver..."
              className="min-h-20"
            />
          </FormField>
        </section>
      </div>
    </div>
  );
}
