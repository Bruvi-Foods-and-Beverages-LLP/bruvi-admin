"use client";

import { isWholeStockUnit } from "@/lib/inventory/stock-units";
import * as React from "react";
import Link from "next/link";
import { BruviIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { InventoryDetailHeader } from "./inventory-header-and-tabs";
import { InventoryEmptyState } from "./inventory-query-state";
import type { InventoryAlerts } from "@/lib/inventory/dashboard-types";
import { money, useOperations, useStock, useStockCommand, useStockLocations } from "@/lib/inventory/stock-forms";
import { downloadInventoryCsv, useInventory } from "@/lib/inventory/use-inventory";
import { cn } from "@/lib/utils/cn";

const REASON_COLORS = ["bg-primary", "bg-accent", "bg-category-coffee", "bg-category-matcha", "bg-border-input"];
const businessDate = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const timeLabel = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });
const LABEL = "text-[14px] leading-[20px] font-bold text-text";
const PRICE = "font-display font-extrabold [font-variation-settings:'wdth'_112,'wght'_800] tnum";

interface WasteRow {
  id: string;
  time: string;
  exportTime: string;
  storeId: string;
  store: string;
  itemTitle: string;
  details: string;
  orderNumber: string | null;
  reason: string;
  valueInr: number;
}

