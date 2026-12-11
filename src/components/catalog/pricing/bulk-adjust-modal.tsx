"use client";

import * as React from "react";
import { X, Sparkles, ChevronDown } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store";
import { setBulkAdjustOpen, applyBulkAdjust } from "@/store/slices/pricing-slice";
import { deriveDynamicCityColumns, formatPricingColumnLabel } from "@/lib/utils/pricing-columns";

export function BulkAdjustModal() {
  const dispatch = useAppDispatch();
  const { isBulkAdjustOpen, products, cityRules } = useAppSelector((state) => state.pricing);
  const stores = useAppSelector((state) => state.stores.stores);
  const cityColumns = React.useMemo(
    () => deriveDynamicCityColumns(stores, cityRules),
    [stores, cityRules]
  );

  const [priceList, setPriceList] = React.useState<string>("base");
  const [adjustText, setAdjustText] = React.useState<string>("+₹10");
  const [applyScope, setApplyScope] = React.useState<"DRINKS" | "BITES" | "SELECTED" | "ALL">("DRINKS");

  if (!isBulkAdjustOpen) return null;

  const drinksCount = products.filter(
    (p) => !p.categoryName?.toLowerCase().includes("bite") && !p.categoryName?.toLowerCase().includes("food")
  ).length;
  const bitesCount = products.length - drinksCount;

  const handleApply = () => {
    let adjustType: "ADD_FLAT" | "PERCENTAGE" = "ADD_FLAT";
    let adjustValue = 0;

    const trimmed = adjustText.trim();
    if (trimmed.includes("%")) {
      adjustType = "PERCENTAGE";
      adjustValue = parseFloat(trimmed.replace(/[^0-9.-]/g, "")) || 0;
      if (trimmed.startsWith("-")) adjustValue = -Math.abs(adjustValue);
    } else {
      adjustType = "ADD_FLAT";
      adjustValue = parseFloat(trimmed.replace(/[^0-9.-]/g, "")) || 0;
      if (trimmed.startsWith("-")) adjustValue = -Math.abs(adjustValue);
    }

    dispatch(
      applyBulkAdjust({
        targetColumn: priceList,
        adjustType,
        adjustValue,
        applyScope,
      })
    );
    dispatch(setBulkAdjustOpen(false));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-[400px] rounded-[16px] bg-surface p-6 shadow-overlay border border-border flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-text">
            Bulk adjust
          </h2>
          <button
            type="button"
            onClick={() => dispatch(setBulkAdjustOpen(false))}
            className="p-1 rounded-[12px] text-text-secondary hover:bg-background-subtle hover:text-text transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Controls */}
        <div className="flex flex-col gap-4">
          {/* 1. Price List */}
          <div className="flex flex-col gap-1.5">
            <label className="text-caption-bold text-text-secondary">
              Price list
            </label>
            <div className="relative">
              <select
                value={priceList}
                onChange={(e) => setPriceList(e.target.value)}
                className="w-full h-10 pl-3 pr-8 rounded-[12px] border border-border-strong bg-surface text-body-s text-text appearance-none focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="base">Base (All stores)</option>
                {cityColumns.map((col) => (
                  <option key={col.key} value={col.key}>
                    {col.cityName}
                  </option>
                ))}
                <option value="kiosk">Kiosk</option>
                <option value="app">App</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
            </div>
          </div>

          {/* 2. Adjust By */}
          <div className="flex flex-col gap-1.5">
            <label className="text-caption-bold text-text-secondary">
              Adjust by
            </label>
            <input
              type="text"
              value={adjustText}
              onChange={(e) => setAdjustText(e.target.value)}
              placeholder="+₹10 or +5%"
              className="w-full h-10 px-3 rounded-[12px] border border-border-strong bg-surface text-label text-text focus:outline-none focus:border-primary"
            />
          </div>

          {/* 3. Apply to scope */}
          <div className="flex flex-col gap-1.5">
            <label className="text-caption-bold text-text-secondary">
              Apply to
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-background-subtle rounded-[12px]">
              <button
                type="button"
                onClick={() => setApplyScope("DRINKS")}
                className={`h-8 text-caption-bold rounded-[8px] transition-colors cursor-pointer ${
                  applyScope === "DRINKS"
                    ? "bg-surface text-text shadow-raised"
                    : "text-text-secondary hover:text-text"
                }`}
              >
                Drinks · {drinksCount}
              </button>
              <button
                type="button"
                onClick={() => setApplyScope("BITES")}
                className={`h-8 text-caption-bold rounded-[8px] transition-colors cursor-pointer ${
                  applyScope === "BITES"
                    ? "bg-surface text-text shadow-raised"
                    : "text-text-secondary hover:text-text"
                }`}
              >
                Bites · {bitesCount}
              </button>
              <button
                type="button"
                onClick={() => setApplyScope("ALL")}
                className={`h-8 text-caption-bold rounded-[8px] transition-colors cursor-pointer ${
                  applyScope === "ALL"
                    ? "bg-surface text-text shadow-raised"
                    : "text-text-secondary hover:text-text"
                }`}
              >
                All · {products.length}
              </button>
            </div>
          </div>

          {/* Preview Card (Figma 474:229036) */}
          <div className="rounded-[12px] bg-warning-surface p-3 flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-caption-bold text-warning">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {adjustText} to {formatPricingColumnLabel(priceList, cityColumns)} ·{" "}
                {applyScope === "DRINKS" ? drinksCount : applyScope === "BITES" ? bitesCount : products.length}{" "}
                products
              </span>
            </div>
            <p className="text-caption text-text-secondary leading-relaxed">
              Updates active prices in grid. Preview and publish when ready.
            </p>
          </div>
        </div>

        {/* Footer CTAs */}
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => dispatch(setBulkAdjustOpen(false))}
            className="h-10 px-4 rounded-[12px] text-label text-text-secondary hover:bg-background-subtle transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="h-10 px-4 rounded-[12px] text-label bg-primary text-on-primary hover:bg-primary-pressed transition-colors cursor-pointer"
          >
            Apply to grid
          </button>
        </div>
      </div>
    </div>
  );
}

