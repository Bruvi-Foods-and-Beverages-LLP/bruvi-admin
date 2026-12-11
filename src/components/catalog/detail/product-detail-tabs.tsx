"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardEmpty, CardError } from "@/components/ui/card-states";
import { KpiCard } from "@/components/ui/kpi-card";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { RecipeIngredientsTable } from "@/components/recipes/detail/recipe-ingredients-table";
import { RecipeMethodCard } from "@/components/recipes/detail/recipe-method-card";
import { CatalogApi } from "@/lib/api/catalog";
import { useRecipeDetail } from "@/lib/recipes/queries";
import { formatINR } from "@/lib/utils/formatters";
import { isCatalogUuid } from "@/lib/catalog/product-customizations";
import type { ProductDetail, ProductPerformanceFilters } from "@/types/catalog";

const tableHeader = "border-b border-border bg-background-subtle text-left text-caption-bold uppercase text-text-secondary";
const cell = "px-5 py-3 text-body-s";

export function ProductRecipeTab({ product }: { product: ProductDetail }) {
  const recipeId = product.recipeId ?? "";
  const query = useRecipeDetail(isCatalogUuid(recipeId) ? recipeId : "");
  const [size, setSize] = useState("");
  if (!recipeId) {
    return <Card className="rounded-[16px] shadow-none"><CardEmpty icon="flask" title="No recipe linked" description="Link this product when you create a recipe." actionLabel="Open Recipes" actionHref="/recipes" /></Card>;
  }
  if (query.error) return <CardError title="Could not load the linked recipe"
    message={query.error instanceof Error ? query.error.message : "The recipe could not be loaded."}
    onRetry={() => void query.refetch()} />;
  if (!query.data) return <Skeleton className="h-64 rounded-[16px]" />;

  const recipe = query.data;
  const formulation = recipe.sizesFormulations.find((item) => item.code === (size || recipe.activeSize)) ?? recipe.sizesFormulations[0] ?? null;
  return (
    <section className="flex flex-col gap-5">
      <Card className="flex flex-wrap items-end justify-between gap-4 rounded-[16px] p-5 shadow-none">
        <div>
          <h2 className="font-sans text-[18px] leading-[26px] font-extrabold">{recipe.name}</h2>
          <p className="text-body-s text-text-secondary">{recipe.version} · {recipe.stationDetail} · {recipe.owner}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {formulation && (
            <Select aria-label="Recipe size" value={formulation.code} onChange={(event) => setSize(event.target.value)}>
              {recipe.sizesFormulations.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
            </Select>
          )}
          <Button asChild size="compact" variant="workspace"><Link href={`/recipes/${recipe.id}`}>Open recipe</Link></Button>
        </div>
      </Card>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <RecipeIngredientsTable formulation={formulation} />
        <RecipeMethodCard {...recipe.method} />
      </div>
    </section>
  );
}

export function ProductAvailabilityTab({ product }: { product: ProductDetail }) {
  const channels = [
    { name: "Counter", enabled: product.channelCounter },
    { name: "Kiosk", enabled: product.channelKiosk },
    { name: "App", enabled: product.channelApp },
    { name: "QR", enabled: product.channelQr },
  ];
  return (
    <section className="flex flex-col gap-5">
      <Card className="rounded-[16px] p-5 shadow-none">
        <h2 className="font-sans text-[18px] leading-[26px] font-extrabold">Sales channels</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          {channels.map(({ name, enabled }) => (
            <div key={name}>
              <dt className="text-caption text-text-secondary">{name}</dt>
              <dd className={enabled ? "text-label text-success" : "text-label text-text-muted"}>{enabled ? "Enabled" : "Disabled"}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card className="rounded-[16px] shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
          <div>
            <h2 className="font-sans text-[18px] leading-[26px] font-extrabold">Store rollout · {product.storeIds.length}</h2>
            <p className="text-caption text-text-secondary">Availability, channel overrides, and prices by store</p>
          </div>
          <Button asChild size="compact" variant="workspace"><Link href="/catalog/store-overrides">Manage overrides</Link></Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px]">
            <thead className={tableHeader}><tr>
              {["Store", "City", "Configured availability", "Channels", "Price"].map((label) => <th key={label} scope="col" className="h-9 px-5">{label}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-border">
              {product.overrides.map((row) => (
                <tr key={row.outletId}>
                  <td className="px-5 py-3 text-label">{row.outletName || row.outletCode || row.outletId}</td>
                  <td className={cell}>{row.city || "—"}</td>
                  <td className={cell}>{row.isAvailable ? "Available" : row.autoHiddenReason || "Hidden"}</td>
                  <td className={cell}>{[row.channelCounter && "Counter", row.channelKiosk && "Kiosk", row.channelApp && "App", row.channelQr && "QR"].filter(Boolean).join(" · ") || "—"}</td>
                  <td className={cell}>{row.overridePricePaise == null ? "Base price" : formatINR(row.overridePricePaise / 100)}</td>
                </tr>
              ))}
              {product.overrides.length === 0 && <tr><td colSpan={5}><CardEmpty icon="store" title="No stores in this product’s rollout" /></td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}

export function ProductPerformanceTab({ product }: { product: ProductDetail }) {
  const [days, setDays] = useState(7);
  const [channel, setChannel] = useState<ProductPerformanceFilters["channel"]>();
  const [outlet, setOutlet] = useState("");
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["catalog", "product-performance", product.id, days, channel, outlet],
    queryFn: () => CatalogApi.getProductPerformance(product.id, {
      days, channel, outletIds: outlet ? [outlet] : undefined,
    }),
    refetchInterval: 30_000,
  });

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Period" value={days} onChange={(event) => setDays(Number(event.target.value))}>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
        </Select>
        <Select aria-label="Sales channel" value={channel ?? ""} onChange={(event) => setChannel((event.target.value || undefined) as ProductPerformanceFilters["channel"])}>
          <option value="">All channels</option>
          {["APP", "QR", "KIOSK", "POS", "COUNTER"].map((value) => <option key={value} value={value}>{value}</option>)}
        </Select>
        <Select aria-label="Outlet" value={outlet} onChange={(event) => setOutlet(event.target.value)}>
          <option value="">All stores</option>
          {product.overrides.map((row) => <option key={row.outletId} value={row.outletId}>{row.outletName || row.outletCode || row.outletId}</option>)}
        </Select>
      </div>
      {error && <CardError title="Could not refresh performance" message={error.message} onRetry={() => void refetch()} />}
      {isLoading && <Skeleton className="h-56 rounded-[16px]" />}
      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Units today" value={String(data.soldToday)} />
            <KpiCard label="Orders today" value={String(data.ordersToday)} />
            <KpiCard label="Revenue today" value={formatINR(data.revenueTodayRupees)} />
            <KpiCard label="Refund rate" value={data.refunds.refundRatePercent == null ? "—" : `${data.refunds.refundRatePercent}%`} />
          </div>
          <Card className="rounded-[16px] shadow-none">
            <div className="px-5 py-4">
              <h2 className="font-sans text-[18px] leading-[26px] font-extrabold">Daily sales</h2>
              <p className="text-caption text-text-secondary">{data.scope.label} · {data.margin.percent == null ? "Margin unavailable" : `${data.margin.percent}% margin (${data.margin.basis === "REALISED_30D" ? "realised" : "recipe estimate"})`}</p>
            </div>
            <table className="w-full">
              <thead className={tableHeader}><tr>{["Date", "Units sold", "Revenue"].map((label) => <th key={label} scope="col" className="h-9 px-5">{label}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">
                {data.series.map((day) => <tr key={day.date}><td className={cell}>{day.date}</td><td className={cell}>{day.units}</td><td className={cell}>{formatINR(day.revenueRupees)}</td></tr>)}
                {data.series.length === 0 && <tr><td colSpan={3}><CardEmpty icon="search" title="No sales in this period" /></td></tr>}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </section>
  );
}
