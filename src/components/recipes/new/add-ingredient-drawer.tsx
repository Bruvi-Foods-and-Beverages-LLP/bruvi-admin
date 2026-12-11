"use client";

import { isWholeStockUnit } from "@/lib/inventory/stock-units";
import * as React from "react";
import Link from "next/link";
import { Info, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils/cn";
import {
  computeMarginPercent,
  computeSizeCost,
  computeVolumeRatio,
  formatQty,
  ratioLabel,
  scaleQty,
  FIXED_SCALE,
  type InventoryCatalogOption,
  type RecipeIngredientRow,
  type RecipeSizeConfig,
  type ScaleOption,
} from "./types";
import { sizeLabel } from "./types";

interface AddIngredientDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  recipeName: string;
  activeSize: RecipeSizeConfig;
  /** The recipe's other sizes; the line is added to each, scaled by cup volume. */
  otherSizes?: RecipeSizeConfig[];
  existingRows: RecipeIngredientRow[];
  /** Every size's lines, so a size that already has the ingredient is left alone. */
  existingRowsBySize?: Record<string, RecipeIngredientRow[]>;
  /** Live ingredient catalog from the backend. */
  catalog: InventoryCatalogOption[];
  catalogError?: string | null;
  /** What a line can scale with; defaults to Fixed and Cup size. */
  scaleOptions?: ScaleOption[];
  /** `toAllSizes`: also add it to the other sizes (scaled), unless they have it already. */
  onAddIngredient: (row: RecipeIngredientRow, toAllSizes: boolean) => void;
}

const DEFAULT_SCALES: ScaleOption[] = [
  { value: FIXED_SCALE, label: "Fixed", hint: "The same amount whatever the customer picks." },
  { value: "Cup size", label: "Cup size", hint: "Grows with the cup." },
];

/** Units a quantity can be typed in, and how many base units one of them is. */
function unitChoices(baseUnit: string): Array<{ unit: string; factor: number }> {
  if (baseUnit === "ml") return [{ unit: "ml", factor: 1 }, { unit: "L", factor: 1000 }];
  if (baseUnit === "g") return [{ unit: "g", factor: 1 }, { unit: "kg", factor: 1000 }];
  return [{ unit: baseUnit, factor: 1 }];
}

/** Typed values for one catalog item; another item starts again from its own defaults. */
interface LineEdits {
  itemId: string;
  qtyText: string;
  unit: string;
  scalesWith: string;
}

export function AddIngredientDrawer(props: AddIngredientDrawerProps) {
  // Mounted only while open, so every opening starts with an empty search and the first item.
  if (!props.isOpen) return null;
  return <AddIngredientPanel {...props} />;
}

