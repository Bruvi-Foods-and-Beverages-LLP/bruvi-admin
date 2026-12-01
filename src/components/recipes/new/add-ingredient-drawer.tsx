"use client";

import * as React from "react";
import { Info, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils/cn";
import {
  computeMarginPercent,
  computeSizeCost,
  computeVolumeRatio,
  INVENTORY_CATALOG_OPTIONS,
  type InventoryCatalogOption,
  type RecipeIngredientRow,
  type RecipeSizeConfig,
} from "./types";

interface AddIngredientDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  recipeName: string;
  activeSize: RecipeSizeConfig;
  otherSize?: RecipeSizeConfig;
  existingRows: RecipeIngredientRow[];
  onAddIngredient: (
    row: RecipeIngredientRow,
    alsoAddToOtherSize?: { sizeId: string; row: RecipeIngredientRow }
  ) => void;
}

const SCALE_CHOICES = [
  "Cream cap · ×0 / 0.6 / 1 / 1.4",
  "Strength",
  "Sweetness",
  "Ice level",
  "Fixed",
];

const UNIT_CHOICES = ["ml", "g", "set", "pcs"];

export function AddIngredientDrawer({
  isOpen,
  onClose,
  recipeName,
  activeSize,
  otherSize,
  existingRows,
  onAddIngredient,
}: AddIngredientDrawerProps) {
  const [query, setQuery] = React.useState("cream");
  const [selectedId, setSelectedId] = React.useState<string>(
    INVENTORY_CATALOG_OPTIONS[0].id
  );
  const [qty, setQty] = React.useState<number>(20);
  const [unit, setUnit] = React.useState<string>("ml");
  const [scalesWith, setScalesWith] = React.useState<string>(
    "Cream cap · ×0 / 0.6 / 1 / 1.4"
  );
  const [alsoAddOther, setAlsoAddOther] = React.useState<boolean>(true);
  const [supplyRequested, setSupplyRequested] = React.useState<boolean>(false);

  React.useEffect(() => {
    if (isOpen) {
      setSupplyRequested(false);
    }
  }, [isOpen]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return INVENTORY_CATALOG_OPTIONS;
    return INVENTORY_CATALOG_OPTIONS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.inventoryCode.toLowerCase().includes(q)
    );
  }, [query]);

  const selectedItem: InventoryCatalogOption =
    filtered.find((item) => item.id === selectedId) ??
    filtered[0] ??
    INVENTORY_CATALOG_OPTIONS[0];

  const handleSelectItem = (item: InventoryCatalogOption) => {
    setSelectedId(item.id);
    setQty(item.defaultQty);
    setUnit(item.defaultUnit);
    setScalesWith(item.defaultScalesWith);
  };

  if (!isOpen) return null;

  const addedCost = Number((qty * selectedItem.unitCostPerUnit).toFixed(2));
  const currentCost = computeSizeCost(existingRows);
  const currentMargin = computeMarginPercent(activeSize.priceInr, currentCost);
  const newMargin = computeMarginPercent(activeSize.priceInr, currentCost + addedCost);
  const ratio = otherSize ? computeVolumeRatio(activeSize, otherSize) : 0.7;
  const scaledOtherQty = Math.max(1, Math.round(qty * ratio));

  const allergenAlreadyPresent =
    selectedItem.allergen &&
    existingRows.some((r) => r.allergen === selectedItem.allergen);

  const handleSubmit = () => {
    const baseRow: RecipeIngredientRow = {
      id: `${selectedItem.id}_${Date.now()}`,
      inventoryCode: selectedItem.inventoryCode,
      name: selectedItem.name,
      subtitle: selectedItem.inventoryCode,
      isPrep: selectedItem.isPrep,
      scalesWith: scalesWith.split(" · ")[0] || "Fixed",
      qty,
      unit,
      unitCostPerUnit: selectedItem.unitCostPerUnit,
      allergen: selectedItem.allergen,
      caffeineMg: selectedItem.caffeineMg,
    };

    const otherPayload =
      alsoAddOther && otherSize
        ? {
            sizeId: otherSize.id,
            row: {
              ...baseRow,
              id: `${baseRow.id}_${otherSize.id}`,
              qty: unit === "set" ? qty : scaledOtherQty,
            },
          }
        : undefined;

    onAddIngredient(baseRow, otherPayload);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-text/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-ingredient-title"
    >
      <div className="w-full max-w-[460px] h-full bg-surface shadow-overlay flex flex-col border-l border-border animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-border flex items-start justify-between gap-4">
          <div>
            <h2 id="add-ingredient-title" className="text-heading-s text-text">
              Add ingredient
            </h2>
            <p className="text-caption text-text-muted mt-0.5">
              To {recipeName || "New recipe"} · {activeSize.name} · {activeSize.volumeLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="h-8 w-8 rounded-[10px] flex items-center justify-center text-text-muted hover:text-text hover:bg-background-subtle cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
          {/* Search Inventory */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search inventory or prep recipes..."
              className="w-full h-10 rounded-[12px] border-2 border-primary bg-surface pl-9 pr-28 text-body-s text-text outline-none"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-caption text-text-muted tnum">
              {filtered.length} in inventory
            </span>
          </div>

          {/* Results List */}
          <div className="flex flex-col gap-2">
            {filtered.map((item) => {
              const selected = item.id === selectedItem.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectItem(item)}
                  className={cn(
                    "w-full text-left rounded-[12px] p-3.5 flex items-start justify-between gap-3 transition-all cursor-pointer",
                    selected
                      ? "border-2 border-primary bg-surface-brand/40"
                      : "border border-border bg-surface hover:bg-background-subtle"
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={cn(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                        selected ? "border-primary" : "border-border-input"
                      )}
                    >
                      {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
                    </span>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-label text-text">{item.name}</span>
                        {item.tag && (
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2 py-0.5 text-caption-bold",
                              item.tag.tone === "milk" && "bg-warning-surface text-warning",
                              item.tag.tone === "prep" && "bg-info-surface text-info",
                              item.tag.tone === "vegan" && "bg-success-surface text-success"
                            )}
                          >
                            {item.tag.label}
                          </span>
                        )}
                      </div>
                      <span className="text-caption text-text-muted truncate">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <span className="text-label text-text whitespace-nowrap tnum shrink-0">
                    {item.pricePerUnitLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="text-caption text-text-muted">
            Not in inventory?{" "}
            <button
              type="button"
              onClick={() => setSupplyRequested(true)}
              className="text-label text-primary hover:underline cursor-pointer"
            >
              {supplyRequested ? "Request sent to Supply ✓" : "Ask Supply to add an item"}
            </button>
          </div>

          {/* Amount in Size */}
          <div className="pt-4 border-t border-border flex flex-col gap-4">
            <h3 className="text-title text-text">Amount in {activeSize.name}</h3>

            <div className="grid grid-cols-[minmax(0,1fr)_100px] gap-3">
              <FormField label="Quantity" htmlFor="drawer-qty">
                <FormInput
                  id="drawer-qty"
                  type="number"
                  min={0}
                  step="any"
                  value={qty}
                  onChange={(e) => setQty(Math.max(0, Number(e.target.value) || 0))}
                  className="tnum"
                />
              </FormField>

              <FormField label="Unit" htmlFor="drawer-unit">
                <FormSelect
                  id="drawer-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                >
                  {UNIT_CHOICES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </FormSelect>
              </FormField>
            </div>

            <FormField
              label="Scales with"
              htmlFor="drawer-scales"
              hint="Follows the customer's modifier choice when scaling this ingredient."
            >
              <FormSelect
                id="drawer-scales"
                value={scalesWith}
                onChange={(e) => setScalesWith(e.target.value)}
              >
                {SCALE_CHOICES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </FormSelect>
            </FormField>

            {otherSize && (
              <Checkbox
                checked={alsoAddOther}
                onCheckedChange={(v) => setAlsoAddOther(Boolean(v))}
                title={`Also add to ${otherSize.name} at ×${ratio} (${scaledOtherQty} ${unit})`}
              />
            )}

            {/* Cost & Margin Impact Summary */}
            <div className="rounded-[12px] bg-background-subtle border border-border p-3.5 flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <span className="text-caption text-text-muted">Adds per {activeSize.name}</span>
                <span className="text-price-s text-text tnum">+₹{addedCost.toFixed(2)}</span>
              </div>
              <div className="flex flex-col text-right">
                <span className="text-caption text-text-muted">Gross margin</span>
                <span className="text-price-s text-text tnum">
                  {currentMargin.toFixed(1)}% → {newMargin.toFixed(1)}%
                </span>
              </div>
            </div>

            {selectedItem.allergen && (
              <div className="rounded-[12px] bg-info-surface/70 border border-info/20 p-3.5 flex items-start gap-2.5">
                <Info className="h-4 w-4 text-info shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="text-label text-text">
                    {allergenAlreadyPresent
                      ? `${selectedItem.allergen} is already on this recipe`
                      : `Adds ${selectedItem.allergen} allergen`}
                  </span>
                  <span className="text-caption text-text-muted">
                    {allergenAlreadyPresent
                      ? "No new allergen for the menu or the KDS ticket."
                      : "Shown on the menu and highlighted on KDS tickets."}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-4 border-t border-border bg-surface grid grid-cols-2 gap-3">
          <Button type="button" variant="workspace" size="compact" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={handleSubmit}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Add to {activeSize.name}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
