"use client";

import * as React from "react";
import { BruviIcon } from "@/components/icons";
import { TableEmptyRow } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  WarehouseModuleHeader,
  WarehouseTabBar,
} from "@/components/warehouse/warehouse-header-and-tabs";
import { downloadInventoryCsv } from "@/lib/inventory/use-inventory";
import {
  useWarehouseDepot,
  useWarehouseStock,
  warehouseUnavailable,
  warehouseAccessDenied,
  type WarehouseStockPage,
} from "@/lib/warehouse/use-warehouse";
import { WarehouseDepotPicker } from "@/components/warehouse/warehouse-depot-picker";
import {
  WarehouseReadNotice,
  type WarehouseReadState,
} from "@/components/warehouse/warehouse-read-state";
import { cn } from "@/lib/utils/cn";
import { WarehouseRecordLink } from "./warehouse-workspace";

type StockRow = WarehouseStockPage["items"][number];

const stockStatusLabels: Record<StockRow["display_status"], string> = {
  in_stock: "In stock",
  low: "Low",
  expiring: "Expiring",
  reorder: "Reorder",
  expired: "Expired",
  quarantined: "Quarantined",
  recalled: "Recalled",
};

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});
const quantity = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 6 });
const expiryDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const amount = (minor: number | null) =>
  minor === null ? "—" : money.format(minor / 100);
const stockQuantity = (value: number, unit: string) =>
  unit === "PIECE"
    ? quantity.format(value)
    : `${quantity.format(value)} ${unit.toLowerCase()}`;

function StockStatusBadge({ status }: { status: StockRow["display_status"] }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap",
        status === "in_stock" && "bg-success-surface text-success",
        (status === "low" || status === "expiring") &&
          "bg-warning-surface text-warning",
        ["reorder", "expired", "quarantined", "recalled"].includes(status) &&
          "bg-error-surface text-error",
      )}
    >
      {stockStatusLabels[status]}
    </span>
  );
}

