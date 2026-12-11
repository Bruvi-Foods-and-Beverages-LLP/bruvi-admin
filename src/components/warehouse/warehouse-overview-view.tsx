"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  WarehouseModuleHeader,
  WarehouseTabBar,
} from "@/components/warehouse/warehouse-header-and-tabs";
import { TableEmptyRow } from "@/components/feedback/empty-state";
import { InventoryEmptyState } from "@/components/inventory/inventory-query-state";
import { WarehouseDepotPicker } from "@/components/warehouse/warehouse-depot-picker";
import {
  WarehouseReadNotice,
  type WarehouseReadState,
} from "@/components/warehouse/warehouse-read-state";
import {
  useWarehouseDashboard,
  useWarehouseDepot,
  warehouseHref,
  warehouseUnavailable,
  warehouseAccessDenied,
  type WarehouseAppointment,
} from "@/lib/warehouse/use-warehouse";
import { cn } from "@/lib/utils/cn";
import { formatCompactStockValue } from "@/lib/utils/formatters";
import { formatPaise } from "@/lib/utils/money";
import { WarehouseRecordLink } from "./warehouse-workspace";

function dockStatus(row: WarehouseAppointment) {
  if (
    row.transfer_status &&
    ["in_transit", "partially_received", "received"].includes(
      row.transfer_status,
    )
  )
    return "Dispatched";
  if (row.pick_status === "packed") return "Packed";
  if (row.pick_status === "picking") return "Picking";
  if (row.status === "completed") return "Completed";
  if (row.status === "arrived") return "Arrived";
  return row.purchase_order_id ? "Expected" : "Scheduled";
}

function DockStatusPill({ status }: { status: ReturnType<typeof dockStatus> }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap",
        status === "Completed" && "bg-success-surface text-success",
        status === "Dispatched" && "bg-info-surface text-info",
        (status === "Picking" || status === "Arrived") &&
          "bg-warning-surface text-warning",
        (status === "Packed" ||
          status === "Scheduled" ||
          status === "Expected") &&
          "bg-background-subtle text-text-secondary border border-border",
      )}
    >
      {status}
    </span>
  );
}

const count = new Intl.NumberFormat("en-IN");

