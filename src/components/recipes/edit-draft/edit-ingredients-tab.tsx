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
  scaleOptionsFor,
  setRowQtyAcrossSizes,
  setRowScaleAcrossSizes,
} from "@/components/recipes/new/types";
import { sizeLabel } from "@/components/recipes/new/types";
import { useScaleGroups } from "@/components/recipes/new/use-recipe-catalog";
import { formatQty, sizeNameOf, stepIngredientIds } from "@/components/recipes/new/types";
import {
  allergenChanges,
  isEditIngredientChanged,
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

const joinSizeNames = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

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
  // Every active modifier group with recipe multipliers, plus whatever a row already uses.
  const { groups: scaleGroups } = useScaleGroups("");
  const scaleOptions = scaleOptionsFor(scaleGroups, rows.map((r) => r.scalesWith));
  const costPerServe = computeSizeCost(rows);
  const baselineCost = state.baselineCostBySize[activeSize.id] ?? costPerServe;
  const costDelta = Number((costPerServe - baselineCost).toFixed(2));

  const marginPercent = computeMarginPercent(activeSize.priceInr, costPerServe);
  const baselineMargin = state.baselineMarginBySize[activeSize.id] ?? marginPercent;
  const marginDelta = Number((marginPercent - baselineMargin).toFixed(1));

  const [dragId, setDragId] = React.useState<string | null>(null);

  // A changed amount whose method step still quotes the old amount.
  const methodSteps = state.methodBySize[activeSize.id] ?? [];
  const stale = rows
    .filter((r) => r.baselineQty !== undefined && r.qty !== r.baselineQty)
    .map((r) => {
      const oldAmount = `${formatQty(r.baselineQty as number)} ${r.unit}`;
      const index = methodSteps.findIndex(
        (s) =>
          (stepIngredientIds(s).includes(r.ingredientId ?? "") || s.usesBinding === r.id) &&
          s.instruction.replace(/\s+/g, " ").includes(oldAmount) &&
          !s.instruction.includes(`${formatQty(r.qty)} ${r.unit}`)
      );
      return index >= 0 ? { stepNumber: index + 1, oldAmount } : null;
    })
    .find(Boolean);
  const allergens = allergenChanges(rows, state.liveIngredientsBySize?.[activeSize.id] ?? null);

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    onChange((prev) => {
      const list = [...(prev.ingredientsBySize[activeSize.id] ?? [])];
      const from = list.findIndex((r) => r.id === dragId);
      const to = list.findIndex((r) => r.id === targetId);
      if (from < 0 || to < 0) return prev;
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      return { ...prev, autosavedAt: "unsaved", ingredientsBySize: { ...prev.ingredientsBySize, [activeSize.id]: list } };
    });
    setDragId(null);
  };

  /** This size's amount is now set by hand; sizes still on their scaled default follow it. */
  const handleQtyChange = (rowId: string, qty: number) =>
    onChange((prev) => ({
      ...prev,
      autosavedAt: "unsaved",
      ingredientsBySize: setRowQtyAcrossSizes(prev.ingredientsBySize, prev.sizes, activeSize.id, rowId, qty),
    }));

  const handleDeleteRow = (rowId: string) => {
    onChange((prev) => ({
      ...prev,
      autosavedAt: "unsaved",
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
                {sizeLabel(size)}
              </button>
            );
          })}
        </div>

        <span className="pb-3 text-caption text-text-muted">
          Changes here apply to every size through the scaling ladders
        </span>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-4 items-start">
        {/* Left: Diff-Aware Ingredients Table */}
        <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden min-w-0">
          <div className="p-6 pb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text">
                Ingredients · {sizeNameOf(activeSize.name)}
              </h2>
              <p className="text-body-s text-text-muted">
                {state.liveVersion > 0
                  ? `Changed rows show the v${state.liveVersion} amount underneath`
                  : "Not live yet, so there is nothing to compare against"}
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
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted w-[176px]">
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
                      draggable
                      onDragStart={() => setDragId(row.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDrop(row.id)}
                      onDragEnd={() => setDragId(null)}
                      className={cn(
                        dragId === row.id && "opacity-50",
                        "h-16 transition-colors",
                        changed
                          ? "bg-warning-surface/55"
                          : "hover:bg-background-subtle/40"
                      )}
                    >
                      <td className="pl-4 text-text-muted cursor-grab" aria-label="Drag to reorder">
                        <GripVertical className="h-4 w-4" />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-col">
                          <span className="text-label text-text break-words">{row.name}</span>
                          <span className="text-caption text-text-muted">
                            {changed && row.baselineQty !== undefined
                              ? `Was ${row.baselineQty} ${row.unit} in v${state.liveVersion}`
                              : row.subtitle}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <FormSelect
                          aria-label={`${row.name} scales with`}
                          value={row.scalesWith}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              autosavedAt: "unsaved",
                              ingredientsBySize: setRowScaleAcrossSizes(prev.ingredientsBySize, activeSize.id, row.id, e.target.value),
                            }))
                          }
                          className="h-9 text-body-s"
                        >
                          {scaleOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </FormSelect>
                      </td>
                      <td className="px-3 py-2">
                        <FormInput
                          aria-label={`${row.name} quantity`}
                          type="number"
                          min={0}
                          step="any"
                          value={row.qty}
                          invalid={!(row.qty > 0)}
                          onChange={(e) => handleQtyChange(row.id, Math.max(0, Number(e.target.value) || 0))}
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
              {state.liveVersion > 0 && (
              <span className="text-caption text-text-muted tnum">
                v{state.liveVersion} ₹{baselineCost.toFixed(2)} ·{" "}
                {costDelta >= 0
                  ? `+₹${costDelta.toFixed(2)}`
                  : `-₹${Math.abs(costDelta).toFixed(2)}`}
              </span>
              )}
              <span className="text-price-s text-text tnum">
                ₹{costPerServe.toFixed(2)}
              </span>
            </div>
          </div>
        </section>

        {/* Right Column */}
        <div className="flex flex-col gap-4">
          {/* Gross Margin Dark Card */}
          <section className="rounded-[16px] bg-primary text-white p-5 shadow-raised flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <span className="text-body-s text-white/80">
                Gross margin · {sizeNameOf(activeSize.name)}
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="text-price-xl text-white tnum">
                  {marginPercent.toFixed(1)}%
                </span>
                {state.liveVersion > 0 && (
                <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-caption-bold text-white tnum">
                  {marginDelta >= 0 ? `+${marginDelta}` : marginDelta} pt on v
                  {state.liveVersion}
                </span>
                )}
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
                    autosavedAt: "unsaved",
                    reasonForChange: e.target.value,
                  }))
                }
              />
            </div>

          </section>

          {/* Before you submit Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <h3 className="text-title text-text">Before you submit</h3>
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                <span className="text-label-semi text-text">
                  {joinSizeNames(enabledSizes.map((s) => sizeNameOf(s.name)))} recalculated
                </span>
              </div>

              {stale ? (
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-label text-text">
                      Method step {stale.stepNumber} still says {stale.oldAmount}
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

              {allergens.added.length + allergens.removed.length === 0 ? (
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                  <span className="text-label-semi text-text">No allergen change</span>
                </div>
              ) : (
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-label text-text">Allergens change</span>
                    <span className="text-caption text-text-secondary">
                      {[
                        allergens.added.length ? `Adds ${allergens.added.join(", ")}` : "",
                        allergens.removed.length ? `Removes ${allergens.removed.join(", ")}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      . Menus and labels update when it goes live.
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
