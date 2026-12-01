"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  GripVertical,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormInput, FormSelect } from "@/components/ui/form-field";
import { cn } from "@/lib/utils/cn";
import {
  buildModifierImpacts,
  computeIngredientCost,
  computeMarginPercent,
  computeSizeCost,
  computeVolumeRatio,
  type NewRecipeDraft,
  type RecipeIngredientRow,
} from "./types";

interface StepIngredientsProps {
  draft: NewRecipeDraft;
  activeSizeId: string;
  onActiveSizeChange: (sizeId: string) => void;
  onChange: (updater: (prev: NewRecipeDraft) => NewRecipeDraft) => void;
  onOpenAddIngredient: () => void;
}

const SCALES_WITH_OPTIONS = [
  "Fixed",
  "Strength",
  "Sweetness",
  "Ice level",
  "Cream cap",
];

export function StepIngredients({
  draft,
  activeSizeId,
  onActiveSizeChange,
  onChange,
  onOpenAddIngredient,
}: StepIngredientsProps) {
  const enabledSizes = draft.sizes.filter((s) => s.enabled);
  const activeSize =
    enabledSizes.find((s) => s.id === activeSizeId) ?? enabledSizes[0] ?? draft.sizes[0];
  const otherSize = enabledSizes.find((s) => s.id !== activeSize?.id);

  const rows: RecipeIngredientRow[] = draft.ingredientsBySize[activeSize.id] ?? [];
  const modifiers = React.useMemo(() => buildModifierImpacts(rows), [rows]);

  const costPerServe = computeSizeCost(rows);
  const marginPercent = computeMarginPercent(activeSize.priceInr, costPerServe);
  const isAboveTarget = marginPercent >= draft.targetMarginPercent;

  const allergens = Array.from(
    new Set(rows.map((r) => r.allergen).filter(Boolean) as string[])
  );
  const totalCaffeineMg = rows.reduce((sum, r) => sum + (r.caffeineMg ?? 0), 0);
  const isVegan = allergens.length === 0;

  const scaleRatio = otherSize ? computeVolumeRatio(activeSize, otherSize) : 0.7;

  const handleUpdateRow = (rowId: string, patch: Partial<RecipeIngredientRow>) => {
    onChange((prev) => ({
      ...prev,
      ingredientsBySize: {
        ...prev.ingredientsBySize,
        [activeSize.id]: (prev.ingredientsBySize[activeSize.id] ?? []).map((r) =>
          r.id === rowId ? { ...r, ...patch } : r
        ),
      },
    }));
  };

  const handleDeleteRow = (rowId: string) => {
    onChange((prev) => ({
      ...prev,
      ingredientsBySize: {
        ...prev.ingredientsBySize,
        [activeSize.id]: (prev.ingredientsBySize[activeSize.id] ?? []).filter(
          (r) => r.id !== rowId
        ),
      },
    }));
  };

  const handleCopyScaled = (targetSize = otherSize) => {
    if (!targetSize) return;
    const ratio = computeVolumeRatio(activeSize, targetSize);
    const copied = rows.map((r) => ({
      ...r,
      id: `${r.id}_${targetSize.id}_${Date.now()}`,
      qty: r.unit === "set" ? r.qty : Math.max(1, Math.round(r.qty * ratio)),
    }));
    onChange((prev) => ({
      ...prev,
      ingredientsBySize: {
        ...prev.ingredientsBySize,
        [targetSize.id]: copied,
      },
    }));
  };

  const sizesMissingIngredients = enabledSizes.filter(
    (s) => (draft.ingredientsBySize[s.id] ?? []).length === 0
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Size tab bar + Copy scale action */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border">
        <div className="flex items-center gap-6 overflow-x-auto">
          {enabledSizes.map((size) => {
            const isSelected = size.id === activeSize.id;
            return (
              <button
                key={size.id}
                type="button"
                onClick={() => onActiveSizeChange(size.id)}
                className={cn(
                  "pb-3 whitespace-nowrap border-b-2 transition-colors cursor-pointer",
                  isSelected
                    ? "border-primary text-label text-text"
                    : "border-transparent text-label-semi text-text-muted hover:text-text"
                )}
              >
                {size.name} · {size.volumeLabel}
              </button>
            );
          })}
        </div>

        {otherSize && (
          <button
            type="button"
            onClick={() => handleCopyScaled(otherSize)}
            className="pb-3 inline-flex items-center gap-1.5 text-label text-text hover:text-primary transition-colors cursor-pointer tnum"
          >
            <Copy className="h-4 w-4 text-text-secondary" />
            <span>
              Copy {activeSize.name} to {otherSize.name} at ×{scaleRatio}
            </span>
          </button>
        )}
      </div>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* Ingredients Card */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">
                  Ingredients · {activeSize.name}
                </h2>
                <p className="text-body-s text-text-muted tnum">
                  {rows.length} ingredients · quantities at each modifier&apos;s Regular level
                </p>
              </div>
              <Button
                type="button"
                variant="workspace"
                size="compact"
                onClick={onOpenAddIngredient}
                className="gap-1.5"
              >
                <Plus className="h-4 w-4" />
                <span>Add ingredient</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="w-9 pl-4" aria-label="Reorder" />
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                      Ingredient
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted w-40">
                      Scales with
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted w-24">
                      Qty
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted w-16">
                      Unit
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right w-24">
                      Cost
                    </th>
                    <th className="w-12 pr-4" aria-label="Remove" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 px-6 text-center text-body-s text-text-muted">
                        No ingredients added for {activeSize.name} yet. Click{" "}
                        <button
                          type="button"
                          onClick={onOpenAddIngredient}
                          className="text-label text-primary underline cursor-pointer"
                        >
                          + Add ingredient
                        </button>{" "}
                        or copy from another size.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => {
                      const rowCost = computeIngredientCost(row);
                      return (
                        <tr key={row.id} className="h-16 hover:bg-background-subtle/40 transition-colors">
                          <td className="pl-4 text-text-muted">
                            <GripVertical className="h-4 w-4" />
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex flex-col">
                              <div className="flex items-center gap-2">
                                <span className="text-label text-text">{row.name}</span>
                                {row.isPrep && (
                                  <span className="inline-flex items-center rounded-full bg-info-surface px-2 py-0.5 text-caption-bold text-info">
                                    Prep
                                  </span>
                                )}
                              </div>
                              {row.subtitle && (
                                <span className="text-caption text-text-muted">
                                  {row.subtitle}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <FormSelect
                              value={row.scalesWith}
                              onChange={(e) =>
                                handleUpdateRow(row.id, { scalesWith: e.target.value })
                              }
                              className="h-9 text-body-s"
                            >
                              {SCALES_WITH_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </FormSelect>
                          </td>
                          <td className="px-3 py-2">
                            <FormInput
                              type="number"
                              min={0}
                              step="any"
                              value={row.qty}
                              onChange={(e) =>
                                handleUpdateRow(row.id, {
                                  qty: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="h-9 text-right tnum"
                            />
                          </td>
                          <td className="px-3 py-2 text-body-s text-text-secondary">
                            {row.unit}
                          </td>
                          <td className="px-3 py-2 text-right text-price-xs text-text tnum">
                            ₹{rowCost.toFixed(2)}
                          </td>
                          <td className="pr-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteRow(row.id)}
                              aria-label={`Remove ${row.name}`}
                              className="p-1.5 rounded-[8px] text-text-muted hover:text-error hover:bg-error-surface transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border px-6 py-3.5">
              <button
                type="button"
                onClick={onOpenAddIngredient}
                className="inline-flex items-center gap-1.5 text-label text-text hover:text-primary transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add ingredient or prep recipe</span>
              </button>
            </div>

            <div className="border-t border-border bg-background-subtle/50 px-6 py-4 flex items-center justify-between">
              <span className="text-label text-text">Cost per serve</span>
              <span className="text-price-s text-text tnum">₹{costPerServe.toFixed(2)}</span>
            </div>
          </section>

          {/* How modifiers change the cup Card (dynamically derived from Scales with) */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-5">
            <div>
              <h2 className="text-title text-text">How modifiers change the cup</h2>
              <p className="text-body-s text-text-muted">
                Customer choices in the app and at the counter, as quantities for this size.
              </p>
            </div>

            {modifiers.length === 0 ? (
              <p className="text-body-s text-text-muted">
                Assign a &quot;Scales with&quot; modifier (Sweetness, Ice level, Strength, or Cream cap) to any ingredient above to preview modifier quantities.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-border">
                {modifiers.map((group) => (
                  <div
                    key={group.id}
                    className="py-4 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-[150px_minmax(0,1fr)] gap-3 items-center"
                  >
                    <div className="flex flex-col">
                      <span className="text-label text-text">{group.modifierName}</span>
                      <span className="text-caption text-text-muted">
                        {group.ingredientLabel}
                      </span>
                    </div>

                    <div
                      className={cn(
                        "grid gap-2.5",
                        group.options.length <= 2
                          ? "grid-cols-2"
                          : "grid-cols-2 sm:grid-cols-4"
                      )}
                    >
                      {group.options.map((opt) => (
                        <div
                          key={opt.label}
                          className={cn(
                            "rounded-[12px] px-3.5 py-2.5 flex flex-col gap-0.5",
                            opt.isDefault
                              ? "border-2 border-primary bg-surface-brand/40"
                              : "border border-border bg-background-subtle/60"
                          )}
                        >
                          <span className="text-caption text-text-muted">{opt.label}</span>
                          <span className="text-label text-text tnum">{opt.qtyLabel}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          {/* Gross Margin Dark Card */}
          <section className="rounded-[16px] bg-surface-inverse text-white p-6 shadow-raised flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <span className="text-body-s text-white/80">
                Gross margin · {activeSize.name}
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="text-price-l text-white tnum">
                  {marginPercent.toFixed(1)}%
                </span>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-3 py-1 text-caption-bold",
                    isAboveTarget
                      ? "bg-white/15 text-white"
                      : "bg-error-surface text-error"
                  )}
                >
                  {isAboveTarget
                    ? `Above ${draft.targetMarginPercent}% target`
                    : `Below ${draft.targetMarginPercent}% target`}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Cost / serve</span>
                <span className="text-price-s text-white tnum">
                  ₹{costPerServe.toFixed(2)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Menu price</span>
                <span className="text-price-s text-white tnum">
                  ₹{activeSize.priceInr}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Target</span>
                <span className="text-price-s text-white tnum">
                  {draft.targetMarginPercent}%
                </span>
              </div>
            </div>
          </section>

          {/* Allergens and diet Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-3">
            <div>
              <h3 className="text-title text-text">Allergens and diet</h3>
              <p className="text-caption text-text-muted">
                Worked out from each ingredient&apos;s inventory record.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {allergens.map((alg) => (
                <span
                  key={alg}
                  className="inline-flex items-center rounded-full bg-warning-surface px-3 py-1 text-caption-bold text-warning"
                >
                  {alg}
                </span>
              ))}
              {totalCaffeineMg > 0 && (
                <span className="inline-flex items-center rounded-full bg-background-subtle border border-border px-3 py-1 text-caption-bold text-text-secondary tnum">
                  Caffeine · about {totalCaffeineMg} mg
                </span>
              )}
              <span className="inline-flex items-center rounded-full bg-success-surface px-3 py-1 text-caption-bold text-success">
                {isVegan ? "Vegan · Veg" : "Veg"}
              </span>
            </div>
          </section>

          {/* Before you continue Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <h3 className="text-title text-text">Before you continue</h3>
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                <span className="text-label-semi text-text">
                  {activeSize.name} has quantities for{" "}
                  {rows.length > 0 ? "every ingredient" : "0 ingredients"}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                <span className="text-label-semi text-text">
                  Every ingredient is a stocked inventory item
                </span>
              </div>
              {sizesMissingIngredients.map((missing) => {
                const ratio = computeVolumeRatio(activeSize, missing);
                return (
                  <div key={missing.id} className="flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                    <div className="flex flex-col gap-1">
                      <span className="text-label text-text">
                        {missing.name} · {missing.volumeLabel} has no quantities yet
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyScaled(missing)}
                        className="text-left text-caption text-primary hover:underline cursor-pointer tnum"
                      >
                        Copy from {activeSize.name} at ×{ratio}, then adjust
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