export function WarehouseOverviewView({
  locationId,
}: { locationId?: string } = {}) {
  const { sitesQuery, sites, site, unavailable } =
    useWarehouseDepot(locationId);
  const dashboard = useWarehouseDashboard(site);
  const data = dashboard.data;
  const stockValueMinor = data?.catalog_value_minor;
  const [directionFilter, setDirectionFilter] = React.useState<
    "all" | "inbound" | "outbound"
  >("all");

  const schedule = data?.dock_appointments ?? [];
  const inbound = schedule.filter((row) => row.purchase_order_id);
  const outbound = schedule.filter((row) => row.transfer_id);
  const completedInbound = inbound.filter(
    (row) => row.status === "completed",
  ).length;
  const dispatched = outbound.filter(
    (row) => dockStatus(row) === "Dispatched",
  ).length;
  const filteredSchedule =
    directionFilter === "inbound"
      ? inbound
      : directionFilter === "outbound"
        ? outbound
        : schedule;
  const timezone = data?.site.time_zone ?? "UTC";
  const time = new Intl.DateTimeFormat("en-IN", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const asOf = data ? time.format(new Date(data.as_of)) : "";
  const localDate = data
    ? new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }).format(new Date(`${data.local_date}T00:00:00Z`))
    : "";
  const nextAppointment = data
    ? schedule.findIndex(
        (row) => Date.parse(row.starts_at) > Date.parse(data.as_of),
      )
    : -1;

  const state: WarehouseReadState | null =
    sitesQuery.isPending || (site && dashboard.isPending)
      ? "loading"
      : unavailable || warehouseUnavailable(dashboard.error)
        ? "unavailable"
        : warehouseAccessDenied(sitesQuery.error ?? dashboard.error)
          ? "access-denied"
          : sitesQuery.isError || dashboard.isError
            ? "error"
            : !site
              ? "no-depots"
              : null;

  const alerts = data
    ? [
        ...(data.low_stock_skus > 0
          ? [
              {
                id: "low-stock",
                title: `${count.format(data.low_stock_skus)} SKUs below reorder point`,
                subtitle: "Review available stock at this depot.",
                tone: "warning",
              },
            ]
          : []),
        ...(data.expiring_lots > 0
          ? [
              {
                id: "expiring",
                title: `${count.format(data.expiring_lots)} batches expire within 30 days`,
                subtitle: "Review batch expiry in warehouse stock.",
                tone: "primary",
              },
            ]
          : []),
      ]
    : [];
  const showCount = (value: number | undefined) =>
    value === undefined ? "—" : count.format(value);
  const retry = () =>
    void (sitesQuery.isError ? sitesQuery.refetch() : dashboard.refetch());

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <WarehouseModuleHeader
        overline={
          site
            ? `${site.code} · ${site.name}${asOf ? ` · Updated ${asOf}` : ""}`
            : "Warehouse & Logistics"
        }
        title="Warehouse"
        actions={
          <>
            <WarehouseDepotPicker
              sites={sites}
              site={site}
              unavailable={unavailable}
              path="/warehouse"
            />
            <Button variant="workspace" size="compact" asChild>
              <Link href={warehouseHref("/warehouse/receiving", site?.id)}>
                Receiving
              </Link>
            </Button>
            <Button asChild size="compact">
              <Link
                href={warehouseHref("/warehouse/purchase-orders/new", site?.id)}
              >
                New purchase order
              </Link>
            </Button>
          </>
        }
      />

      <WarehouseTabBar active="overview" locationId={site?.id} />

      {/* 6-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
        <Card className="@container min-w-0 bg-surface-inverse border-surface-inverse text-text-inverse p-4 sm:col-span-2 lg:col-span-1 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-medium text-text-inverse-secondary">
            Stock value
          </span>
          <span
            className="font-display text-[clamp(1.125rem,16cqi,2rem)] leading-tight font-extrabold tracking-[-0.96px] tnum text-white"
            title={stockValueMinor == null ? undefined : formatPaise(stockValueMinor)}
          >
            {stockValueMinor == null
              ? "—"
              : formatCompactStockValue(stockValueMinor / 100)}
          </span>
          <span className="text-[11px] text-text-inverse-muted">
            {data?.catalog_value_minor == null
              ? "Valuation unavailable"
              : `At catalogue cost · ${showCount(data.stock_skus)} SKUs`}
          </span>
        </Card>

        <Card className="p-4 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-medium text-text-muted">
            Active SKUs
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {showCount(data?.stock_skus)}
          </span>
          <span className="text-[11px] text-text-muted">
            {data
              ? `${showCount(data.low_stock_skus)} below reorder point`
              : "—"}
          </span>
        </Card>

        <Card className="p-4 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-medium text-text-muted">
            Open POs
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {showCount(data?.open_purchase_orders)}
          </span>
          <span className="text-[11px] text-text-muted tnum">
            {data ? "Orders in progress" : "—"}
          </span>
        </Card>

        <Card className="p-4 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-medium text-text-muted">
            Inbound today
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {data ? inbound.length : "—"}
          </span>
          <span className="text-[11px] text-text-muted">
            {data
              ? `${completedInbound} completed · ${inbound.length - completedInbound} to go`
              : "—"}
          </span>
        </Card>

        <Card className="p-4 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-medium text-text-muted">
            Transfers out
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {data ? outbound.length : "—"}
          </span>
          <span className="text-[11px] text-text-muted">
            {data
              ? `${dispatched} dispatched · ${outbound.length - dispatched} to go`
              : "—"}
          </span>
        </Card>

        <Card className="p-4 bg-warning-surface border-warning/25 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-bold text-warning">
            Expiring ≤ 30 days
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {showCount(data?.expiring_lots)}
          </span>
          <span className="text-[11px] text-warning font-medium tnum">
            {data ? "Batches on hand" : "—"}
          </span>
        </Card>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-5 items-start">
        {/* Left: Today's Dock Schedule */}
        <Card className="p-5 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Today’s dock schedule
              </h2>
              <p className="text-[12px] text-text-muted">
                {data
                  ? `${inbound.length} inbound · ${outbound.length} outbound · ${localDate}`
                  : "—"}
              </p>
            </div>

            <div className="flex items-center gap-3 text-[12px] font-semibold">
              <button
                type="button"
                disabled={!data}
                onClick={() =>
                  setDirectionFilter((d) =>
                    d === "inbound" ? "all" : "inbound",
                  )
                }
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-colors cursor-pointer",
                  directionFilter === "inbound"
                    ? "bg-category-coffee-surface text-category-coffee"
                    : "text-text-secondary hover:bg-background-subtle",
                )}
              >
                <span className="h-2 w-2 rounded-full bg-category-coffee" />
                Inbound
              </button>
              <button
                type="button"
                disabled={!data}
                onClick={() =>
                  setDirectionFilter((d) =>
                    d === "outbound" ? "all" : "outbound",
                  )
                }
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-colors cursor-pointer",
                  directionFilter === "outbound"
                    ? "bg-surface-brand text-primary"
                    : "text-text-secondary hover:bg-background-subtle",
                )}
              >
                <span className="h-2 w-2 rounded-full bg-primary" />
                Outbound
              </button>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[580px] border-collapse">
              <thead>
                <tr className="border-b border-border text-left text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  <th className="py-2.5 pr-2">Time</th>
                  <th className="py-2.5 px-2">Ref</th>
                  <th className="py-2.5 px-2">Party · contents</th>
                  <th className="py-2.5 px-2">Dock · vehicle</th>
                  <th className="py-2.5 pl-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {state && (
                  <tr>
                    <td colSpan={5}>
                      <WarehouseReadNotice
                        compact
                        state={state}
                        retry={retry}
                      />
                    </td>
                  </tr>
                )}
                {!state && !filteredSchedule.length && (
                  <TableEmptyRow
                    colSpan={5}
                    title={
                      directionFilter === "all"
                        ? "No dock appointments today"
                        : `No ${directionFilter} appointments today`
                    }
                    description="Scheduled depot arrivals and departures will appear here."
                    actionLabel={
                      directionFilter !== "all"
                        ? "Show all appointments"
                        : undefined
                    }
                    onAction={
                      directionFilter !== "all"
                        ? () => setDirectionFilter("all")
                        : undefined
                    }
                  />
                )}
                {filteredSchedule.map((row, index) => (
                  <React.Fragment key={row.id}>
                    {nextAppointment > 0 &&
                      index === nextAppointment &&
                      directionFilter === "all" && (
                        <tr>
                          <td colSpan={5} className="py-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-extrabold text-error tracking-wider uppercase whitespace-nowrap tnum">
                                Now {asOf}
                              </span>
                              <div className="h-px flex-1 bg-error/60" />
                            </div>
                          </td>
                        </tr>
                      )}
                    <tr className="hover:bg-background-subtle/60 transition-colors">
                      <td className="py-3 pr-2 text-[12px] font-semibold text-text tnum whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full shrink-0",
                              row.purchase_order_id
                                ? "bg-category-coffee"
                                : "bg-primary",
                            )}
                          />
                          {time.format(new Date(row.starts_at))}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-[13px] font-extrabold text-text tnum whitespace-nowrap">
                        {row.purchase_order_id ? (
                          <WarehouseRecordLink
                            path={`/warehouse/purchase-orders/${row.purchase_order_id}`}
                            siteId={site?.id}
                          >
                            {row.reference ?? "Purchase order"}
                          </WarehouseRecordLink>
                        ) : row.transfer_id ? (
                          <WarehouseRecordLink
                            path={`/warehouse/transfers?transfer_id=${row.transfer_id}`}
                            siteId={site?.id}
                          >
                            {row.transfer_id.slice(0, 8).toUpperCase()}
                          </WarehouseRecordLink>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 px-2">
                        <p className="text-[13px] font-bold text-text">
                          {row.party_name
                            ? `${row.transfer_id ? "→ " : ""}${row.party_name}`
                            : "—"}
                        </p>
                        <p className="text-[11px] text-text-muted">
                          {row.transfer_id
                            ? "Outbound transfer"
                            : "Supplier delivery"}
                        </p>
                      </td>
                      <td className="py-3 px-2 text-[12px] text-text-secondary whitespace-nowrap">
                        {row.dock_code}
                        {row.vehicle_reference
                          ? ` · ${row.vehicle_reference}`
                          : ""}
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <DockStatusPill status={dockStatus(row)} />
                      </td>
                    </tr>
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Right Column: Capacity by Zone + Alerts */}
        <div className="flex flex-col gap-5">
          <Card className="p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Capacity by zone
              </h2>
              <span className="text-[12px] text-text-muted">
                Pallet positions
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {state && (
                <WarehouseReadNotice compact state={state} retry={retry} />
              )}
              {!state && !data?.zones.length && (
                <InventoryEmptyState
                  compact
                  icon="warehouse"
                  title="No zones configured"
                  description="Configured storage zones will appear here."
                />
              )}
              {data?.zones.map((zone) => (
                <div key={zone.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-bold text-text">
                      {zone.name} · {zone.code}
                    </span>
                    <div className="flex items-center gap-3 tnum">
                      <span className="text-[12px] text-text-muted">
                        {zone.configured_pallet_positions == null
                          ? "Capacity unavailable"
                          : `${zone.configured_pallet_positions} positions`}
                        {zone.temperature_c != null &&
                          ` · ${zone.temperature_c} °C`}
                      </span>
                      <span
                        className="font-extrabold text-text"
                        title="Occupancy has not been measured"
                      >
                        —
                      </span>
                    </div>
                  </div>
                  <div
                    className="h-2 w-full rounded-full bg-background-subtle overflow-hidden"
                    title="Occupancy has not been measured"
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Alerts
              </h2>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-error text-white px-1.5 text-[11px] font-extrabold tnum">
                {data ? alerts.length : "—"}
              </span>
            </div>

            <div className="flex flex-col divide-y divide-border">
              {state && (
                <WarehouseReadNotice compact state={state} retry={retry} />
              )}
              {!state && alerts.length === 0 && (
                <InventoryEmptyState
                  compact
                  icon="warehouse"
                  title="No open warehouse alerts"
                  description="Low stock and expiring batches will appear here."
                />
              )}
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 rounded-full shrink-0",
                        alert.tone === "warning" ? "bg-warning" : "bg-primary",
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-text">
                        {alert.title}
                      </p>
                      <p className="text-[11px] text-text-muted">
                        {alert.subtitle}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={warehouseHref("/warehouse/stock", site?.id)}
                    className="text-[12px] font-bold text-primary hover:text-primary-pressed shrink-0 whitespace-nowrap"
                  >
                    View stock
                  </Link>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
