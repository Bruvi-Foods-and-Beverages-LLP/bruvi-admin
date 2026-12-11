"use client";

import { Pagination, usePagination } from "@/components/ui/pagination";
import * as React from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  setSearchQuery,
  setSelectedCategory,
  setIncludeGst,
  updateCellPrice,
  fetchPricingData,
} from "@/store/slices/pricing-slice";
import { ProductImage } from "@/components/catalog/product-image";
import { Search, AlertCircle, RefreshCw, ChevronDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { deriveDynamicCityColumns, slugifyCity } from "@/lib/utils/pricing-columns";

interface PricingTableProps {
  onOpenBulkAdjust: () => void;
}

export function PricingTable({ onOpenBulkAdjust: _onOpenBulkAdjust }: PricingTableProps) {
  const dispatch = useAppDispatch();
  const {
    products,
    cityRules,
    overrides,
    categories,
    isLoading,
    error,
    searchQuery,
    selectedCategory,
    changedCells,
    includeGst,
  } = useAppSelector((state) => state.pricing);
  const stores = useAppSelector((state) => state.stores.stores);
  const cityColumns = React.useMemo(
    () => deriveDynamicCityColumns(stores, cityRules),
    [stores, cityRules]
  );
  const activeStoreCount = stores.length;

  // Filter products by search and category
  const filteredProducts = React.useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !searchQuery ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCat =
        selectedCategory === "all" ||
        p.categorySlug === selectedCategory ||
        p.categoryId === selectedCategory ||
        p.categoryName?.toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesCat;
    });
  }, [products, searchQuery, selectedCategory]);
  const pager = usePagination(filteredProducts, 10, "products");
  const resetPager = pager.reset;
  React.useEffect(() => {
    resetPager();
  }, [searchQuery, selectedCategory, resetPager]);

  if (isLoading && products.length === 0) {
    return (
      <div className="w-full flex flex-col gap-4">
        <div className="h-10 w-full flex justify-between items-center">
          <Skeleton className="h-9 w-44 rounded-xl" />
          <Skeleton className="h-9 w-36 rounded-xl" />
        </div>
        <div className="w-full rounded-2xl border border-[#dce2ea] bg-white p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error && products.length === 0) {
    return (
      <div className="w-full rounded-2xl border border-[#fee2e2] bg-[#fef2f2] p-8 text-center flex flex-col items-center justify-center gap-3">
        <AlertCircle className="w-8 h-8 text-[#ef4444]" />
        <h3 className="text-base font-bold text-[#991b1b]">Unable to load pricing matrix</h3>
        <p className="text-xs text-[#b91c1c] max-w-md">{error}</p>
        <button
          onClick={() => dispatch(fetchPricingData())}
          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f2340] text-white text-xs font-bold hover:bg-[#1c3a66] transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 1. Filter Bar & Legend Row (Figma 474:228824) */}
      <div className="w-full flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative w-[180px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => dispatch(setSearchQuery(e.target.value))}
              placeholder="Filter products"
              className="w-full h-9 pl-9 pr-3 rounded-[12px] border border-border-strong bg-background-subtle text-body-s text-text placeholder:text-text-muted focus:bg-surface focus:outline-none focus:border-primary"
            />
          </div>

          {/* Category Dropdown */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => dispatch(setSelectedCategory(e.target.value))}
              className="h-9 pl-3 pr-8 rounded-[12px] border border-border-strong bg-surface text-label text-text appearance-none focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">Category: All</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.count})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
          </div>

          {/* Legend Items */}
          <div className="flex items-center gap-4 pl-2 text-caption text-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-warning" />
              Changed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-info" />
              Rule-derived
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-success" />
              Editable
            </span>
          </div>
        </div>

        {/* Right: Prices include GST toggle (Figma 474:228850) */}
        <label className="inline-flex items-center gap-2 self-end lg:self-auto cursor-pointer select-none">
          <span className="text-label text-text">Prices include GST</span>
          <button
            type="button"
            role="switch"
            aria-checked={includeGst}
            onClick={() => dispatch(setIncludeGst(!includeGst))}
            className={cn(
              "relative inline-flex h-6 w-10 shrink-0 items-center rounded-[12px] p-0.5 transition-colors cursor-pointer",
              includeGst ? "bg-primary" : "bg-border-strong",
            )}
          >
            <span
              className={cn(
                "h-5 w-5 rounded-full bg-surface shadow-xs transition-transform",
                includeGst ? "translate-x-4" : "translate-x-0",
              )}
            />
          </button>
        </label>
      </div>

      {/* 2. Pricing Matrix Table (Figma 474:228854) */}
      <div className="w-full rounded-[16px] border border-border bg-surface overflow-hidden flex flex-col">
        <div className="w-full overflow-x-auto no-scrollbar">
          <table className="w-full min-w-[880px] text-left border-collapse">
            <thead>
              <tr className="h-12 bg-background-subtle border-b border-border">
                <th className="pl-5 pr-3 min-w-[220px] text-caption-bold uppercase tracking-[0.04em] text-text-secondary">
                  Product
                </th>
                <th className="px-2 w-[92px] text-right">
                  <div className="text-caption-bold uppercase tracking-[0.04em] text-text-secondary">Base</div>
                  <div className="text-caption text-text-muted">{activeStoreCount} {activeStoreCount === 1 ? "store" : "stores"}</div>
                </th>
                {cityColumns.map((col) => (
                  <th key={col.key} className="px-2 w-[92px] text-right">
                    <div className="text-caption-bold uppercase tracking-[0.04em] text-text-secondary truncate">
                      {col.cityName}
                    </div>
                    <div className={cn("text-caption truncate", col.isRuleDerived ? "text-info" : "text-text-muted")}>
                      {col.subtitle}
                    </div>
                  </th>
                ))}
                <th className="px-2 w-[92px] text-right">
                  <div className="text-caption-bold uppercase tracking-[0.04em] text-text-secondary">Kiosk</div>
                  <div className="text-caption text-text-muted">channel</div>
                </th>
                <th className="px-2 w-[92px] text-right">
                  <div className="text-caption-bold uppercase tracking-[0.04em] text-text-secondary">App</div>
                  <div className="text-caption text-text-muted">channel</div>
                </th>
                <th className="pl-2 pr-5 w-[76px] text-right text-caption-bold uppercase tracking-[0.04em] text-text-secondary">
                  Margin
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={4 + cityColumns.length} className="py-12 text-center text-body-s text-text-secondary">
                    No products found matching filters.
                  </td>
                </tr>
              ) : (
                pager.pageItems.map((product) => {
                  const baseRupees =
                    product.basePriceRupees || Math.round(product.basePricePaise / 100);
                  const hsnStr = String(product.hsnCode || "").trim();
                  const hsnDefaultRate =
                    hsnStr.startsWith("2202") || hsnStr.startsWith("1806")
                      ? 18
                      : hsnStr.startsWith("2009")
                      ? 12
                      : 5;
                  const taxRate =
                    product.taxRatePercent !== undefined && product.taxRatePercent !== null
                      ? Number(product.taxRatePercent)
                      : hsnDefaultRate;

                  const isBite =
                    product.categoryName?.toLowerCase().includes("bite") ||
                    product.categoryName?.toLowerCase().includes("food");
                  const isDrink = !isBite;

                  // Look up any existing store overrides for this product
                  const productOverrides = overrides.filter((o) => o.productId === product.id);
                  const findCityOverride = (citySlug: string, outletIds: string[]) => {
                    const match = productOverrides.find((o) => {
                      if (o.overridePricePaise == null) return false;
                      if (outletIds.includes(o.outletId)) return true;
                      const cityName = o.outlets?.city || o.city || "";
                      return cityName ? slugifyCity(cityName) === citySlug : false;
                    });
                    return match?.overridePricePaise != null
                      ? Math.round(match.overridePricePaise / 100)
                      : null;
                  };

                  // Recipe & cost (only available when a recipe is assigned)
                  const costPaise =
                    product.estimatedCostPaise ||
                    product.margin?.estimatedCostPaise ||
                    0;
                  const hasRecipe = Boolean(product.hasRecipe || product.recipeId || costPaise > 0);
                  const costRupees = (costPaise / 100).toFixed(2);

                  // Changed cells map keys
                  const baseKey = `${product.id}:base`;
                  const kioskKey = `${product.id}:kiosk`;
                  const appKey = `${product.id}:app`;

                  const currentBase = changedCells[baseKey] ?? baseRupees;
                  const currentKiosk = changedCells[kioskKey] ?? currentBase;
                  const currentApp = changedCells[appKey] ?? currentBase;

                  const toDisplayPrice = (exGstRupees: number) =>
                    includeGst
                      ? Math.round(exGstRupees * (1 + taxRate / 100))
                      : exGstRupees;

                  const toStoredPrice = (displayedRupees: number) =>
                    includeGst
                      ? Math.round(displayedRupees / (1 + taxRate / 100))
                      : displayedRupees;

                  // Dynamic margin % calculated on base only when recipe is assigned
                  const grossMargin =
                    hasRecipe && currentBase > 0
                      ? (((currentBase - parseFloat(costRupees)) / currentBase) * 100).toFixed(1)
                      : null;

                  return (
                    <tr
                      key={product.id}
                      className="h-[56px] hover:bg-background-subtle/50 transition-colors"
                    >
                      {/* Product identity */}
                      <td className="pl-5 pr-3 py-2">
                        <div className="flex items-center gap-3">
                          <div className="relative h-9 w-9 rounded-[12px] overflow-hidden shrink-0 border border-border bg-background-subtle">
                            <ProductImage
                              src={product.imageUrl || product.thumbnailUrl}
                              alt={product.name}
                              sizes="36px"
                            />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-label text-text truncate">
                              {product.name}
                            </span>
                            <span className="text-caption text-text-secondary truncate">
                              {product.sku} · {hasRecipe ? `cost ₹${costRupees}` : "No recipe assigned"}
                              {product.scheduledPriceRupees ? ` · sched ₹${product.scheduledPriceRupees}` : ""}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Base Price Cell */}
                      <td className="px-2 py-2">
                        <div className="flex justify-end">
                          <PriceCell
                            value={toDisplayPrice(currentBase)}
                            variant="editable"
                            isChanged={changedCells[baseKey] !== undefined}
                            onChange={(newVal) =>
                              dispatch(
                                updateCellPrice({
                                  productId: product.id,
                                  columnKey: "base",
                                  originalPriceRupees: baseRupees,
                                  newPriceRupees: toStoredPrice(newVal),
                                })
                              )
                            }
                          />
                        </div>
                      </td>

                      {/* Dynamic City Columns */}
                      {cityColumns.map((col) => {
                        const cityKey = `${product.id}:${col.key}`;
                        const rulePrice = (base: number) => {
                          let next = base;
                          if (col.deltaRupees !== 0 && isDrink) {
                            next += col.deltaRupees;
                          }
                          if (col.percentageModifier !== 0) {
                            next = Math.round(next * (1 + col.percentageModifier / 100));
                          }
                          return next;
                        };
                        const overridePrice = findCityOverride(col.citySlug, col.outletIds);
                        const defaultCity = overridePrice ?? rulePrice(baseRupees);
                        const currentCity =
                          changedCells[cityKey] ??
                          (changedCells[baseKey] !== undefined
                            ? rulePrice(currentBase)
                            : defaultCity);
                        const isRuleCell =
                          changedCells[cityKey] === undefined &&
                          overridePrice === null &&
                          col.isRuleDerived &&
                          (col.percentageModifier !== 0 || isDrink);

                        return (
                          <td key={col.key} className="px-2 py-2">
                            <div className="flex justify-end">
                              <PriceCell
                                value={toDisplayPrice(currentCity)}
                                isRuleDerived={isRuleCell}
                                isChanged={changedCells[cityKey] !== undefined}
                                onChange={(newVal) =>
                                  dispatch(
                                    updateCellPrice({
                                      productId: product.id,
                                      columnKey: col.key,
                                      originalPriceRupees: defaultCity,
                                      newPriceRupees: toStoredPrice(newVal),
                                    })
                                  )
                                }
                              />
                            </div>
                          </td>
                        );
                      })}

                      {/* Kiosk Cell */}
                      <td className="px-2 py-2">
                        <div className="flex justify-end">
                          <PriceCell
                            value={toDisplayPrice(currentKiosk)}
                            isChanged={changedCells[kioskKey] !== undefined}
                            onChange={(newVal) =>
                              dispatch(
                                updateCellPrice({
                                  productId: product.id,
                                  columnKey: "kiosk",
                                  originalPriceRupees: baseRupees,
                                  newPriceRupees: toStoredPrice(newVal),
                                })
                              )
                            }
                          />
                        </div>
                      </td>

                      {/* App Cell */}
                      <td className="px-2 py-2">
                        <div className="flex justify-end">
                          <PriceCell
                            value={toDisplayPrice(currentApp)}
                            isChanged={changedCells[appKey] !== undefined}
                            onChange={(newVal) =>
                              dispatch(
                                updateCellPrice({
                                  productId: product.id,
                                  columnKey: "app",
                                  originalPriceRupees: baseRupees,
                                  newPriceRupees: toStoredPrice(newVal),
                                })
                              )
                            }
                          />
                        </div>
                      </td>

                      {/* Margin % */}
                      <td className="pl-2 pr-5 py-2 text-right">
                        {grossMargin !== null ? (
                          <span className="text-label-semi text-text tnum">
                            {grossMargin}%
                          </span>
                        ) : (
                          <span
                            title="No recipe assigned"
                            className="group relative inline-flex items-center justify-end text-caption text-text-muted cursor-help"
                          >
                            <span>N/A</span>
                            <span
                              role="tooltip"
                              className="pointer-events-none absolute right-0 bottom-full mb-1.5 whitespace-nowrap rounded-[8px] bg-primary px-2.5 py-1 text-caption text-on-primary opacity-0 shadow-floating transition-opacity group-hover:opacity-100 z-30"
                            >
                              No recipe assigned
                            </span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {filteredProducts.length > 0 && <Pagination {...pager.paginationProps} />}
      </div>
    </div>
  );
}

interface PriceCellProps {
  value: number;
  variant?: "editable" | "default";
  isChanged?: boolean;
  isRuleDerived?: boolean;
  onChange: (val: number) => void;
}

function PriceCell({ value, variant = "default", isChanged, isRuleDerived, onChange }: PriceCellProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [tempVal, setTempVal] = React.useState(String(value));

  React.useEffect(() => {
    setTempVal(String(value));
  }, [value]);

  const handleBlur = () => {
    setIsEditing(false);
    const parsed = parseInt(tempVal.replace(/[^0-9]/g, ""), 10);
    if (!isNaN(parsed) && parsed > 0 && parsed !== value) {
      onChange(parsed);
    } else {
      setTempVal(String(value));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleBlur();
    } else if (e.key === "Escape") {
      setIsEditing(false);
      setTempVal(String(value));
    }
  };

  if (isEditing) {
    return (
      <div className="w-[84px] h-9 px-2.5 rounded-[12px] bg-surface border-[1.5px] border-primary flex items-center justify-end gap-0.5">
        <span className="text-price-xs text-text-secondary">₹</span>
        <input
          type="text"
          value={tempVal}
          onChange={(e) => setTempVal(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          autoFocus
          className="w-11 text-right text-price-xs text-text focus:outline-none tnum bg-transparent"
        />
      </div>
    );
  }

  let boxClass = "border-border bg-surface text-text";
  if (isChanged) {
    boxClass = "border-warning bg-warning-surface text-warning";
  } else if (isRuleDerived) {
    boxClass = "border-border bg-background-subtle text-text";
  } else if (variant === "editable") {
    boxClass = "border-border-strong bg-surface text-text";
  }

  return (
    <button
      type="button"
      onClick={() => setIsEditing(true)}
      title="Click to edit price"
      className={cn(
        "w-[84px] h-9 px-2.5 rounded-[12px] border text-price-xs flex items-center justify-end gap-0.5 hover:border-primary transition-colors cursor-pointer tnum",
        boxClass,
      )}
    >
      <span>₹</span>
      <span>{value}</span>
    </button>
  );
}

