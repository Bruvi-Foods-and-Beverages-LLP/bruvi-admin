"use client";

import React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { BruviIcon } from "@/components/icons";
import type {
  CmsPopularSectionConfig,
  CmsProductItem,
  CmsStoreOption,
  CmsYourUsualConfig,
} from "@/types/cms";
import { ExternalLink, Loader2 } from "lucide-react";

interface PopularUsualViewProps {
  yourUsual: CmsYourUsualConfig;
  popularConfig: CmsPopularSectionConfig;
  products: CmsProductItem[];
  stores: CmsStoreOption[];
  selectedStoreId: string | null;
  selectedStoreName: string;
  isLoading: boolean;
  isLiveApi: boolean;
  onChangeStore: (storeId: string) => void;
  onToggleYourUsual: (enabled: boolean) => void;
}

export function PopularUsualView({
  yourUsual,
  popularConfig,
  products,
  stores,
  selectedStoreId,
  selectedStoreName,
  isLoading,
  isLiveApi,
  onChangeStore,
  onToggleYourUsual,
}: PopularUsualViewProps) {
  const shortStoreName = selectedStoreName.replace(/^BRUVI\s+/i, "");

  return (
    <div className="flex flex-col gap-5">
      {/* Your Usual Card Visibility */}
      <Card className="rounded-[16px] shadow-none">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                Personalized Customer API
              </p>
              <Badge variant="brand">Dynamic per User</Badge>
            </div>
            <CardTitle className="mt-0.5 text-[18px] font-extrabold text-text">
              Your Usual Reorder Card
            </CardTitle>
            <p className="text-caption text-text-secondary mt-0.5">
              Populated automatically from each customer’s most recent order at{" "}
              <strong className="text-text">{selectedStoreName}</strong> on{" "}
              <code className="text-primary font-semibold">GET /v1/home</code>.
            </p>
          </div>
          <Switch
            checked={yourUsual.enabled}
            onCheckedChange={onToggleYourUsual}
            aria-label="Toggle Your Usual card"
          />
        </CardHeader>
      </Card>

      {/* Popular Shelf (Store-Scoped & Read-only from Home/Catalog API) */}
      <Card className="rounded-[16px] shadow-none">
        <CardHeader className="pb-3 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                  Horizontal Shelf · {popularConfig.titleTemplate}
                </p>
                <Badge variant={isLiveApi ? "success" : "warning"}>
                  {isLiveApi ? "Live Store Feed" : "Preview Fallback"}
                </Badge>
              </div>
              <CardTitle className="mt-0.5 text-[18px] font-extrabold text-text">
                Popular at {shortStoreName} ({products.length} items)
              </CardTitle>
              <p className="text-caption text-text-secondary mt-0.5">
                Ranked by 30-day sales and store availability for the selected outlet.
              </p>
            </div>

            <Link
              href="/catalog"
              className="inline-flex items-center gap-1.5 text-caption-bold text-primary hover:underline shrink-0"
            >
              <span>Manage in Catalog</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Store Selector Dropdown */}
          {stores.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1 border-t border-border/60">
              <label
                htmlFor="popular-store-select"
                className="text-caption-bold text-text-secondary whitespace-nowrap"
              >
                Previewing store:
              </label>
              <Select
                id="popular-store-select"
                leftIcon="store"
                value={selectedStoreId ?? stores[0]?.id ?? ""}
                onChange={(e) => onChangeStore(e.target.value)}
                className="h-9 sm:w-72 rounded-[10px]"
              >
                {stores.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                    {st.city ? ` · ${st.city}` : ""}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </CardHeader>

        <CardContent className="flex flex-col gap-2.5">
          {isLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-caption text-text-muted">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>Loading popular items for {shortStoreName}…</span>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-border bg-background-subtle/50 py-8 px-4 text-center">
              <p className="text-label text-text">
                No popular products found for {shortStoreName}
              </p>
              <p className="text-caption text-text-muted mt-0.5">
                Ensure products are active and available for the App channel at this outlet.
              </p>
            </div>
          ) : (
            products.map((product, idx) => (
              <div
                key={product.id}
                className="rounded-[14px] border border-border bg-white p-3 flex items-center gap-3"
              >
                <span className="text-[11px] font-bold text-text-muted tabular-nums w-5 text-center shrink-0">
                  #{idx + 1}
                </span>

                <div className="w-11 h-11 rounded-[10px] bg-surface-warm overflow-hidden shrink-0 border border-border flex items-center justify-center">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <BruviIcon
                      name={product.glyph}
                      size={20}
                      className="text-text-muted"
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-label text-text truncate">
                      {product.name}
                    </p>
                    {product.badge && (
                      <Badge variant="brand">{product.badge}</Badge>
                    )}
                  </div>
                  <p className="text-caption text-text-muted truncate">
                    {product.category} · {product.formattedPrice}
                  </p>
                </div>

                <Badge variant={product.available ? "success" : "outline"}>
                  {product.available ? "Active" : "Hidden"}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
