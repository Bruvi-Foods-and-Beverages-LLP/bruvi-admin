"use client";

import * as React from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchPricingData, setBulkAdjustOpen } from "@/store/slices/pricing-slice";
import { fetchStores } from "@/store/slices/stores-slice";
import { deriveDynamicCityColumns } from "@/lib/utils/pricing-columns";
import { CatalogPageHeader } from "@/components/catalog/catalog-page-header";
import { PricingTable } from "@/components/catalog/pricing/pricing-table";
import { BulkAdjustModal } from "@/components/catalog/pricing/bulk-adjust-modal";
import { PricingBottomBar } from "@/components/catalog/pricing/pricing-bottom-bar";
import { Download, SlidersHorizontal } from "lucide-react";

export default function PricingPage() {
  const dispatch = useAppDispatch();
  const { products, cityRules } = useAppSelector((state) => state.pricing);
  const stores = useAppSelector((state) => state.stores.stores);
  const cityColumns = React.useMemo(
    () => deriveDynamicCityColumns(stores, cityRules),
    [stores, cityRules]
  );

  React.useEffect(() => {
    dispatch(fetchPricingData());
    dispatch(fetchStores());
  }, [dispatch]);

  const handleExportCSV = () => {
    const cityHeaders = cityColumns.map((c) => c.cityName).join(",");
    let csv = `SKU,Product,Category,BasePrice${cityHeaders ? `,${cityHeaders}` : ""},Margin\n`;
    products.forEach((p) => {
      const base = p.basePriceRupees || Math.round(p.basePricePaise / 100);
      const isDrink = !p.categoryName?.toLowerCase().includes("bite");
      const cityValues = cityColumns
        .map((c) => {
          let price = base;
          if (c.deltaRupees !== 0 && isDrink) price += c.deltaRupees;
          if (c.percentageModifier !== 0) price = Math.round(price * (1 + c.percentageModifier / 100));
          return price;
        })
        .join(",");
      const hasRecipe = Boolean(
        p.hasRecipe || p.recipeId || p.estimatedCostPaise || p.margin?.estimatedCostPaise
      );
      const margin = hasRecipe ? `${p.grossMarginPercent ?? 0}%` : "N/A";
      csv += `"${p.sku}","${p.name}","${p.categoryName || ""}",${base}${cityValues ? `,${cityValues}` : ""},${margin}\n`;
    });

    const encodedUri = encodeURI(`data:text/csv;charset=utf-8,${csv}`);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `bruvi-pricing-matrix-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const headerActions = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleExportCSV}
        className="h-9 px-[17.5px] rounded-[12px] border-[1.5px] border-border-input bg-surface text-label text-text hover:bg-background-subtle transition-colors inline-flex items-center gap-2 cursor-pointer"
      >
        <Download className="w-4 h-4 text-text-secondary" />
        <span>Export</span>
      </button>

      <button
        type="button"
        onClick={() => dispatch(setBulkAdjustOpen(true))}
        className="h-9 px-4 rounded-[12px] bg-primary hover:bg-primary-pressed text-label text-on-primary transition-colors inline-flex items-center gap-2 cursor-pointer"
      >
        <SlidersHorizontal className="w-4 h-4" />
        <span>Bulk adjust</span>
      </button>
    </div>
  );

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between">
      <div className="w-full flex-1 pb-8 flex flex-col gap-6">
        {/* 1. Header (Figma 474:228805) */}
        <CatalogPageHeader
          activeNavTab="Pricing"
          breadcrumb="Catalog / Pricing"
          title="Pricing"
          actions={headerActions}
        />

        {/* 2. Pricing Matrix Table Card with Inline Editing & Filters */}
        <PricingTable onOpenBulkAdjust={() => dispatch(setBulkAdjustOpen(true))} />
      </div>

      {/* 3. Bulk Adjust Modal (Figma 474:229009) */}
      <BulkAdjustModal />

      {/* 4. Sticky Floating Changes Bar (Figma 474:229044) */}
      <PricingBottomBar />
    </div>
  );
}
