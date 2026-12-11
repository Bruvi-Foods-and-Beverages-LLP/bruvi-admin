"use client";

import * as React from "react";
import Link from "next/link";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  InventoryModuleHeader,
  InventoryTabBar,
} from "@/components/inventory/inventory-header-and-tabs";
import { useInventory, downloadInventoryCsv } from "@/lib/inventory/use-inventory";
import type { InventoryOverview } from "@/lib/inventory/dashboard-types";
import { COVERAGE_COLUMN_LIMIT, InventoryCoverageTable } from "./inventory-coverage-table";
import { InventoryEmptyState, InventoryQueryState } from "./inventory-query-state";
import { cn } from "@/lib/utils/cn";
import { formatCompactStockValue, formatDateTime } from "@/lib/utils/formatters";
import { useAppStore } from "@/stores/use-app-store";
import { useStoresStore } from "@/stores/use-stores-store";

export function InventoryOverviewView() {
  const [exportNotice, setExportNotice] = React.useState(false);
  const activeStoreId = useAppStore((state) => state.activeStoreId);
  const storeName = useStoresStore(
    (state) => state.stores.find((store) => store.id === activeStoreId)?.name,
  );
  const allStores = activeStoreId === "all";
  const storeId = encodeURIComponent(activeStoreId);
  const query = useInventory<InventoryOverview>(
    allStores ? "overview" : `overview?location_id=${storeId}`, true, 30_000,
  );
  const data = query.data;
  if (!data) return <InventoryQueryState title="Inventory" tab="overview" error={query.error} retry={query.refetch} />;
  const storeStockHref = allStores ? "/inventory/store-stock" : `/inventory/store-stock?store=${storeId}`;
  const newTransferHref = allStores ? "/inventory/transfers?new=1" : `/inventory/transfers?new=1&to=${storeId}`;
  const storeCountLabel = `${data.storeCount} ${data.storeCount === 1 ? "store" : "stores"}`;
  const money = (value: number) => "₹" + value.toLocaleString("en-IN", {maximumFractionDigits: 2});
  const handleExport = () => {
    downloadInventoryCsv("inventory-cover.csv", [["Store", ...data.columns.slice(0, COVERAGE_COLUMN_LIMIT).map(c => c.name)],
      ...data.matrix.map(row => [row.name, ...row.cells.slice(0, COVERAGE_COLUMN_LIMIT).map(c => c.out ? "Out" : c.days ?? "N/A")])]);
    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 2600);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <InventoryModuleHeader
        overline={`SUPPLY · ${allStores ? "ALL STORES" : storeName ?? "SELECTED STORE"}`}
        title="Inventory"
        actions={
          <>
            <Button variant="workspace" size="compact" onClick={handleExport}>
              <BruviIcon name="download" size={16} className="mr-1.5" />
              <span>{exportNotice ? "Exported CSV" : "Export"}</span>
            </Button>
            <Button asChild size="compact">
              <Link href={newTransferHref}>New transfer</Link>
            </Button>
          </>
        }
      />

      <InventoryTabBar active="overview" />

      {/* 5-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="@container min-w-0 bg-surface-inverse border-surface-inverse text-text-inverse p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-inverse-secondary">
            Stock value · {storeCountLabel}
          </span>
          <span
            className="font-display text-[clamp(1.125rem,16cqi,2rem)] leading-tight font-extrabold tracking-[-0.96px] tnum text-white"
            title={data.initializedBalances > 0 ? money(data.storeValue) : undefined}
          >
            {data.initializedBalances === 0 ? "—" : formatCompactStockValue(data.storeValue)}
          </span>
          <span
            className="text-[12px] font-medium text-text-inverse-muted tnum"
            title={data.warehouseCount > 0 ? money(data.warehouseValue) : undefined}
          >
            {data.warehouseCount > 0
              ? `${formatCompactStockValue(data.warehouseValue)} at warehouses`
              : data.initializedBalances === 0 && "No store stock recorded"}
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Items below par
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-warning">
            {data.belowPar}
          </span>
          <span className="text-[12px] font-medium text-text-muted">
            {data.affectedStores} affected {data.affectedStores === 1 ? "store" : "stores"}
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Out of stock
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-error">
            {data.outCount}
          </span>
          <span className="text-[12px] font-semibold text-error">
            {data.uncounted > 0 && `${data.uncounted} awaiting first stock entry`}
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Waste · last 7 days
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {money(data.wasteValue)}
          </span>
          <span className="text-[12px] font-semibold text-success">
            Posted waste at cost
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Last count accuracy
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {data.accuracy === null ? "N/A" : data.accuracy + "%"}
          </span>
          <span className="text-[12px] font-medium text-text-muted">
            {data.countedAt ? "Last count · " + new Date(data.countedAt).toLocaleDateString("en-IN") : "No approved count yet"}
          </span>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        <InventoryCoverageTable data={data} storeStockHref={storeStockHref} storeCountLabel={storeCountLabel} />

        {/* Right Column: Upcoming deliveries + Waste by reason */}
        <div className="flex flex-col gap-6">
          <Card className="rounded-[16px] shadow-none overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h2 className="font-sans text-[16px] leading-6 font-extrabold text-text">
                Upcoming deliveries
              </h2>
              <Link
                href="/inventory/transfers"
                className="text-[14px] font-bold text-primary hover:text-primary-pressed inline-flex items-center gap-1"
              >
                <span>Transfers</span>
                <BruviIcon name="arrow-right" size={14} />
              </Link>
            </div>

            <div className="p-5">
              {data.deliveries.length === 0 ? (
                <InventoryEmptyState
                  compact
                  icon="parcel"
                  title="No transfers in transit"
                  description="Dispatched and partially received transfers to stores will appear here."
                />
              ) : (
                <div className="flex flex-col divide-y divide-border">
                  {data.deliveries.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
                            item.type === "transfer"
                              ? "bg-surface-brand text-primary"
                              : "bg-warning-surface text-warning",
                          )}
                        >
                          <BruviIcon
                            name={item.type === "transfer" ? "parcel" : "warehouse"}
                            size={18}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold text-text truncate group-hover:text-primary">
                            {item.title}
                          </p>
                          <p className="text-[12px] text-text-muted truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-[13px] font-bold text-text tnum">
                          {item.rightTop}
                        </p>
                        <p
                          className={cn(
                            "text-[12px] font-bold",
                            item.rightBottomTone === "info"
                              ? "text-info"
                              : "text-warning",
                          )}
                        >
                          {item.etaAt ? `ETA ${formatDateTime(item.etaAt, "short")} IST` : "ETA not set"}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            {data.requestedTransfers > 0 && (
              <p className="border-t border-border px-5 py-3 text-[12px] font-medium text-text-muted">
                {data.requestedTransfers} transfer {data.requestedTransfers === 1 ? "request" : "requests"} awaiting dispatch
              </p>
            )}
          </Card>

          <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-sans text-[16px] leading-6 font-extrabold text-text">
                Waste by reason
              </h2>
              <span className="text-[12px] font-medium text-text-muted tnum">
                Last 7 days · {money(data.wasteValue)}
              </span>
            </div>

            {data.waste.length === 0 ? (
              <InventoryEmptyState
                compact
                icon="trash"
                title="No posted waste in the last 7 days"
                description="Spills, expiries, and damaged items will be summarized here."
                actionLabel="Log waste"
                actionHref="/inventory/waste"
              />
            ) : (
              <div className="flex flex-col gap-3">
                {data.waste.map((row) => (
                  <div
                    key={row.reason}
                    className="grid grid-cols-[120px_1fr_64px] items-center gap-3"
                  >
                    <span className="text-[14px] font-normal text-text truncate">
                      {row.reason}
                    </span>
                    <div className="h-2 w-full rounded-[4px] bg-background-subtle overflow-hidden">
                      <div
                        className="h-full rounded-[4px] bg-primary"
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                    <span className="text-right text-[13px] font-extrabold text-text tnum">
                      {money(row.amountInr)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