function AddIngredientPanel({
  isOpen,
  onClose,
  recipeName,
  activeSize,
  otherSizes = [],
  existingRows,
  existingRowsBySize,
  catalog,
  catalogError,
  scaleOptions = DEFAULT_SCALES,
  onAddIngredient,
}: AddIngredientDrawerProps) {
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string>("");
  const [edits, setEdits] = React.useState<LineEdits | null>(null);
  const [alsoAddOther, setAlsoAddOther] = React.useState<boolean>(true);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.inventoryCode.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
    );
  }, [query, catalog]);

  const selectedItem: InventoryCatalogOption | undefined = filtered.find((item) => item.id === selectedId) ?? filtered[0];

  // The selected item's defaults until the user types something for it.
  const defaults = (item: InventoryCatalogOption | undefined): LineEdits => ({
    itemId: item?.id ?? "",
    qtyText: item ? String(item.defaultQty) : "10",
    unit: item?.defaultUnit ?? "ml",
    scalesWith:
      item && scaleOptions.some((o) => o.value === item.defaultScalesWith)
        ? item.defaultScalesWith
        : scaleOptions[0]?.value ?? FIXED_SCALE,
  });
  const line = edits && edits.itemId === selectedItem?.id ? edits : defaults(selectedItem);
  const { qtyText, unit, scalesWith } = line;
  const edit = (patch: Partial<Omit<LineEdits, "itemId">>) => setEdits({ ...line, ...patch });
  const handleSelectItem = (item: InventoryCatalogOption) => {
    setSelectedId(item.id);
    setEdits(null);
  };

  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const baseUnit = selectedItem?.defaultUnit ?? unit;
  const units = unitChoices(baseUnit);
  const factor = units.find((u) => u.unit === unit)?.factor ?? 1;
  const typedQty = Math.max(0, Number(qtyText) || 0);
  /** Quantity in the inventory unit (what the recipe line stores). */
  const qty = Number((typedQty * factor).toFixed(3));
  const fractionalWholeUnit = isWholeStockUnit(baseUnit) && !Number.isInteger(qty);

  const addedCost = selectedItem ? Number((qty * selectedItem.unitCostPerUnit).toFixed(2)) : 0;
  const currentCost = computeSizeCost(existingRows);
  const currentMargin = computeMarginPercent(activeSize.priceInr, currentCost);
  const newMargin = computeMarginPercent(activeSize.priceInr, currentCost + addedCost);
  const scaledOthers = otherSizes.map((size) => ({
    size,
    qty: scaleQty(qty, baseUnit, computeVolumeRatio(activeSize, size)),
    has: Boolean(selectedItem && (existingRowsBySize?.[size.id] ?? []).some((r) => r.ingredientId === selectedItem.id)),
  }));
  const scaledToAdd = scaledOthers.filter((o) => !o.has);
  const alreadyAdded = Boolean(selectedItem && existingRows.some((r) => r.ingredientId === selectedItem.id));
  const canAdd = Boolean(selectedItem) && qty > 0 && !alreadyAdded && !fractionalWholeUnit;
  const allergenAlreadyPresent = Boolean(
    selectedItem?.allergen && existingRows.some((r) => r.allergen === selectedItem.allergen)
  );
  const scale = scaleOptions.find((o) => o.value === scalesWith);

  const handleSubmit = () => {
    if (!canAdd || !selectedItem) return;
    const baseRow: RecipeIngredientRow = {
      id: `${selectedItem.id}_${crypto.randomUUID()}`,
      ingredientId: selectedItem.id,
      inventoryCode: selectedItem.inventoryCode,
      name: selectedItem.name,
      subtitle: selectedItem.isPrep ? selectedItem.subtitle : selectedItem.inventoryCode,
      isPrep: selectedItem.isPrep,
      scalesWith,
      qty,
      unit: baseUnit,
      unitCostPerUnit: selectedItem.unitCostPerUnit,
      allergen: selectedItem.allergen,
      caffeineMg: selectedItem.caffeineMg,
    };
    onAddIngredient(baseRow, alsoAddOther && scaledToAdd.length > 0);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="add-ingredient-title">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-text/35 cursor-default" />
      <div className="relative w-full max-w-[480px] h-full bg-surface shadow-overlay flex flex-col animate-in slide-in-from-right duration-200">
        <div className="px-6 pt-6 pb-5 border-b border-border flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="add-ingredient-title" className="text-heading-m text-text">
              Add ingredient
            </h2>
            <p className="text-body-s text-text-secondary truncate">
              To {recipeName.split(" · ")[0] || "new recipe"} · {sizeLabel(activeSize)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="h-9 w-9 shrink-0 rounded-[10px] border border-border flex items-center justify-center text-text hover:bg-background-subtle cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text" />
            <input
              type="text"
              value={query}
              autoFocus
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search inventory and prep recipes"
              aria-label="Search inventory and prep recipes"
              className="w-full h-12 rounded-[12px] border-2 border-primary bg-surface pl-10 pr-28 text-body text-text outline-none"
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-caption text-text-secondary tnum">
              {filtered.length} in inventory
            </span>
          </div>

          {catalogError || filtered.length === 0 ? (
            <p className="text-body-s text-text-secondary">
              {catalogError ?? (catalog.length === 0 ? "No active ingredients in inventory yet." : "Nothing in inventory matches that.")}
            </p>
          ) : (
            <div role="radiogroup" aria-label="Ingredient" className="flex flex-col gap-2 max-h-[340px] overflow-y-auto -mx-1 px-1">
              {filtered.map((item) => {
                const selected = item.id === selectedItem?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectItem(item)}
                    className={cn(
                      "w-full text-left rounded-[12px] flex items-center justify-between gap-3 transition-colors cursor-pointer",
                      selected
                        ? "border-2 border-primary bg-surface-brand/40 px-[13px] py-[11px]"
                        : "border border-transparent px-3.5 py-3 hover:bg-background-subtle"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                          selected ? "border-primary" : "border-border-input"
                        )}
                      >
                        {selected && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-label text-text">{item.name}</span>
                          {item.tag && (
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full px-2 py-0.5 text-caption-bold",
                                item.tag.tone === "milk" && "bg-warning-surface text-warning",
                                item.tag.tone === "prep" && "bg-surface-brand text-primary",
                                item.tag.tone === "vegan" && "bg-success-surface text-success"
                              )}
                            >
                              {item.tag.label}
                            </span>
                          )}
                        </div>
                        <span className="text-caption text-text-secondary truncate">{item.subtitle}</span>
                      </div>
                    </div>
                    <span className="text-price-xs text-text whitespace-nowrap shrink-0">{item.pricePerUnitLabel}</span>
                  </button>
                );
              })}
            </div>
          )}

          <p className="text-caption text-text-secondary">
            Not in inventory?{" "}
            <Link href="/inventory" target="_blank" className="font-bold text-primary hover:underline">
              Ask Supply to add an item
            </Link>
          </p>

          {selectedItem && (
            <div className="pt-5 border-t border-border flex flex-col gap-4">
              <h3 className="text-title text-text">Amount in {activeSize.name}</h3>

              <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3">
                <FormField
                  label="Quantity"
                  htmlFor="drawer-qty"
                  error={alreadyAdded ? `Already in ${activeSize.name}; change it in the table.`
                    : fractionalWholeUnit ? "Enter a whole quantity." : undefined}
                >
                  <FormInput
                    id="drawer-qty"
                    type="number"
                    min={0}
                    step={isWholeStockUnit(baseUnit) ? 1 : "any"}
                    value={qtyText}
                    invalid={alreadyAdded || fractionalWholeUnit || !(typedQty > 0)}
                    onChange={(e) => edit({ qtyText: e.target.value })}
                    className="h-12 tnum"
                  />
                </FormField>
                <FormField label="Unit" htmlFor="drawer-unit">
                  <FormSelect
                    id="drawer-unit"
                    value={unit}
                    disabled={units.length < 2}
                    onChange={(e) => edit({ unit: e.target.value })}
                    className="h-12"
                  >
                    {units.map((u) => (
                      <option key={u.unit} value={u.unit}>
                        {u.unit}
                      </option>
                    ))}
                  </FormSelect>
                </FormField>
              </div>

              <FormField label="Scales with" htmlFor="drawer-scales" hint={scale?.hint}>
                <FormSelect id="drawer-scales" value={scalesWith} onChange={(e) => edit({ scalesWith: e.target.value })} className="h-12">
                  {scaleOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                      {opt.multipliers ? ` · ${opt.multipliers}` : ""}
                    </option>
                  ))}
                </FormSelect>
              </FormField>

              {scaledToAdd.length > 0 && (
                <Checkbox
                  checked={alsoAddOther}
                  onCheckedChange={(v) => setAlsoAddOther(Boolean(v))}
                  title={`Also add to ${scaledToAdd
                    .map((o) => `${o.size.name} (${qty > 0 ? `${formatQty(o.qty)} ${baseUnit}` : ratioLabel(computeVolumeRatio(activeSize, o.size))})`)
                    .join(", ")}`}
                  description="Scaled to each cup size in whole units; edit any size on its own tab."
                />
              )}

              <div className="rounded-[12px] bg-background-subtle px-3 py-2.5 flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-caption text-text-secondary">Adds per {activeSize.name}</span>
                  <span className="text-price-s text-text tnum">+₹{addedCost.toFixed(2)}</span>
                </div>
                {activeSize.priceInr > 0 && (
                  <div className="flex flex-col text-right">
                    <span className="text-caption text-text-secondary">Gross margin</span>
                    <span className="text-price-s text-text tnum">
                      {currentMargin.toFixed(1)}% → {newMargin.toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>

              {selectedItem.allergen && (
                <div className="rounded-[12px] bg-surface-brand/60 px-3 py-3 flex items-start gap-2.5">
                  <Info className="h-5 w-5 text-primary shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-label text-text">
                      {allergenAlreadyPresent
                        ? `${selectedItem.allergen} is already on this recipe`
                        : `Adds ${selectedItem.allergen} to this recipe`}
                    </span>
                    <span className="text-caption text-text-secondary">
                      {allergenAlreadyPresent
                        ? "No new allergen for the menu or the KDS ticket."
                        : "The menu and the KDS ticket will show it."}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-6 border-t border-border bg-surface grid grid-cols-2 gap-2">
          <Button type="button" variant="workspace" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant="default" onClick={handleSubmit} disabled={!canAdd} className="gap-1.5">
            <Plus className="h-4 w-4" />
            <span>Add to {activeSize.name}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
