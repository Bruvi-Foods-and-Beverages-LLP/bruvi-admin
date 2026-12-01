"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  GripVertical,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormInput, FormSelect } from "@/components/ui/form-field";
import { cn } from "@/lib/utils/cn";
import {
  computeIngredientCost,
  computeMarginPercent,
  computeSizeCost,
} from "@/components/recipes/new/types";
import {
  isEditIngredientChanged,
  type EditDraftIngredientRow,
  type RecipeEditDraftState,
} from "./types";

interface EditIngredientsTabProps {
  state: RecipeEditDraftState;
  activeSizeId: string;
  onActiveSizeChange: (sizeId: string) => void;
  onChange: (updater: (prev: RecipeEditDraftState) => RecipeEditDraftState) => void;
  onOpenAddIngredient: () => void;
  onJumpToMethod: () => void;
}

const SCALES_WITH_OPTIONS = [
  "Fixed",
  "Strength",
  "Sweetness",
  "Ice level",
  "Cream cap",
];

export function EditIngredientsTab({
  state,
  activeSizeId,
  onActiveSizeChange,
  onChange,
  onOpenAddIngredient,
  onJumpToMethod,
}: EditIngredientsTabProps) {
  const enabledSizes = state.sizes.filter((s) => s.enabled);
  const activeSize =
    enabledSizes.find((s) => s.id === activeSizeId) ?? enabledSizes[0];

  const rows = state.ingredientsBySize[activeSize.id] ?? [];
  const costPerServe = computeSizeCost(rows);
  const baselineCost = state.baselineCostBySize[activeSize.id] ?? costPerServe;
  const costDelta = Number((costPerServe - baselineCost).toFixed(2));

  const marginPercent = computeMarginPercent(activeSize.priceInr, costPerServe);
  const baselineMargin = state.baselineMarginBySize[activeSize.id] ?? marginPercent;
  const marginDelta = Number((marginPercent - baselineMargin).toFixed(1));

  // Smart sync check: if Condensed milk changed from baseline, verify method step matches
  const changedRow = rows.find((r) => isEditIngredientChanged(r));
  const methodSteps = state.methodBySize[activeSize.id] ?? [];
  const staleMethodStep = changedRow
    ? methodSteps.find(
        (s) =>
          s.usesBinding === changedRow.id &&
          !s.instruction.includes(String(changedRow.qty))
      )
    : undefined;

  const handleUpdateRow = (
    rowId: string,
    patch: Partial<EditDraftIngredientRow>
  ) => {
    onChange((prev) => ({
      ...prev,
      autosavedAt: "just now",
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
      autosavedAt: "just now",
      ingredientsBySize: {
        ...prev.ingredientsBySize,
        [activeSize.id]: (prev.ingredientsBySize[activeSize.id] ?? []).filter(
          (r) => r.id !== rowId
        ),
      },
    }));
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Size tab bar + scaling note */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border">
        <div className="flex items-center gap-6 overflow-x-auto">
          {enabledSizes.map((size) => {
            const selected = size.id === activeSize.id;
            return (
              <button
                key={size.id}
                type="button"
                onClick={() => onActiveSizeChange(size.id)}
                className={cn(
                  "pb-3 whitespace-nowrap border-b-2 transition-colors cursor-pointer",
                  selected
                    ? "border-primary text-label text-text"
                    : "border-transparent text-label-semi text-text-muted hover:text-text"
                )}
              >
                {size.name} · {size.volumeLabel}
              </button>
            );
          })}
        </div>

        <span className="pb-3 text-caption text-text-muted">
          Changes here apply to every size through the scaling ladders
        </span>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left: Diff-Aware Ingredients Table */}
        <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden min-w-0">
          <div className="p-6 pb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text">
                Ingredients · {activeSize.name}
              </h2>
              <p className="text-body-s text-text-muted">
                Changed rows show the v{state.liveVersion} amount underneath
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
                {rows.map((row) => {
                  const changed = isEditIngredientChanged(row);
                  const rowCost = computeIngredientCost(row);
                  const baselineRowCost =
                    row.baselineQty !== undefined
                      ? Number((row.baselineQty * row.unitCostPerUnit).toFixed(2))
                      : rowCost;
                  const costDecreased = changed && rowCost < baselineRowCost;
                  const costIncreased = changed && rowCost > baselineRowCost;

                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        "h-16 transition-colors",
                        changed
                          ? "bg-warning-surface/55"
                          : "hover:bg-background-subtle/40"
                      )}
                    >
                      <td className="pl-4 text-text-muted">
                        <GripVertical className="h-4 w-4" />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-col">
                          <span className="text-label text-text">{row.name}</span>
                          <span className="text-caption text-text-muted">
                            {changed && row.baselineQty !== undefined
                              ? `Was ${row.baselineQty} ${row.unit} in v${state.liveVersion}`
                              : row.subtitle}
                          </span>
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
                          className={cn(
                            "h-9 text-right tnum",
                            changed && "border-2 border-primary"
                          )}
                        />
                      </td>
                      <td className="px-3 py-2 text-body-s text-text-secondary">
                        {row.unit}
                      </td>
                      <td
                        className={cn(
                          "px-3 py-2 text-right text-price-xs tnum",
                          costDecreased
                            ? "text-success"
                            : costIncreased
                            ? "text-warning"
                            : "text-text"
                        )}
                      >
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
                })}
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

          <div className="border-t border-border bg-background-subtle/50 px-6 py-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-label text-text">Cost per serve</span>
            <div className="flex items-center gap-4">
              <span className="text-caption text-text-muted tnum">
                v{state.liveVersion} ₹{baselineCost.toFixed(2)} ·{" "}
                {costDelta >= 0
                  ? `+₹${costDelta.toFixed(2)}`
                  : `-₹${Math.abs(costDelta).toFixed(2)}`}
              </span>
              <span className="text-price-s text-text tnum">
                ₹{costPerServe.toFixed(2)}
              </span>
            </div>
          </div>
        </section>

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
                <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-caption-bold text-white tnum">
                  {marginDelta >= 0 ? `+${marginDelta}` : marginDelta} pt on v
                  {state.liveVersion}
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
                  {state.targetMarginPercent}%
                </span>
              </div>
            </div>
          </section>

          {/* Why this version Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div>
              <h3 className="text-title text-text">Why this version</h3>
              <p className="text-caption text-text-muted">
                Shown to approvers and in the version history.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="why-reason" className="text-label text-text">
                Reason
              </label>
              <FormInput
                id="why-reason"
                value={state.reasonForChange}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    autosavedAt: "just now",
                    reasonForChange: e.target.value,
                  }))
                }
              />
            </div>

            <div className="rounded-[12px] bg-background-subtle border border-border px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-caption text-text-muted">
                  App sweetness rating, last 30 days
                </span>
                <span className="text-caption-bold text-text">
                  {state.appRatingMeta}
                </span>
              </div>
              <span className="text-price-m text-text tnum">
                {state.appRatingScore}
              </span>
            </div>
          </section>

          {/* Before you submit Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <h3 className="text-title text-text">Before you submit</h3>
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                <span className="text-label-semi text-text">
                  {enabledSizes.map((s) => s.name).join(", ")} recalculated
                </span>
              </div>

              {staleMethodStep ? (
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-label text-text">
                      Method step still says {changedRow?.baselineQty} {changedRow?.unit}
                    </span>
                    <button
                      type="button"
                      onClick={onJumpToMethod}
                      className="text-left text-caption text-primary hover:underline cursor-pointer"
                    >
                      Update it on the Method &amp; training tab
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                  <span className="text-label-semi text-text">
                    Method steps match ingredient quantities
                  </span>
                </div>
              )}

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                <span className="text-label-semi text-text">No allergen change</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
