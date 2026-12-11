"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormInput, FormSelect } from "@/components/ui/form-field";
import { cn } from "@/lib/utils/cn";
import {
  buildModifierImpacts,
  computeIngredientCost,
  computeMarginPercent,
  computeSizeCost,
  computeVolumeRatio,
  ratioLabel,
  setRowQtyAcrossSizes,
  setRowScaleAcrossSizes,
  scaleOptionsFor,
  scaleQty,
  type NewRecipeDraft,
  type RecipeIngredientRow,
  type RecipeScaleGroup,
  type RecipeSizeConfig,
} from "./types";
import { sizeLabel } from "./types";

export interface RecipeDietInfo {
  caffeineMg: number;
  isVegetarian: boolean;
  isVegan: boolean;
}

interface StepIngredientsProps {
  draft: NewRecipeDraft;
  activeSizeId: string;
  onActiveSizeChange: (sizeId: string) => void;
  onChange: (updater: (prev: NewRecipeDraft) => NewRecipeDraft) => void;
  onOpenAddIngredient: () => void;
  scaleGroups: RecipeScaleGroup[];
  diet: RecipeDietInfo;
}

const NO_ROWS: RecipeIngredientRow[] = [];
const inr = (n: number) => `₹${n.toFixed(2)}`;

export function StepIngredients({
  draft,
  activeSizeId,
  onActiveSizeChange,
  onChange,
  onOpenAddIngredient,
  scaleGroups,
  diet,
}: StepIngredientsProps) {
  const enabledSizes = draft.sizes.filter((s) => s.enabled);
  const activeSize = enabledSizes.find((s) => s.id === activeSizeId) ?? enabledSizes[0];
  const otherSize = enabledSizes.find((s) => s.id !== activeSize?.id);
  const [dragId, setDragId] = React.useState<string | null>(null);

  const activeId = activeSize?.id;
  const rows: RecipeIngredientRow[] = (activeId && draft.ingredientsBySize[activeId]) || NO_ROWS;
  // The level quantities are written at: the modifiers' default option ("Regular").
  const defaultNames = Array.from(
    new Set(scaleGroups.flatMap((g) => g.options.filter((o) => o.isDefault).map((o) => o.name)))
  );
  const defaultLevel = defaultNames.length === 1 ? defaultNames[0] : defaultNames.length > 1 ? "default" : "";
  // The React Compiler memoizes these.
  const modifiers = buildModifierImpacts(enabledSizes, draft.ingredientsBySize, scaleGroups);
  const scaleOptions = scaleOptionsFor(scaleGroups, rows.map((r) => r.scalesWith));

  if (!activeSize) {
    return (
      <div className="rounded-[16px] border border-border bg-surface p-6 text-body-s text-text-secondary">
        Turn on at least one size in Basics first.
      </div>
    );
  }

  const costPerServe = computeSizeCost(rows);
  const marginPercent = computeMarginPercent(activeSize.priceInr, costPerServe);
  const isAboveTarget = marginPercent >= draft.targetMarginPercent;
  const allergens = Array.from(new Set(rows.map((r) => r.allergen).filter(Boolean) as string[]));

  const setRows = (sizeId: string, updater: (prev: RecipeIngredientRow[]) => RecipeIngredientRow[]) => {
    onChange((prev) => ({
      ...prev,
      ingredientsBySize: { ...prev.ingredientsBySize, [sizeId]: updater(prev.ingredientsBySize[sizeId] ?? []) },
      activity: { ...prev.activity, ingredientsAt: new Date().toISOString() },
    }));
  };

  /** This size's amount is now set by hand; sizes still on their scaled default follow it. */
  const handleQtyChange = (rowId: string, qty: number) =>
    onChange((prev) => ({
      ...prev,
      ingredientsBySize: setRowQtyAcrossSizes(prev.ingredientsBySize, prev.sizes, activeSize.id, rowId, qty),
      activity: { ...prev.activity, ingredientsAt: new Date().toISOString() },
    }));

  const handleScaleChange = (rowId: string, scalesWith: string) =>
    onChange((prev) => ({
      ...prev,
      ingredientsBySize: setRowScaleAcrossSizes(prev.ingredientsBySize, activeSize.id, rowId, scalesWith),
      activity: { ...prev.activity, ingredientsAt: new Date().toISOString() },
    }));

  const handleDeleteRow = (rowId: string) => setRows(activeSize.id, (prev) => prev.filter((r) => r.id !== rowId));

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    setRows(activeSize.id, (prev) => {
      const next = [...prev];
      const from = next.findIndex((r) => r.id === dragId);
      const to = next.findIndex((r) => r.id === targetId);
      if (from < 0 || to < 0) return prev;
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDragId(null);
  };

  const handleCopyScaled = (targetSize: RecipeSizeConfig) => {
    const ratio = computeVolumeRatio(activeSize, targetSize);
    setRows(targetSize.id, () =>
      rows.map((r) => ({
        ...r,
        id: `${r.ingredientId ?? r.id}_${targetSize.id}_${Date.now()}`,
        qty: scaleQty(r.qty, r.unit, ratio),
        qtyEdited: false,
      }))
    );
  };

  const missingQty = rows.filter((r) => !(r.qty > 0));
  const unlinked = rows.filter((r) => !r.ingredientId);
  const sizesMissing = enabledSizes.filter((s) => s.id !== activeSize.id && (draft.ingredientsBySize[s.id] ?? []).length === 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border">
        <div role="tablist" aria-label="Sizes" className="flex items-center gap-6 overflow-x-auto">
          {enabledSizes.map((size) => {
            const isSelected = size.id === activeSize.id;
            return (
              <button
                key={size.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onActiveSizeChange(size.id)}
                className={cn(
                  "pb-2.5 whitespace-nowrap border-b-2 transition-colors cursor-pointer",
                  isSelected ? "border-primary text-label text-text" : "border-transparent text-body-s text-text-secondary hover:text-text"
                )}
              >
                {sizeLabel(size)}
              </button>
            );
          })}
        </div>

        {otherSize && rows.length > 0 && (
          <button
            type="button"
            onClick={() => handleCopyScaled(otherSize)}
            className="pb-2.5 inline-flex items-center gap-1.5 text-label text-text hover:text-primary transition-colors cursor-pointer tnum"
          >
            <Copy className="h-4 w-4" />
            <span>
              Copy {activeSize.name} to {otherSize.name} at {ratioLabel(computeVolumeRatio(activeSize, otherSize))}
            </span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-4 items-start">
        <div className="flex flex-col gap-4 min-w-0">
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="px-5 pt-5 pb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">Ingredients · {activeSize.name}</h2>
                <p className="text-caption text-text-secondary tnum">
                  {rows.length} ingredient{rows.length === 1 ? "" : "s"}
                  {defaultLevel ? ` · quantities at each modifier's ${defaultLevel} level` : ""}
                </p>
              </div>
              <Button type="button" variant="workspace" size="compact" onClick={onOpenAddIngredient} className="gap-1.5">
                <Plus className="h-4 w-4" />
                <span>Add ingredient</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle text-left">
                    <th className="w-12" aria-label="Reorder" />
                    <th className="px-2 text-caption-bold uppercase tracking-wider text-text-secondary">Ingredient</th>
                    <th className="px-2 text-caption-bold uppercase tracking-wider text-text-secondary w-[176px]">Scales with</th>
                    <th className="px-2 text-caption-bold uppercase tracking-wider text-text-secondary text-right w-24">Qty</th>
                    <th className="px-2 text-caption-bold uppercase tracking-wider text-text-secondary w-14">Unit</th>
                    <th className="px-2 text-caption-bold uppercase tracking-wider text-text-secondary text-right w-24">Cost</th>
                    <th className="w-12" aria-label="Remove" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 px-6 text-center text-body-s text-text-secondary">
                        No ingredients in {activeSize.name} yet.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => (
                      <tr
                        key={row.id}
                        draggable
                        onDragStart={() => setDragId(row.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDrop(row.id)}
                        className={cn("h-14 transition-colors", dragId === row.id ? "opacity-50" : "hover:bg-background-subtle/40")}
                      >
                        <td className="pl-5 text-text-muted cursor-grab">
                          <GripVertical className="h-4 w-4" />
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="text-label text-text">{row.name}</span>
                              {row.isPrep && (
                                <span className="inline-flex items-center rounded-full bg-surface-brand px-2 py-0.5 text-caption-bold text-primary">
                                  Prep
                                </span>
                              )}
                            </div>
                            {(row.subtitle || row.inventoryCode) && (
                              <span className="text-caption text-text-secondary">{row.subtitle || row.inventoryCode}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-2">
                          <FormSelect
                            aria-label={`${row.name} scales with`}
                            value={row.scalesWith}
                            onChange={(e) => handleScaleChange(row.id, e.target.value)}
                            className="h-10"
                          >
                            {scaleOptions.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </FormSelect>
                        </td>
                        <td className="px-2 py-2">
                          <FormInput
                            aria-label={`${row.name} quantity`}
                            type="number"
                            min={0}
                            step="any"
                            value={row.qty}
                            invalid={!(row.qty > 0)}
                            onChange={(e) => handleQtyChange(row.id, Math.max(0, Number(e.target.value) || 0))}
                            className="h-10 text-right text-label tnum"
                          />
                        </td>
                        <td className="px-2 py-2 text-body-s text-text-secondary">{row.unit}</td>
                        <td className="px-2 py-2 text-right text-price-xs text-text tnum">{inr(computeIngredientCost(row))}</td>
                        <td className="pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.id)}
                            aria-label={`Remove ${row.name}`}
                            className="p-1.5 rounded-[8px] text-text-secondary hover:text-error hover:bg-error-surface transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border px-5 py-3.5">
              <button
                type="button"
                onClick={onOpenAddIngredient}
                className="inline-flex items-center gap-1.5 text-label text-text hover:text-primary transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add ingredient or prep recipe</span>
              </button>
            </div>

            <div className="border-t border-border bg-background-subtle px-5 py-4 flex items-center justify-between">
              <span className="text-label text-text">Cost per serve</span>
              <span className="text-price-s text-text tnum pr-10">{inr(costPerServe)}</span>
            </div>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-3">
            <div className="pb-3 border-b border-border">
              <h2 className="text-title text-text">How modifiers change the cup</h2>
              <p className="text-caption text-text-secondary">
                Customer choices in the app and at the counter, as quantities for{" "}
                {enabledSizes.length > 1 ? `each size (${enabledSizes.map((s) => s.name).join(" / ")})` : "this size"}.
              </p>
            </div>

            {modifiers.length === 0 ? (
              <p className="text-body-s text-text-secondary py-2">
                {scaleGroups.length === 0
                  ? "The menu item has no modifiers with recipe amounts. Set them on the modifier group in Catalog → Modifiers."
                  : `Set “Scales with” to ${scaleGroups.map((g) => g.name).join(", ")} on an ingredient to see what each choice puts in the cup.`}
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-border">
                {modifiers.map((group) => (
                  <div
                    key={group.id}
                    className="py-3 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-[164px_minmax(0,1fr)] gap-3 items-center"
                  >
                    <div className="flex flex-col">
                      <span className="text-label text-text">{group.modifierName}</span>
                      <span className="text-caption text-text-secondary">{group.ingredientLabel}</span>
                    </div>
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: `repeat(${Math.max(1, group.options.length)}, minmax(0, 1fr))` }}
                    >
                      {group.options.map((opt) => (
                        <div
                          key={opt.label}
                          className={cn(
                            "rounded-[10px] px-3 py-2 flex flex-col",
                            opt.isDefault ? "border-2 border-primary bg-surface-brand/40 px-[11px] py-[7px]" : "bg-background-subtle"
                          )}
                        >
                          <span className="text-caption text-text-secondary">{opt.label}</span>
                          <span className="text-price-xs text-text tnum">
                            {opt.qtyLabel}
                            {opt.deltaCostLabel ? ` · ${opt.deltaCostLabel}` : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <section className="rounded-[16px] bg-primary text-white p-5 shadow-raised flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-body-s text-white/85">Gross margin · {activeSize.name}</span>
              <div className="flex items-end justify-between gap-2">
                <span className="text-price-xl text-white tnum">
                  {activeSize.priceInr > 0 ? `${marginPercent.toFixed(1)}%` : "—"}
                </span>
                {activeSize.priceInr > 0 && rows.length > 0 && (
                  <span
                    className={cn(
                      "mb-1 inline-flex items-center rounded-full px-2.5 py-1 text-caption-bold",
                      isAboveTarget ? "bg-white/15 text-white" : "bg-warning-surface text-warning"
                    )}
                  >
                    {isAboveTarget ? "Above" : "Below"} {draft.targetMarginPercent}% target
                  </span>
                )}
              </div>
            </div>
            <div className="pt-3 border-t border-white/20 grid grid-cols-3 gap-3">
              <div className="flex flex-col">
                <span className="text-caption text-white/70">Cost / serve</span>
                <span className="text-price-s text-white tnum">{inr(costPerServe)}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-caption text-white/70">Menu price</span>
                <span className="text-price-s text-white tnum">{activeSize.priceInr > 0 ? `₹${activeSize.priceInr}` : "Not set"}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-caption text-white/70">Target</span>
                <span className="text-price-s text-white tnum">{draft.targetMarginPercent}%</span>
              </div>
            </div>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-3">
            <div>
              <h3 className="text-title text-text">Allergens and diet</h3>
              <p className="text-caption text-text-secondary">Worked out from each ingredient&apos;s inventory record.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {allergens.map((alg) => (
                <span key={alg} className="inline-flex items-center rounded-full bg-warning-surface px-2.5 py-1 text-caption-bold text-warning">
                  {alg}
                </span>
              ))}
              {diet.caffeineMg > 0 && (
                <span className="inline-flex items-center rounded-full bg-background-subtle px-2.5 py-1 text-caption-bold text-text tnum">
                  Caffeine · about {diet.caffeineMg} mg
                </span>
              )}
              {(diet.isVegan || diet.isVegetarian) && (
                <span className="inline-flex items-center rounded-full bg-success-surface px-2.5 py-1 text-caption-bold text-success">
                  {diet.isVegan ? "Vegan" : "Veg"}
                </span>
              )}
              {allergens.length === 0 && diet.caffeineMg <= 0 && !diet.isVegan && !diet.isVegetarian && (
                <span className="text-caption text-text-secondary">No allergens on these ingredients.</span>
              )}
            </div>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-3">
            <h3 className="text-title text-text">Before you continue</h3>
            <div className="flex flex-col gap-2.5">
              <CheckLine ok={rows.length > 0 && missingQty.length === 0}>
                {rows.length === 0
                  ? `${activeSize.name} has no ingredients yet`
                  : missingQty.length === 0
                    ? `${activeSize.name} has quantities for every ingredient`
                    : `${missingQty.length} ingredient${missingQty.length === 1 ? "" : "s"} in ${activeSize.name} need a quantity`}
              </CheckLine>
              <CheckLine ok={unlinked.length === 0}>
                {unlinked.length === 0
                  ? "Every ingredient is a stocked inventory item"
                  : `${unlinked.length} ingredient${unlinked.length === 1 ? " is" : "s are"} not in inventory; remove and add again`}
              </CheckLine>
              {sizesMissing.map((missing) => (
                <CheckLine key={missing.id} ok={false}>
                  {sizeLabel(missing)} has no quantities yet
                  {rows.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleCopyScaled(missing)}
                      className="block text-left text-caption text-text-secondary hover:text-primary hover:underline cursor-pointer tnum font-normal"
                    >
                      Copy from {activeSize.name} at {ratioLabel(computeVolumeRatio(activeSize, missing))}, then adjust
                    </button>
                  )}
                </CheckLine>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function CheckLine({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      {ok ? (
        <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
      ) : (
        <AlertTriangle className="h-5 w-5 text-warning shrink-0" />
      )}
      <div className="text-label-semi text-text">{children}</div>
    </div>
  );
}
