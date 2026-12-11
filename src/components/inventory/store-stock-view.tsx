"use client";

import * as React from "react";
import Link from "next/link";
import { BruviIcon } from "@/components/icons";
import { TableEmptyRow } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import {
  InventoryModuleHeader,
  InventoryTabBar,
} from "@/components/inventory/inventory-header-and-tabs";
import { isOperationalStock, money, useStock, useStockLocations, useOperations } from "@/lib/inventory/stock-forms";
import { cn } from "@/lib/utils/cn";
import { formatCompactStockValue, formatDateTime } from "@/lib/utils/formatters";

type StatusFilter = "all" | "below-par" | "out" | "uninitialized";
const STATUS_LABELS = { ok: "OK", low: "Low", out: "Out", uninitialized: "Awaiting stock" };

export function StoreStockView({ initialStoreId }: { initialStoreId?: string }) {
  const {locations, location, select, error, loading} = useStockLocations(initialStoreId);
  const stock = useStock(location?.id);
  const counts = useOperations("count", location?.id, !!location);
  const countedAt = new Map<string, string>();
  for (const count of counts.data ?? []) {
    if (count.status !== "posted") continue;
    for (const line of count.lines) {
      if ((countedAt.get(line.ingredient_id) ?? "") < count.updated_at) countedAt.set(line.ingredient_id, count.updated_at);
    }
  }
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [page, setPage] = React.useState(1);
  const items = stock.data ?? [];
  const recordedStock = items.filter(item => item.version > 0 && isOperationalStock(item.sku));
  const filteredItems = items.filter(item => {
    if (statusFilter === "below-par" && item.status !== "low") return false;
    if (statusFilter === "out" && item.status !== "out") return false;
    if (statusFilter === "uninitialized" && item.status !== "uninitialized") return false;
    const q = search.trim().toLowerCase();
    return item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q);
  });
  const lastPage = Math.max(1, Math.ceil(filteredItems.length / 25));
  const offset = 25 * (Math.min(page, lastPage) - 1);
  const busy = loading || (!!location && stock.isPending);
  const failure = error || stock.error;
  const stockValue = busy || failure || !recordedStock.length
    ? null
    : recordedStock.reduce((sum, item) => sum + item.on_hand * item.unit_cost_paise / 100, 0);
  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <InventoryModuleHeader
        breadcrumb="Inventory / Store stock"
        title={`${location?.name ?? "Store"} stock`}
        actions={location && (
          <>
            <Button asChild variant="workspace" size="compact">
              <Link href={`/inventory/counts?store=${location.id}&new=1`}>Start count</Link>
            </Button>
            <Button asChild size="compact">
              <Link href={`/inventory/transfers?new=1&to=${location?.id}`}>
                Request transfer
              </Link>
            </Button>
          </>
        )}
      />

      <InventoryTabBar active="store-stock" />

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Store Select */}
          <Select
            leftIcon="store"
            aria-label="Select store"
            value={location?.id ?? ""}
            onChange={(e) => { select(e.target.value); setPage(1); }}
          >
            {!location && <option value="">Select store</option>}
            {locations.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name} · {branch.code}
              </option>
            ))}
          </Select>

          {/* Search Input */}
          <div className="relative flex items-center w-full sm:w-[320px]">
            <BruviIcon
              name="search"
              size={16}
              className="pointer-events-none absolute left-3 text-text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {setSearch(e.target.value); setPage(1);}}
              placeholder="Search ingredients"
              className="h-9 w-full pl-9 pr-3 rounded-[12px] border border-border-input bg-white text-[14px] font-normal text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-focus"
            />
          </div>

          {/* Status Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: `All · ${items.length}` },
                { id: "below-par", label: `Below par · ${items.filter(i => i.status === "low").length}` },
                { id: "out", label: `Out · ${items.filter(i => i.status === "out").length}` },
                { id: "uninitialized", label: `Awaiting stock · ${items.filter(i => i.status === "uninitialized").length}` },
              ] as Array<{ id: StatusFilter; label: string }>
            ).map((chip) => {
              const active = statusFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {setStatusFilter(chip.id); setPage(1);}}
                  className={cn(
                    "h-9 px-3 rounded-[18px] text-[14px] font-bold transition-colors cursor-pointer",
                    active
                      ? "bg-primary text-white"
                      : "bg-white border border-border text-text hover:bg-background-subtle",
                  )}
                >
                  {chip.label}
                </button>
              );
            })}

          </div>
        </div>

        <span className="text-[14px] font-normal text-text-muted tnum shrink-0">
          Stock value{" "}
          <strong className="font-extrabold text-text" title={stockValue === null ? undefined : `₹${money(stockValue)}`}>
            {stockValue === null ? "—" : formatCompactStockValue(stockValue)}
          </strong>
        </span>
      </div>

      {/* Store Stock Table */}
      <Card className="rounded-[16px] shadow-none overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse">
            <thead>
              <tr className="h-9 border-b border-border bg-background-subtle text-left text-[11px] font-bold uppercase tracking-[0.04em] text-text-muted">
                <th className="py-2 pl-5 pr-3">Ingredient</th>
                <th className="py-2 px-3">Unit</th>
                <th className="py-2 px-3 text-right">On hand</th>
                <th className="py-2 px-3 text-right">Par</th>
                <th className="py-2 px-3 text-right">Reorder</th>
                <th className="py-2 px-3 text-right">Use / day</th>
                <th className="py-2 px-3 text-right">Cover</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">Counted</th>
                <th className="py-2 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredItems.slice(offset, offset + 25).map((item) => (
                <tr
                  key={item.ingredient_id}
                  className="hover:bg-background-subtle/60 transition-colors"
                >
                  <td className="py-3.5 pl-5 pr-3">
                    <Link
                      href={
                        location?.id
                          ? `/inventory/ingredients/${item.ingredient_id}?store=${encodeURIComponent(location.id)}`
                          : `/inventory/ingredients/${item.ingredient_id}`
                      }
                      className="block group"
                    >
                      <p className="text-[14px] font-bold text-text group-hover:text-primary">
                        {item.name}
                      </p>
                      <p className="text-[12px] text-text-muted">
                        {item.sku}
                      </p>
                    </Link>
                  </td>
                  <td className="py-3.5 px-3 text-[14px] font-normal text-text-muted lowercase">
                    {item.unit}
                  </td>
                  <td
                    className={cn(
                      "py-3.5 px-3 text-right font-display text-[14px] font-extrabold tnum",
                      item.status === "out"
                        ? "text-error"
                        : item.status === "low"
                          ? "text-warning"
                          : "text-text",
                    )}
                  >
                    {item.version > 0 ? item.on_hand : "—"}
                  </td>
                  <td className="py-3.5 px-3 text-right text-[14px] font-semibold text-text tnum">
                    {item.par_level ?? item.reorder_level}
                  </td>
                  <td className="py-3.5 px-3 text-right text-[14px] font-semibold text-text tnum">
                    {item.reorder_level}
                  </td>
                  <td className="py-3.5 px-3 text-right text-[14px] font-semibold text-text tnum">
                    {item.use_per_day && item.use_per_day > 0 ? item.use_per_day : "—"}
                  </td>
                  <td
                    className={cn(
                      "py-3.5 px-3 text-right text-[14px] font-bold tnum",
                      item.status === "out"
                        ? "text-error"
                        : item.status === "low"
                          ? "text-warning"
                          : "text-text",
                    )}
                  >
                    {item.cover_days != null ? `${item.cover_days} d` : "—"}
                  </td>
                  <td className="py-3.5 px-3">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-xl px-2.5 py-0.5 text-[12px] font-bold",
                        item.status === "out" && "bg-error-surface text-error",
                        item.status === "low" && "bg-warning-surface text-warning",
                        item.status === "ok" && "bg-success-surface text-success",
                        item.status === "uninitialized" && "bg-background-subtle text-text-muted",
                      )}
                    >
                      {STATUS_LABELS[item.status]}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-[14px] font-normal text-text-muted whitespace-nowrap">
                    {countedAt.has(item.ingredient_id) ? formatDateTime(countedAt.get(item.ingredient_id)!) : counts.error ? "Unavailable" : "—"}
                  </td>
                  <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3 text-[14px] font-bold">
                      <Link
                        href={`/inventory/adjust?store=${location?.id}&item=${item.ingredient_id}`}
                        className="text-text hover:text-primary"
                      >
                        Adjust
                      </Link>
                      <Link
                        href={`/inventory/transfers?new=1&to=${location?.id}&item=${item.ingredient_id}`}
                        className="text-primary hover:text-primary-pressed"
                      >
                        Transfer
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <TableEmptyRow
                  colSpan={10}
                  title={failure ? "Could not load stock" : busy ? "Loading stock…" : !location ? "Select an available store" : "No ingredients match these filters"}
                  description={failure?.message ?? (busy ? "Retrieving store balances." : "Choose a store or adjust your filters.")}
                  filterChips={[
                    ...(statusFilter !== "all"
                      ? [
                          {
                            id: "status",
                            label: `Status: ${statusFilter === "below-par" ? "Below par" : STATUS_LABELS[statusFilter]}`,
                            onRemove: () => setStatusFilter("all"),
                          },
                        ]
                      : []),
                    ...(search.trim()
                      ? [
                          {
                            id: "search",
                            label: `Search: “${search.trim()}”`,
                            onRemove: () => setSearch(""),
                          },
                        ]
                      : []),
                  ]}
                  actionLabel={search || statusFilter !== "all" ? "Clear all filters" : undefined}
                  onAction={() => {
                    setSearch("");
                    setStatusFilter("all");
                    setPage(1);
                  }}
                  secondaryActionLabel={
                    statusFilter !== "all" ? "Show all statuses" : undefined
                  }
                  onSecondaryAction={
                    statusFilter !== "all"
                      ? () => setStatusFilter("all")
                      : undefined
                  }
                />
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="px-5 py-3.5 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-text-muted">
          <span>
            {filteredItems.length ? offset + 1 : 0}–{Math.min(offset + 25, filteredItems.length)} of {filteredItems.length} ingredients
          </span>
          <div className="flex items-center gap-3 text-[14px] font-bold">
            <button
              type="button"
              disabled={offset === 0}
              onClick={() => setPage(Math.max(1, offset / 25))}
              className="text-primary disabled:text-text-muted disabled:opacity-50 cursor-pointer"
            >
              ← Prev
            </button>
            <button
              type="button"
              disabled={page >= lastPage}
              onClick={() => setPage(Math.min(lastPage, page + 1))}
              className="text-primary hover:text-primary-pressed cursor-pointer disabled:text-text-muted disabled:opacity-50"
            >
              Next →
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