export function WarehouseStockView({
  locationId,
}: { locationId?: string } = {}) {
  const { sitesQuery, sites, site, unavailable } =
    useWarehouseDepot(locationId);
  const [search, setSearch] = React.useState("");
  const [submittedSearch, setSubmittedSearch] = React.useState("");
  const [zoneChoice, setZoneChoice] = React.useState({
    depot: "",
    value: "ALL",
  });
  const [supplierChoice, setSupplierChoice] = React.useState({
    depot: "",
    value: "ALL",
  });
  const [priorityFilter, setPriorityFilter] = React.useState(true);
  const zone = zoneChoice.depot === site?.id ? zoneChoice.value : "ALL";
  const supplier =
    supplierChoice.depot === site?.id ? supplierChoice.value : "ALL";

  React.useEffect(() => {
    const timeout = setTimeout(() => setSubmittedSearch(search.trim()), 200);
    return () => clearTimeout(timeout);
  }, [search]);

  const filterKey = JSON.stringify([
    site?.id,
    submittedSearch,
    zone,
    supplier,
    priorityFilter,
  ]);
  const [pageChoice, setPageChoice] = React.useState({ key: "", page: 1 });
  const page = pageChoice.key === filterKey ? pageChoice.page : 1;
  const stockQuery = useWarehouseStock(site, {
    page,
    limit: 25,
    search: submittedSearch || undefined,
    zone_id: zone === "ALL" ? undefined : zone,
    supplier_id: supplier === "ALL" ? undefined : supplier,
    priority: priorityFilter,
  });

  const data = stockQuery.isPlaceholderData ? undefined : stockQuery.data;
  const rows = data?.items ?? [];
  const filtered = Boolean(
    submittedSearch || zone !== "ALL" || supplier !== "ALL",
  );
  const filters = {
    zones: stockQuery.data?.zones ?? [],
    suppliers: stockQuery.data?.suppliers ?? [],
  };
  // Filter choices are scoped to the depot. Keep selected labels in the native
  // selects during page searches while their scoped query is fetching.
  const visibleZones = filters.zones.some((entry) => entry.id === zone)
    ? filters.zones
    : [
        ...filters.zones,
        ...(zone !== "ALL"
          ? [{ id: zone, name: "Selected zone", code: "" }]
          : []),
      ];
  const visibleSuppliers = filters.suppliers.some(
    (entry) => entry.id === supplier,
  )
    ? filters.suppliers
    : [
        ...filters.suppliers,
        ...(supplier !== "ALL"
          ? [{ id: supplier, name: "Selected supplier" }]
          : []),
      ];
  const state: WarehouseReadState | null =
    sitesQuery.isPending ||
    (site && (stockQuery.isPending || stockQuery.isPlaceholderData))
      ? "loading"
      : unavailable || warehouseUnavailable(stockQuery.error)
        ? "unavailable"
        : warehouseAccessDenied(sitesQuery.error ?? stockQuery.error)
          ? "access-denied"
          : sitesQuery.isError || stockQuery.isError
            ? "error"
            : !site
              ? "no-depots"
              : null;
  const completePageValue =
    rows.length > 0 && rows.every((row) => row.catalog_value_minor !== null);
  const pageValue = completePageValue
    ? rows.reduce((sum, row) => sum + (row.catalog_value_minor ?? 0), 0)
    : null;
  const first = rows.length && data ? (data.page - 1) * data.limit + 1 : 0;
  const last = rows.length ? first + rows.length - 1 : 0;

  const clearFilters = () => {
    setSearch("");
    setSubmittedSearch("");
    setZoneChoice({ depot: site?.id ?? "", value: "ALL" });
    setSupplierChoice({ depot: site?.id ?? "", value: "ALL" });
    setPriorityFilter(false);
  };

  const exportPage = () => {
    if (!site || !rows.length) return;
    downloadInventoryCsv(`warehouse-${site.code}-stock-page-${page}.csv`, [
      [
        "SKU",
        "Item",
        "Lot",
        "Bin",
        "Base unit",
        "On hand",
        "Reserved",
        "Available",
        "Catalogue unit cost (INR)",
        "Catalogue value (INR)",
        "Expiry",
        "Status",
      ],
      ...rows.map((row) => [
        row.sku,
        row.item_name,
        row.lot_code,
        row.bin_code,
        row.base_unit,
        row.on_hand_base_qty,
        row.reserved_base_qty,
        row.available_base_qty,
        row.catalog_unit_cost_minor === null
          ? ""
          : row.catalog_unit_cost_minor / 100,
        row.catalog_value_minor === null ? "" : row.catalog_value_minor / 100,
        row.expires_on ?? "",
        stockStatusLabels[row.display_status],
      ]),
    ]);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <WarehouseModuleHeader
        breadcrumb="WAREHOUSE / STOCK"
        title="Stock on hand"
        actions={
          <>
            <WarehouseDepotPicker
              sites={sites}
              site={site}
              unavailable={unavailable}
              path="/warehouse/stock"
            />
            <Button
              variant="workspace"
              size="compact"
              onClick={exportPage}
              disabled={!rows.length || Boolean(state)}
              title="Export this page"
            >
              Export CSV
            </Button>
            <Button
              size="compact"
              disabled
              title="Lot-aware warehouse adjustments are pending"
            >
              Adjust stock
            </Button>
          </>
        }
      />

      <WarehouseTabBar active="stock" locationId={site?.id} />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex items-center flex-1 min-w-[220px]">
          <BruviIcon
            name="search"
            size={16}
            className="pointer-events-none absolute left-3 text-text-muted"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search warehouse stock"
            maxLength={120}
            disabled={!site}
            placeholder="Search SKU, item or bin"
            className="h-9 w-full pl-9 pr-3 rounded-lg border border-border-input bg-white text-[13px] font-medium text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-focus"
          />
        </div>

        <select
          aria-label="Filter by zone"
          value={zone}
          onChange={(e) =>
            setZoneChoice({ depot: site?.id ?? "", value: e.target.value })
          }
          disabled={!site}
          className="h-9 px-3 rounded-lg border border-border-input bg-white text-[13px] font-bold text-text cursor-pointer"
        >
          <option value="ALL">Zone: All</option>
          {visibleZones.map((entry) => (
            <option key={entry.id} value={entry.id}>
              Zone: {entry.name}
              {entry.code ? ` (${entry.code})` : ""}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          value="ALL"
          disabled
          title="Warehouse stock categories are not configured"
          className="h-9 px-3 rounded-lg border border-border-input bg-white text-[13px] font-bold text-text cursor-pointer"
        >
          <option value="ALL">Category: All</option>
        </select>

        <button
          type="button"
          onClick={() => setPriorityFilter((v) => !v)}
          disabled={!site}
          aria-pressed={priorityFilter}
          className={cn(
            "h-9 px-3.5 rounded-lg text-[13px] font-bold transition-colors cursor-pointer",
            priorityFilter
              ? "bg-primary text-white"
              : "bg-white border border-border-input text-text-secondary hover:bg-background-subtle",
          )}
        >
          Low &amp; expiring + top value
        </button>

        <select
          aria-label="Filter by supplier"
          value={supplier}
          onChange={(e) =>
            setSupplierChoice({ depot: site?.id ?? "", value: e.target.value })
          }
          disabled={!site}
          className="h-9 max-w-[176px] px-3 rounded-lg border border-border-input bg-white text-[13px] font-bold text-text cursor-pointer"
        >
          <option value="ALL">Supplier: All</option>
          {visibleSuppliers.map((entry) => (
            <option key={entry.id} value={entry.id}>
              Supplier: {entry.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={clearFilters}
          className="h-9 px-2.5 text-[13px] font-bold text-text-secondary hover:text-primary cursor-pointer"
        >
          Clear
        </button>
      </div>

      {/* Stock Table */}
      <Card
        className={cn(
          "overflow-hidden",
          !rows.length && "rounded-[16px] shadow-none",
        )}
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse">
            <thead>
              <tr
                className={cn(
                  "border-b border-border text-left text-[11px] font-bold uppercase tracking-wider text-text-muted",
                  rows.length
                    ? "bg-background-subtle/50"
                    : "bg-background-subtle",
                )}
              >
                <th className="py-3 pl-5 pr-2">SKU</th>
                <th className="py-3 px-2">Item</th>
                <th className="py-3 px-2">Zone · bin</th>
                <th className="py-3 px-2 text-right">On hand</th>
                <th className="py-3 px-2 text-right">Reserved</th>
                <th className="py-3 px-2 text-right">Available</th>
                <th className="py-3 px-2 text-right">Unit cost</th>
                <th className="py-3 px-2 text-right">Value</th>
                <th className="py-3 px-2">Expiry</th>
                <th className="py-3 pl-2 pr-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr
                  key={`${row.lot_id}:${row.bin_id}`}
                  className="hover:bg-background-subtle/60 transition-colors"
                >
                  <td className="py-3.5 pl-5 pr-2 text-[12px] font-semibold text-text-muted tnum whitespace-nowrap">
                    {row.sku}
                  </td>
                  <td className="py-3.5 px-2">
                    <div className="block">
                      <p className="text-[13px] font-bold text-text">
                        <WarehouseRecordLink
                          path={`/warehouse/batches/${row.lot_id}`}
                          siteId={site?.id}
                        >
                          {row.item_name}
                        </WarehouseRecordLink>
                      </p>
                      <p
                        className="max-w-[192px] truncate text-[11px] text-text-muted"
                        title={`${row.supplier_name} · ${row.lot_code}`}
                      >
                        {row.supplier_name} · {row.lot_code}
                      </p>
                    </div>
                  </td>
                  <td className="py-3.5 px-2 text-[12px] font-bold text-text-secondary tnum whitespace-nowrap">
                    {row.bin_code}
                  </td>
                  <td className="py-3.5 px-2 text-right text-[13px] font-extrabold text-text tnum whitespace-nowrap">
                    {stockQuantity(row.on_hand_base_qty, row.base_unit)}
                  </td>
                  <td className="py-3.5 px-2 text-right text-[12px] font-medium text-text-muted tnum">
                    {quantity.format(row.reserved_base_qty)}
                  </td>
                  <td className="py-3.5 px-2 text-right text-[13px] font-extrabold text-text tnum whitespace-nowrap">
                    {stockQuantity(row.available_base_qty, row.base_unit)}
                  </td>
                  <td className="py-3.5 px-2 text-right text-[12px] font-medium text-text-secondary tnum whitespace-nowrap">
                    {amount(row.catalog_unit_cost_minor)}
                  </td>
                  <td className="py-3.5 px-2 text-right text-[13px] font-extrabold text-text tnum whitespace-nowrap">
                    {amount(row.catalog_value_minor)}
                  </td>
                  <td
                    className={cn(
                      "py-3.5 px-2 text-[12px] font-semibold whitespace-nowrap",
                      row.display_status === "expiring"
                        ? "text-warning font-bold"
                        : "text-text-secondary",
                    )}
                  >
                    {row.expires_on
                      ? expiryDate.format(
                          new Date(`${row.expires_on}T00:00:00Z`),
                        )
                      : "—"}
                  </td>
                  <td className="py-3.5 pl-2 pr-5 text-right">
                    <StockStatusBadge status={row.display_status} />
                  </td>
                </tr>
              ))}
              {state && (
                <tr>
                  <td colSpan={10}>
                    <WarehouseReadNotice
                      state={state}
                      retry={() =>
                        void (sitesQuery.isError
                          ? sitesQuery.refetch()
                          : stockQuery.refetch())
                      }
                    />
                  </td>
                </tr>
              )}
              {!state && !rows.length && (
                <TableEmptyRow
                  colSpan={10}
                  title={
                    filtered
                      ? "No warehouse stock matches these filters"
                      : page > 1
                        ? "No stock on this page"
                        : "No warehouse stock recorded"
                  }
                  description={
                    filtered
                      ? "Try another search or clear your filters."
                      : page > 1
                        ? "Return to the previous page to view stock."
                        : "Stock will appear after an opening count or a posted receipt."
                  }
                  actionLabel={
                    filtered
                      ? "Clear all filters"
                      : page > 1
                        ? "Previous page"
                        : undefined
                  }
                  onAction={
                    filtered
                      ? clearFilters
                      : page > 1
                        ? () =>
                            setPageChoice({ key: filterKey, page: page - 1 })
                        : undefined
                  }
                />
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-text-muted">
          <span>
            {data
              ? `${first}–${last} of ${data.total} matching · ${data.sku_count} SKUs in ${site?.code ?? ""}`
              : "—"}
          </span>
          <div className="flex items-center gap-5">
            <span className="font-bold text-text tnum">
              Value shown {amount(pageValue)}
            </span>
            {page > 1 && (
              <button
                type="button"
                onClick={() =>
                  setPageChoice({ key: filterKey, page: page - 1 })
                }
                className="font-bold text-text hover:text-primary cursor-pointer"
              >
                ← Previous
              </button>
            )}
            <button
              type="button"
              disabled={!data || last >= data.total || !rows.length}
              onClick={() => setPageChoice({ key: filterKey, page: page + 1 })}
              className="font-bold text-text hover:text-primary cursor-pointer disabled:opacity-50 disabled:cursor-default"
            >
              Next →
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