function groupWaste(rows: WasteRow[], key: "reason" | "storeId", label: "reason" | "store") {
  const groups = new Map<string, { id: string; label: string; value: number }>();
  for (const row of rows) {
    const id = row[key];
    const value = (groups.get(id)?.value ?? 0) + row.valueInr;
    groups.set(id, { id, label: row[label], value });
  }
  return [...groups.values()].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

export function WasteEntryView({ initialStoreId }: { initialStoreId?: string }) {
  const { locations, location, select, scope, permissions, loading, error } = useStockLocations(initialStoreId);
  const stock = useStock(location?.id);
  const wasteReasons = useInventory<string[]>("waste-reasons");
  const alerts = useInventory<InventoryAlerts>("alerts");
  const network = scope === "all";
  const ledger = useOperations("waste", network ? undefined : location?.id, locations.length > 0 && (network || !!location));
  const command = useStockCommand();
  const [itemChoice, setItem] = React.useState("");
  const [quantity, setQuantity] = React.useState("1");
  const [reasonChoice, setReason] = React.useState("");
  const [orderNumber, setOrderNumber] = React.useState("");
  const [orderLookup, setOrderLookup] = React.useState("");
  const [note, setNote] = React.useState("");
  const [exportDone, setExportDone] = React.useState(false);
  const storeInput = React.useRef<HTMLSelectElement>(null);

  const reasonOptions = wasteReasons.data ?? [];
  const reason = reasonOptions.includes(reasonChoice) ? reasonChoice : reasonOptions[0];
  const items = stock.data ?? [];
  const item = items.find((entry) => entry.ingredient_id === itemChoice) ?? items[0];
  const qty = Number(quantity);
  const wholeUnits = isWholeStockUnit(item?.unit);
  const orderSearch = new URLSearchParams({ location_id: location?.id ?? "", order_number: orderLookup });
  const orderQuery = useInventory<{ order: { id: string; order_number: string } | null }>(
    `waste-order?${orderSearch}`, !!(permissions?.waste && location && orderLookup),
  );
  const linkedOrder = orderLookup === orderNumber.trim() && !orderQuery.error ? orderQuery.data?.order : null;
  const validQty = qty > 0 && qty <= 999999999 && qty === Number(qty.toFixed(3)) && (!wholeUnits || Number.isInteger(qty));
  const canPost = !!(permissions?.waste && location && item && reason && validQty &&
    (!orderNumber.trim() || linkedOrder) && item.on_hand >= qty && !stock.error && !wasteReasons.error && !command.isPending);
  const valueInr = item && validQty ? qty * item.unit_cost_paise / 100 : null;
  const today = businessDate(new Date());
  const ledgerError = error || ledger.error;
  const ledgerLoading = loading || (locations.length > 0 && ledger.isPending);
  const ledgerStatus = ledgerError ? "Waste log unavailable" : ledgerLoading ? "Loading waste log…" : null;
  const allowed = new Map(locations.map((store) => [store.id, store.name]));
  const rows: WasteRow[] = (ledger.data ?? []).flatMap((op) => {
    const loggedAt = new Date(op.created_at);
    if (op.status !== "posted" || !allowed.has(op.location_id) || businessDate(loggedAt) !== today) return [];
    const time = timeLabel.formatToParts(loggedAt);
    return op.lines.map((line) => ({
      id: `${op.id}:${line.ingredient_id}`,
      time: `${time.find((part) => part.type === "hour")?.value}:${time.find((part) => part.type === "minute")?.value}`,
      exportTime: timeLabel.format(loggedAt),
      storeId: op.location_id,
      store: op.location_name ?? allowed.get(op.location_id) ?? "",
      itemTitle: `${line.name} ×${line.quantity} ${line.unit}`,
      details: [op.actor_name ?? "Staff name unavailable", op.note].filter(Boolean).join(" · "),
      orderNumber: op.waste_order_number ?? null,
      reason: op.reason || "No reason recorded",
      valueInr: Math.abs(line.quantity) * line.unit_cost_paise / 100,
    }));
  });
  const total = rows.reduce((sum, row) => sum + row.valueInr, 0);
  const stores = groupWaste(rows, "storeId", "store");
  const reasons = groupWaste(rows, "reason", "reason");
  const moreStores = stores.slice(3);

  function postWaste(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canPost || !location || !item || !reason) return;
    command.mutate({
      action: "waste",
      location_id: location.id,
      reason,
      note: note.trim(),
      ...(linkedOrder && { waste_order_id: linkedOrder.id }),
      lines: [{ ingredient_id: item.ingredient_id, quantity: qty }],
    }, {
      onSuccess: () => { setQuantity("1"); setOrderNumber(""); setOrderLookup(""); setNote(""); },
    });
  }

  function exportCsv() {
    downloadInventoryCsv(`waste-${today}.csv`, [
      ["Time (IST)", "Store", "Item", "Logged by / note", "Linked order", "Reason", "Value (INR)"],
      ...rows.map((row) => [row.exportTime, row.store, row.itemTitle, row.details, row.orderNumber ?? "", row.reason, row.valueInr]),
    ]);
    setExportDone(true);
    setTimeout(() => setExportDone(false), 2400);
  }

  return (
    <div className="w-full @container flex flex-col gap-[24px] pb-[24px]">
      <InventoryDetailHeader
        breadcrumb="Inventory / Waste · Today"
        title="Waste log"
        active="waste"
        lowStockCount={alerts.data?.total}
        actions={(
          <>
            <Button type="button" variant="workspace" size="compact" disabled={!!ledgerStatus || !rows.length} onClick={exportCsv}>
              {exportDone ? "Exported CSV" : "Export"}
            </Button>
            <Button type="button" size="compact" className="shadow-none" onClick={() => storeInput.current?.focus()}>
              Log waste
            </Button>
          </>
        )}
      />

      <div className="grid items-start gap-[24px] @5xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-[24px]">
          <div className="grid gap-[16px] @2xl:grid-cols-[160px_minmax(0,1fr)_minmax(0,1fr)]">
            <Card data-waste-summary="total" className="flex min-h-[170px] flex-col justify-center gap-[4px] rounded-[16px] border-0 bg-primary p-[20px] text-text-inverse shadow-none">
              <h2 className="text-[14px] leading-[20px] font-bold text-text-inverse-secondary">
                {network ? "Network today" : "Store today"}
              </h2>
              <p className={cn(PRICE, "text-[20px] leading-[28px]")}>{ledgerStatus ? "—" : `₹${money(total)}`}</p>
              <p className="min-h-[32px] text-[12px] leading-[16px] font-medium text-text-inverse-muted">
                {ledgerStatus ?? `${rows.length} ${rows.length === 1 ? "entry" : "entries"}`}
              </p>
            </Card>

            <Card data-waste-summary="reason" className="flex min-h-[170px] flex-col gap-[12px] rounded-[16px] p-[20px] shadow-none">
              <h2 className="text-[14px] leading-[20px] font-bold text-text-secondary">By reason</h2>
              <div aria-hidden="true" className="flex h-[12px] overflow-hidden rounded-[6px] bg-background-subtle">
                {reasons.map(({ id, value }, index) => value > 0 && (
                  <div
                    key={id}
                    className={cn("border-r-2 border-surface last:border-0", REASON_COLORS[index % REASON_COLORS.length])}
                    style={{ flex: value }}
                  />
                ))}
              </div>
              <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-x-[12px] gap-y-[4px] text-[12px] leading-[16px] font-medium text-text tnum">
                {!reasons.length && <span className="col-span-2 text-text-muted">{ledgerStatus ?? "No entries logged today"}</span>}
                {reasons.map(({ id, label, value }, index) => (
                  <span
                    key={id}
                    title={`${label} ₹${money(value)}`}
                    className={cn("flex min-w-0 items-center gap-[4px] whitespace-nowrap", index === 0 && reasons.length >= 5 && "col-span-2")}
                  >
                    <span aria-hidden="true" className={cn("size-[8px] shrink-0 rounded-full", REASON_COLORS[index % REASON_COLORS.length])} />
                    <span className="truncate">{label.replace(/\s*\/\s*/g, "/")}</span>
                    <span>₹{money(value)}</span>
                  </span>
                ))}
              </div>
            </Card>

            <Card data-waste-summary="store" className="flex min-h-[170px] flex-col gap-[8px] rounded-[16px] p-[20px] shadow-none">
              <h2 className="text-[14px] leading-[20px] font-bold text-text-secondary">By store</h2>
              {!stores.length && <p className="text-[12px] leading-[16px] text-text-muted">{ledgerStatus ?? "No store waste today"}</p>}
              {stores.slice(0, 3).map(({ id, label, value }) => (
                <div key={id} className="grid grid-cols-[minmax(0,1fr)_minmax(16px,66px)_minmax(40px,auto)] items-center gap-[8px]">
                  <span title={label} className="truncate text-[12px] leading-[16px] font-medium">{label}</span>
                  <div aria-hidden="true">
                    <div className="h-[8px] rounded-[4px] bg-primary" style={{ width: `${stores[0].value > 0 ? value / stores[0].value * 100 : 0}%` }} />
                  </div>
                  <span className={cn(PRICE, "text-right text-[14px] leading-[20px]")}>₹{money(value)}</span>
                </div>
              ))}
              {moreStores.length > 0 && (
                <p className="text-[12px] leading-[16px] font-medium text-text-muted">
                  + {moreStores.length} more {moreStores.length === 1 ? "store" : "stores"} · ₹{money(moreStores.reduce((sum, store) => sum + store.value, 0))}
                </p>
              )}
            </Card>
          </div>

          <Card data-waste-ledger className="flex min-w-0 flex-col rounded-[16px] shadow-none @5xl:min-h-[455px]">
            <div className="max-h-[420px] overflow-auto [scrollbar-width:thin]">
              <table className="w-full min-w-[640px] table-fixed border-separate border-spacing-0 text-[14px] leading-[20px]">
                <colgroup>
                  <col className="w-[80px]" />
                  <col className="w-[108px]" />
                  <col />
                  <col className="w-[132px]" />
                  <col className="w-[90px]" />
                </colgroup>
                <thead className="sticky top-0 z-10 bg-background-subtle text-left text-[12px] leading-[16px] font-bold uppercase text-text-secondary">
                  <tr className="[&>th]:h-[36px] [&>th]:border-b [&>th]:border-border [&>th:not(:first-child)]:pl-[8px] [&>th]:pr-[4px]">
                    <th scope="col" className="pl-[20px]">Time</th>
                    <th scope="col">Store</th>
                    <th scope="col">Item · logged by</th>
                    <th scope="col">Reason</th>
                    <th scope="col" className="pr-[20px]! text-right">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {!rows.length && (
                    <tr>
                      <td colSpan={5}>
                        {ledgerError ? (
                          <p role="alert" className="p-[20px] text-error">{ledgerError.message}</p>
                        ) : ledgerLoading ? (
                          <p role="status" className="p-[20px] text-text-secondary">Loading waste log…</p>
                        ) : (
                          <InventoryEmptyState
                            icon="trash"
                            title="No waste logged today"
                            description="Posted waste entries for today will appear here."
                          />
                        )}
                      </td>
                    </tr>
                  )}
                  {rows.map((row) => (
                    <tr key={row.id} className="[&>td]:h-[48px] [&>td]:border-b [&>td]:border-border [&>td:not(:first-child)]:pl-[8px] [&>td]:pr-[4px] [&:last-child>td]:border-b-0">
                      <td className="pl-[20px] text-text-secondary tnum">{row.time}</td>
                      <td className="truncate font-semibold" title={row.store}>{row.store}</td>
                      <td>
                        <p className="truncate font-bold" title={row.itemTitle}>{row.itemTitle}</p>
                        <p className="truncate text-[12px] leading-[16px] font-medium text-text-secondary" title={row.details}>{row.details}</p>
                        {row.orderNumber && (
                          <Link href={`/orders/${encodeURIComponent(row.orderNumber)}`} className="block truncate text-caption text-primary hover:underline">
                            {row.orderNumber}
                          </Link>
                        )}
                      </td>
                      <td>
                        <Badge title={row.reason} className="inline-flex h-[24px] max-w-full bg-background-subtle px-[8px] text-[12px] leading-[16px] font-bold text-text">
                          <span className="truncate">{row.reason}</span>
                        </Badge>
                      </td>
                      <td className={cn(PRICE, "pr-[20px]! text-right")}>₹{money(row.valueInr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-auto flex min-h-[33px] items-end justify-between gap-[12px] border-t border-border bg-background-subtle px-[20px] pt-[6px] pb-[2px] text-[14px] leading-[20px] font-bold">
              <span>Total today · {stores.length} {stores.length === 1 ? "store" : "stores"}</span>
              <span className={cn(PRICE, "text-[16px] leading-[24px]")}>{ledgerStatus ? "—" : `₹${money(total)}`}</span>
            </div>
          </Card>
        </div>

        <Card data-waste-form className="rounded-[16px] shadow-none">
          <form onSubmit={postWaste} className="flex flex-col @5xl:min-h-[647px]">
            <div className="flex flex-1 flex-col gap-[16px] p-[20px]">
              <div className="flex flex-col gap-[4px]">
                <h2 className="text-[20px] leading-[28px] font-extrabold">Log waste</h2>
                <p className="text-[14px] leading-[20px] text-text-secondary">Deducts stock and posts to waste at cost.</p>
              </div>

              <div className="flex flex-col gap-[8px]">
                <label htmlFor="waste-form-store" className={LABEL}>Store</label>
                <Select
                  id="waste-form-store"
                  ref={storeInput}
                  selectSize="default"
                  value={location?.id ?? ""}
                  disabled={command.isPending}
                  className="h-[48px] border-border-strong pl-[16px] text-[16px] leading-[24px] font-normal"
                  onChange={(event) => {
                    select(event.target.value);
                    setItem("");
                    setQuantity("1");
                    setOrderNumber("");
                    setOrderLookup("");
                    command.reset();
                  }}
                >
                  {!location && <option value="">Select store</option>}
                  {locations.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
                </Select>
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-[12px]">
                <div className="flex min-w-0 flex-col gap-[8px]">
                  <label htmlFor="waste-form-item" className={LABEL}>Item</label>
                  <div className="relative">
                    {item && (
                      <span className="pointer-events-none absolute top-[8px] left-[14px] z-10 grid size-[32px] place-items-center rounded-[8px] bg-background-subtle text-primary">
                        <BruviIcon name="parcel" size={18} />
                      </span>
                    )}
                    <Select
                      id="waste-form-item"
                      selectSize="default"
                      value={item?.ingredient_id ?? ""}
                      disabled={!item || command.isPending}
                      onChange={(event) => setItem(event.target.value)}
                      className={cn("h-[48px] truncate border-2 border-focus text-[14px] leading-[20px]", item && "pl-[54px]")}
                    >
                      {!item && <option value="">{location && stock.isPending ? "Loading stock…" : "No stock items"}</option>}
                      {items.map((entry) => (
                        <option key={entry.ingredient_id} value={entry.ingredient_id}>{entry.name} · {entry.unit}</option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="flex flex-col gap-[8px]">
                  <label htmlFor="waste-quantity" className={LABEL}>Qty</label>
                  <div className="flex h-[48px] items-center gap-[2px] rounded-[12px] border border-border-strong px-[4px]">
                    <Button type="button" variant="secondary" aria-label="Decrease quantity" className="h-[36px] w-[36px] shrink-0 px-0" disabled={!item || qty <= 0 || command.isPending} onClick={() => setQuantity(String(Math.max(0, Number((qty - 1).toFixed(3)))))}>
                      −
                    </Button>
                    <input
                      id="waste-quantity"
                      type="number"
                      aria-label="Waste quantity"
                      min={wholeUnits ? 1 : 0.001}
                      step={wholeUnits ? 1 : 0.001}
                      max={999999999}
                      required
                      disabled={!item || command.isPending}
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      className={cn(PRICE, "min-w-0 flex-1 text-center text-[16px] leading-[24px] outline-none focus-visible:ring-2 focus-visible:ring-focus [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none")}
                    />
                    <Button type="button" variant="secondary" aria-label="Increase quantity" className="h-[36px] w-[36px] shrink-0 px-0" disabled={!item || command.isPending} onClick={() => setQuantity(String(Number((qty + 1).toFixed(3))))}>
                      +
                    </Button>
                  </div>
                </div>
              </div>

              <fieldset className="min-w-0">
                <legend className={cn(LABEL, "mb-[8px]")}>Reason</legend>
                <div className="flex flex-wrap gap-[8px]">
                  {reasonOptions.map((option) => (
                    <Button
                      key={option}
                      type="button"
                      variant={reason === option ? "default" : "workspace"}
                      size="compact"
                      aria-pressed={reason === option}
                      disabled={command.isPending}
                      onClick={() => setReason(option)}
                      className="rounded-[18px] border px-[12px] shadow-none"
                    >
                      {option}
                    </Button>
                  ))}
                </div>
                {!reasonOptions.length && (
                  <p className="text-[12px] leading-[16px] text-text-muted">
                    {wasteReasons.error ? wasteReasons.error.message : wasteReasons.isPending ? "Loading waste reasons…" : "No waste reasons configured"}
                  </p>
                )}
              </fieldset>

              <div className="flex flex-col gap-[8px]">
                <label htmlFor="waste-linked-order" className={LABEL}>Linked order (optional)</label>
                <div className="flex items-center gap-2">
                  <Input
                    id="waste-linked-order"
                    type="text"
                    placeholder="Order number"
                    maxLength={64}
                    disabled={!location || !permissions?.waste || command.isPending}
                    value={orderNumber}
                    onChange={(event) => { setOrderNumber(event.target.value); setOrderLookup(""); }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        setOrderLookup(orderNumber.trim());
                      }
                    }}
                    className="h-[48px] min-w-0 flex-1 border border-border-strong px-[16px] text-[16px] leading-[24px]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!location || !permissions?.waste || !orderNumber.trim() || command.isPending}
                    onClick={() => {
                      if (orderLookup === orderNumber.trim()) void orderQuery.refetch();
                      else setOrderLookup(orderNumber.trim());
                    }}
                  >
                    Find order
                  </Button>
                </div>
                {orderLookup && (
                  <p role="status" className="text-caption text-text-secondary">
                    {orderQuery.isFetching ? "Looking up order…" : orderQuery.error?.message ??
                      (linkedOrder ? `Linked to ${linkedOrder.order_number}` : "No order with that number at this store.")}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-[8px]">
                <label htmlFor="waste-note" className={LABEL}>Note (optional)</label>
                <Input
                  id="waste-note"
                  type="text"
                  maxLength={1000}
                  disabled={command.isPending}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="h-[48px] border border-border-strong px-[16px] text-[16px] leading-[24px]"
                />
              </div>

              {(command.error || stock.error) && <p role="alert" className="text-[14px] leading-[20px] text-error">{(command.error || stock.error)?.message}</p>}
              {item && qty > item.on_hand && <p className="text-[14px] leading-[20px] text-warning">Available stock: {item.on_hand} {item.unit}.</p>}
              {command.isSuccess && <p role="status" className="text-[14px] leading-[20px] text-success">Waste entry posted.</p>}
            </div>

            <div className="flex min-h-[81px] items-center justify-between gap-[12px] border-t border-border px-[20px] py-[16px]">
              <div className="flex flex-col">
                <span className="text-[12px] leading-[16px] font-medium text-text-secondary">Waste value</span>
                <span className={cn(PRICE, "text-[16px] leading-[24px]")}>{valueInr === null ? "—" : `₹${money(valueInr)}`}</span>
              </div>
              <Button type="submit" className="shadow-none" disabled={!canPost}>Log waste</Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
