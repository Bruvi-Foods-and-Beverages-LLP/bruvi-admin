"use client";

import { isWholeStockUnit } from "@/lib/inventory/stock-units";
import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { BruviIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { InventoryDetailHeader } from "./inventory-header-and-tabs";
import { InventoryEmptyState, InventoryQueryState } from "./inventory-query-state";
import { TransferLineLabel, TransferTable, TRANSFER_NUMBER } from "./transfer-table";
import type { InventoryAlerts } from "@/lib/inventory/dashboard-types";
import { useInventory } from "@/lib/inventory/use-inventory";
import { money, useOperations, useStock, useStockCommand, useStockLocations, type Operation } from "@/lib/inventory/stock-forms";
import { warehouseHref } from "@/lib/warehouse/use-warehouse";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/formatters";

const STATUS: Record<string, { label: string; tone: string }> = {
  requested: { label: "Requested", tone: "bg-background-subtle text-text-secondary" },
  picking: { label: "Picking", tone: "bg-warning-surface text-warning" },
  packed: { label: "Packed", tone: "bg-warning-surface text-warning" },
  in_transit: { label: "Dispatched", tone: "bg-info-surface text-info" },
  partially_received: { label: "Partially received", tone: "bg-warning-surface text-warning" },
  received: { label: "Received", tone: "bg-success-surface text-success" },
  rejected: { label: "Rejected", tone: "bg-error-surface text-error" },
};
const CARD = "rounded-[16px] shadow-none";
const HEADING = "text-[18px] leading-[26px] font-extrabold text-text";
const LABEL = "text-[14px] leading-[20px] font-bold text-text";
const CAPTION = "text-[12px] leading-[16px] font-medium text-text-secondary";
const QUANTITY_FIELD = cn(TRANSFER_NUMBER, "ml-auto h-[36px] w-[80px] rounded-[12px] border px-[8px] text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none");
const BUSINESS_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", dateStyle: "short" });
const TIME = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
const QUANTITY = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 6 });

type Transfer = Operation;
type Location = ReturnType<typeof useStockLocations>["allLocations"][number];

function shortId(id: string) {
  return `TR-${id.slice(0, 4).toUpperCase()}`;
}

function statusFor(transfer: Transfer) {
  const pick = transfer.fulfillment?.pick_status;
  if (transfer.status === "requested" && (pick === "packed" || pick === "picking")) return STATUS[pick];
  return STATUS[transfer.status] ?? STATUS.requested;
}

function transferCost(transfer: Transfer) {
  return transfer.lines.reduce((sum, line) => sum + line.quantity * line.unit_cost_paise, 0) / 100;
}

function validQuantity(quantity: number, unit: string, min: number) {
  return Number.isFinite(quantity) && quantity >= min && quantity <= 999999999 &&
    quantity === Number(quantity.toFixed(3)) &&
    (!isWholeStockUnit(unit) || Number.isInteger(quantity));
}

function lastEvent(transfer: Transfer, status: string) {
  return transfer.history?.findLast((event) => event.status === status);
}

function lotDetails(transfer: Transfer, ingredientId: string, unit: string) {
  const lots = new Set(
    (transfer.fulfillment?.allocations ?? []).flatMap(({ ingredient_id, lot }) => {
      if (ingredient_id !== ingredientId || !lot) return [];
      const expiry = lot.expires_on
        ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
          .format(new Date(lot.expires_on))
        : null;
      return [expiry ? `${lot.lot_code} · exp ${expiry}` : lot.lot_code];
    }),
  );
  return lots.size ? [...lots].join(", ") : unit;
}

export function TransferStockView({
  initialTransferId, startNew = false, initialSourceId, initialDestinationId, initialItemId,
}: {
  initialTransferId?: string;
  startNew?: boolean;
  initialSourceId?: string;
  initialDestinationId?: string;
  initialItemId?: string;
}) {
  const { allLocations, permissions, loading, error } = useStockLocations();
  const query = useOperations("transfer", undefined, true);
  const alerts = useInventory<InventoryAlerts>("alerts");
  const command = useStockCommand();
  const [selectedId, setSelectedId] = React.useState(initialTransferId);
  const [mode, setMode] = React.useState<"detail" | "create" | "receive">(startNew ? "create" : "detail");
  const [notice, setNotice] = React.useState("");
  const transfers = query.data ?? [];
  const transfer = selectedId ? transfers.find((record) => record.id === selectedId) : transfers[0];
  const source = allLocations.find((loc) => loc.id === transfer?.location_id);
  const destination = allLocations.find((loc) => loc.id === transfer?.destination_id);
  const lowStockCount = alerts.data?.total;
  const canTransfer = !!permissions?.transfer;

  if (loading || error || query.isPending || query.error) {
    return <InventoryQueryState title="Stock transfers" tab="transfers" error={error ?? query.error} retry={query.refetch} />;
  }

  function open(mode: "detail" | "create" | "receive") {
    setNotice("");
    command.reset();
    setMode(mode);
  }

  if (mode === "create" && canTransfer) {
    return (
      <NewTransfer
        locations={allLocations}
        initialSource={initialSourceId}
        initialDestination={initialDestinationId}
        initialItem={initialItemId}
        lowStockCount={lowStockCount}
        onCancel={() => open("detail")}
        onCreated={(id) => {
          setMode("detail");
          setSelectedId(id);
          setNotice(`Created ${shortId(id)}.`);
        }}
      />
    );
  }

  if (mode === "receive" && transfer && !transfer.fulfillment && canTransfer && destination) {
    return (
      <ReceiveTransfer
        transfer={transfer}
        lowStockCount={lowStockCount}
        onCancel={() => open("detail")}
        onReceived={(status) => {
          setMode("detail");
          setNotice(status === "partially_received" ? `Recorded partial receipt for ${shortId(transfer.id)}.` : `Received ${shortId(transfer.id)}.`);
        }}
      />
    );
  }

  function transition(action: "dispatch" | "reject") {
    if (!transfer || command.isPending) return;
    command.mutate({ action, operation_id: transfer.id }, {
      onSuccess: () => setNotice(`${action === "dispatch" ? "Dispatched" : "Rejected"} ${shortId(transfer.id)}.`),
    });
  }

  const warehouseLink = transfer && source?.kind === "warehouse" && destination?.kind === "outlet"
    ? warehouseHref(`/warehouse/transfers?transfer_id=${transfer.id}`, source.id)
    : null;
  const requested = transfer?.status === "requested";
  const receivable = transfer?.status === "in_transit" || transfer?.status === "partially_received";

  return (
    <div className="w-full @container flex flex-col gap-[24px] pb-[24px]">
      <InventoryDetailHeader
        breadcrumb={transfer ? `Inventory / Transfers / ${shortId(transfer.id)}` : "Inventory / Transfers"}
        title={transfer ? `Transfer ${shortId(transfer.id)}` : "Stock transfers"}
        active="transfers"
        lowStockCount={lowStockCount}
        actions={(
          <>
            {transfer && <Button type="button" size="compact" variant="workspace" onClick={() => window.print()}>Print challan</Button>}
            {canTransfer && <Button type="button" size="compact" className="shadow-none" onClick={() => open("create")}>New transfer</Button>}
          </>
        )}
      />
      {notice && <p role="status" className="rounded-[12px] bg-info-surface p-[12px] text-[14px] text-info">{notice}</p>}
      {command.error && <p role="alert" className="text-[14px] text-error">{command.error.message}</p>}
      <div className="grid items-start gap-[24px] @5xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className="flex min-w-0 flex-col gap-[24px]">
          {transfer ? (
            <>
              <TransferRoute transfer={transfer} source={source} destination={destination} />
              <TransferDetails transfer={transfer} destination={destination} />
            </>
          ) : (
            <Card className={CARD}>
              <InventoryEmptyState
                title={selectedId ? "Transfer unavailable" : "No stock transfers yet"}
                description={selectedId ? "Select an available transfer from the history." : "Create a transfer to move stock between locations."}
                actionLabel={!selectedId && canTransfer ? "New transfer" : undefined}
                onAction={!selectedId && canTransfer ? () => open("create") : undefined}
              />
            </Card>
          )}
        </section>

        <section className="flex min-w-0 flex-col gap-[16px]">
          <TransferHistory
            transfers={transfers}
            locations={allLocations}
            selectedId={transfer?.id}
            onSelect={(id) => { open("detail"); setSelectedId(id); }}
          />
          {transfer && (transfer.fulfillment?.driver_name || warehouseLink || (canTransfer && (requested || receivable))) && (
            <Card className={cn(CARD, "flex min-h-[74px] flex-wrap items-center justify-between gap-[12px] px-[20px] py-[16px]")}>
              {transfer.fulfillment?.driver_name ? (
                <div className="flex min-w-0 flex-1 items-center gap-[12px]">
                  <span className="grid size-[40px] shrink-0 place-items-center rounded-full bg-background-subtle text-[12px] font-bold">
                    {transfer.fulfillment.driver_name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")}
                  </span>
                  <div className="min-w-0">
                    <p className={cn(LABEL, "truncate")} title={transfer.fulfillment.driver_name}>{transfer.fulfillment.driver_name} · Driver</p>
                    {transfer.fulfillment.vehicle_reference && <p className={cn(CAPTION, "truncate")}>{transfer.fulfillment.vehicle_reference}</p>}
                  </div>
                </div>
              ) : <p className={LABEL}>Transfer actions</p>}
              <div className="flex flex-wrap items-center gap-[8px]">
                {warehouseLink && <Button asChild size="compact" variant="link" className="h-auto px-0"><Link href={warehouseLink}>Warehouse fulfillment</Link></Button>}
                {canTransfer && source && requested && !transfer.fulfillment && !warehouseLink && (
                  <Button type="button" size="compact" disabled={command.isPending} onClick={() => transition("dispatch")}>Dispatch</Button>
                )}
                {canTransfer && source && requested && !transfer.fulfillment && (
                  <Button type="button" variant="workspace" size="compact" disabled={command.isPending} onClick={() => transition("reject")}>Reject</Button>
                )}
                {canTransfer && destination && receivable && !transfer.fulfillment && (
                  <Button type="button" size="compact" onClick={() => open("receive")}>Record receipt</Button>
                )}
              </div>
            </Card>
          )}
        </section>
      </div>
    </div>
  );
}

function TransferHistory({ transfers, locations, selectedId, onSelect }: {
  transfers: Transfer[];
  locations: Location[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const today = BUSINESS_DATE.format(new Date());
  const allToday = transfers.length > 0 && transfers.every((transfer) => BUSINESS_DATE.format(new Date(transfer.created_at)) === today);
  return (
    <Card className={cn(CARD, "flex min-h-[240px] flex-col @5xl:min-h-[559px]")}>
      <div className="flex min-h-[58px] items-center justify-between gap-[8px] border-b border-border px-[20px]">
        <h2 className={HEADING}>{allToday ? "Today’s transfers" : "Transfer history"}</h2>
        <span className={cn(CAPTION, "tnum")}>{transfers.length} · ₹{money(transfers.reduce((sum, transfer) => sum + transferCost(transfer), 0))}</span>
      </div>
      {!transfers.length ? (
        <InventoryEmptyState compact title="No transfers recorded" description="Stock movements between locations will appear here." />
      ) : (
        <div className="max-h-[500px] divide-y divide-border overflow-y-auto [scrollbar-width:thin]">
          {transfers.map((transfer) => {
            const status = statusFor(transfer);
            const eta = transfer.fulfillment?.eta_at;
            const source = locations.find((location) => location.id === transfer.location_id);
            return (
              <button
                type="button"
                key={transfer.id}
                aria-pressed={transfer.id === selectedId}
                onClick={() => onSelect(transfer.id)}
                className={cn(
                  "flex min-h-[61px] w-full cursor-pointer items-center justify-between gap-[12px] px-[20px] py-[12px] text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
                  transfer.id === selectedId ? "bg-surface-brand" : "hover:bg-background-subtle",
                )}
              >
                <span className="min-w-0">
                  <span className={cn(LABEL, "block truncate")}>{shortId(transfer.id)} → {transfer.destination_name ?? "Destination"}</span>
                  <span className={cn(CAPTION, "block truncate")}>
                    {source?.code ?? transfer.location_name ?? "Source"} · {transfer.lines.length} {transfer.lines.length === 1 ? "line" : "lines"}
                    {eta ? ` · ETA ${TIME.format(new Date(eta))}` : ""}
                  </span>
                </span>
                <Badge className={cn("h-[24px] shrink-0 px-[8px] text-[12px] leading-[16px] font-bold", status.tone)}>{status.label}</Badge>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function TransferRoute({ transfer, source, destination }: { transfer: Transfer; source?: Location; destination?: Location }) {
  const dispatch = lastEvent(transfer, "in_transit");
  const receipt = lastEvent(transfer, transfer.status === "rejected" ? "rejected" : transfer.status === "partially_received" ? "partially_received" : "received");
  const eta = transfer.fulfillment?.eta_at;
  const packed = transfer.fulfillment?.pick_status === "packed";
  const milestones = [
    { label: "Created", detail: TIME.format(new Date(transfer.created_at)), done: true, active: false },
    { label: "Picked & packed", detail: packed ? "Packed" : transfer.fulfillment?.pick_status === "picking" ? "Picking" : "Pending", done: packed, active: transfer.fulfillment?.pick_status === "picking" },
    { label: "Dispatched", detail: dispatch ? TIME.format(new Date(dispatch.at)) : "Pending", done: !!dispatch, active: transfer.status === "in_transit" },
    {
      label: transfer.status === "rejected" ? "Rejected" : transfer.status === "partially_received" ? "Partial receipt" : "Received",
      detail: receipt ? TIME.format(new Date(receipt.at)) : eta ? `ETA ${TIME.format(new Date(eta))}` : "Pending",
      done: transfer.status === "received", active: transfer.status === "partially_received",
    },
  ];
  return (
    <Card className={cn(CARD, "flex min-h-[178px] flex-col gap-[20px] p-[20px]")}>
      <div className="grid min-h-[60px] items-center gap-[16px] sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1.2fr)]">
        <div className="min-w-0">
          <p className={cn(CAPTION, "font-bold")}>From</p>
          <p className="truncate text-[16px] leading-[24px] font-bold" title={source?.code ?? transfer.location_name ?? undefined}>{source?.code ?? transfer.location_name ?? "Source"}</p>
          {source && <p className={cn(CAPTION, "truncate")} title={source.name}>{source.name}</p>}
        </div>
        <div className="flex items-center gap-[8px]">
          <span aria-hidden="true" className="h-[2px] flex-1 bg-primary" />
          <span className="flex min-h-[36px] items-center gap-[4px] rounded-full bg-info-surface px-[12px] text-[12px] leading-[16px] font-bold text-info">
            {transfer.fulfillment?.vehicle_reference
              ? <Image src="/images/inventory/transfer-vehicle.svg" alt="" width={16} height={16} unoptimized />
              : <BruviIcon name="parcel" size={16} />}
            {transfer.fulfillment?.vehicle_reference ?? statusFor(transfer).label}
          </span>
          <span aria-hidden="true" className="h-[2px] flex-1 bg-border-input" />
        </div>
        <div className="min-w-0 sm:text-right">
          <p className={cn(CAPTION, "font-bold")}>To</p>
          <p className="truncate text-[16px] leading-[24px] font-bold" title={[transfer.destination_name, destination?.code].filter(Boolean).join(" · ")}>{transfer.destination_name ?? "Destination"}{destination?.code ? ` · ${destination.code}` : ""}</p>
          {transfer.actor_name && <p className={cn(CAPTION, "truncate")} title={transfer.actor_name}>Requested by {transfer.actor_name}</p>}
        </div>
      </div>
      <div className="grid min-h-[56px] grid-cols-2 gap-[8px] sm:grid-cols-4">
        {milestones.map(({ label, detail, done, active }) => (
          <div key={label} className="flex flex-col gap-[8px]">
            <span aria-hidden="true" className={cn("h-[4px] rounded-full", active ? "bg-primary" : done ? "bg-success" : "bg-border")} />
            <p className={cn(LABEL, !done && !active && "text-text-secondary")}>{label}</p>
            <p className={cn(CAPTION, active && "font-bold text-primary")}>{detail}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function TransferDetails({ transfer, destination }: { transfer: Transfer; destination?: Location }) {
  const showForecast = ["requested", "in_transit", "partially_received"].includes(transfer.status);
  const destinationStock = useStock(showForecast ? destination?.id : undefined);
  const dispatched = ["in_transit", "partially_received", "received"].includes(transfer.status);
  const dispatch = lastEvent(transfer, "in_transit");
  const eta = transfer.fulfillment?.eta_at;
  const metadata = [
    { label: "Vehicle", value: transfer.fulfillment?.vehicle_reference },
    { label: "Dispatched", value: dispatch ? formatDateTime(dispatch.at, "short") : null },
    { label: "Driver", value: transfer.fulfillment?.driver_name },
    { label: "ETA at store", value: eta ? formatDateTime(eta, "short") : null },
  ];
  return (
    <Card className={cn(CARD, "@5xl:min-h-[447px]")}>
      <div className="flex min-h-[58px] items-center justify-between gap-[12px] px-[20px] py-[12px]">
        <h2 className={HEADING}>Lines · {transfer.lines.length} {transfer.lines.length === 1 ? "item" : "items"}</h2>
        {transfer.reason && <span className={CAPTION}>{transfer.reason}</span>}
      </div>
      <TransferTable columns={[
        { label: "Item · batch" },
        { label: dispatched ? "Qty sent" : "Qty requested", width: 120 },
        { label: "At source", width: 132 },
        { label: "Store after", width: 108 },
        { label: "Value", width: 106 },
      ]}>
        {transfer.lines.map((line) => {
          const receipt = transfer.history?.findLast((event) => event.action === "receive" && event.lines?.some((entry) => entry.ingredient_id === line.ingredient_id))
            ?.lines?.find((entry) => entry.ingredient_id === line.ingredient_id);
          const balance = destinationStock.data?.find((item) => item.ingredient_id === line.ingredient_id && item.version > 0);
          const remaining = Math.max(0, line.quantity - (line.received_quantity ?? 0));
          const forecast = balance && remaining > 0 ? `${QUANTITY.format(balance.on_hand)} → ${QUANTITY.format(balance.on_hand + remaining)}` : null;
          return (
            <tr key={line.ingredient_id}>
              <td><TransferLineLabel name={line.name} detail={lotDetails(transfer, line.ingredient_id, line.unit)} /></td>
              <td className={cn(TRANSFER_NUMBER, "text-right")}>{QUANTITY.format(line.quantity)} {line.unit}</td>
              <td className="text-right text-[14px] leading-[20px] font-normal text-text-secondary tnum">
                {QUANTITY.format(line.before_quantity)}{dispatched ? ` → ${QUANTITY.format(line.before_quantity - line.quantity)}` : ""}
              </td>
              <td
                className={cn("text-right text-[14px] leading-[20px] font-bold tnum", receipt || forecast ? "text-success" : "text-text-muted")}
                title={forecast ? "Projected balance after receiving the remaining quantity" : receipt ? "Balance at the latest receipt" : undefined}
              >
                {forecast ?? (receipt ? `${QUANTITY.format(receipt.before_quantity)} → ${QUANTITY.format(receipt.before_quantity + receipt.quantity)}` : "—")}
              </td>
              <td className={cn(TRANSFER_NUMBER, "text-right")}>₹{money(line.quantity * line.unit_cost_paise / 100)}</td>
            </tr>
          );
        })}
      </TransferTable>
      <div className="flex min-h-[56px] items-center justify-between gap-[12px] px-[20px] text-[14px] leading-[20px] text-text-secondary">
        <span>Transfer value at cost</span>
        <span className={cn(TRANSFER_NUMBER, "text-[16px] leading-[24px] text-text")}>₹{money(transferCost(transfer))}</span>
      </div>
      <div className="grid grid-cols-2 gap-[12px] px-[20px] pb-[20px] sm:grid-cols-4">
        {metadata.map(({ label, value }) => (
          <div key={label} className={cn("flex min-h-[64px] flex-col justify-center gap-[4px] rounded-[16px] p-[12px]", label === "ETA at store" ? "bg-info-surface" : "bg-background-subtle")}>
            <p className={cn(CAPTION, label === "ETA at store" && "text-info")}>{label}</p>
            <p className={cn(LABEL, label === "ETA at store" && "text-info")}>{value ?? "—"}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function NewTransfer({ locations, initialSource, initialDestination, initialItem, lowStockCount, onCancel, onCreated }: {
  locations: Location[];
  initialSource?: string;
  initialDestination?: string;
  initialItem?: string;
  lowStockCount?: number;
  onCancel: () => void;
  onCreated: (id: string) => void;
}) {
  const [sourceChoice, setSource] = React.useState(initialSource);
  const [destinationChoice, setDestination] = React.useState(initialDestination);
  const source = locations.find((loc) => loc.id === sourceChoice)
    ?? locations.find((loc) => loc.kind === "warehouse" && loc.id !== initialDestination)
    ?? locations.find((loc) => loc.id !== initialDestination);
  const destination = locations.find((loc) => loc.id === destinationChoice && loc.id !== source?.id)
    ?? locations.find((loc) => loc.kind === "outlet" && loc.id !== source?.id)
    ?? locations.find((loc) => loc.id !== source?.id);
  const sourceStock = useStock(source?.id);
  const destinationStock = useStock(destination?.id);
  const available = sourceStock.data ?? [];
  const command = useStockCommand();
  const [draftRows, setDraftRows] = React.useState([{ itemId: initialItem ?? "", quantity: "1" }]);
  const [candidate, setCandidate] = React.useState("");
  const [choosing, setChoosing] = React.useState(false);
  const rows = draftRows.flatMap((row, index) => {
    const item = available.find((entry) => entry.ingredient_id === row.itemId) ?? (index === 0 && !row.itemId ? available[0] : undefined);
    if (!item) return [];
    const balance = destinationStock.data?.find((entry) => entry.ingredient_id === item.ingredient_id);
    const par = balance ? Math.max(balance.par_level ?? 0, balance.ingredient_reorder_level ?? balance.reorder_level) : null;
    const suggested = balance && par !== null && balance.version > 0 ? Math.min(item.on_hand, Math.max(0, par - balance.on_hand)) : null;
    return [{ item, index, balance, par, suggested, quantity: row.quantity }];
  });
  const unused = available.filter((item) => !rows.some((row) => row.item.ingredient_id === item.ingredient_id));
  const value = rows.reduce((sum, row) => sum + Number(row.quantity) * row.item.unit_cost_paise, 0) / 100;
  const ready = !!(source && destination && rows.length && rows.every(({ item, quantity }) =>
    validQuantity(Number(quantity), item.unit, 0.001) && Number(quantity) <= item.on_hand));

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || command.isPending || !source || !destination) return;
    command.mutate({
      action: "transfer",
      location_id: source.id,
      destination_id: destination.id,
      lines: rows.map(({ item, quantity }) => ({ ingredient_id: item.ingredient_id, quantity: Number(quantity) })),
    }, { onSuccess: ({ id }) => onCreated(id) });
  }

  return (
    <form onSubmit={submit} className="w-full @container flex flex-col gap-[24px] pb-[24px]">
      <InventoryDetailHeader
        title="New transfer" breadcrumb="Inventory / Transfers / New" active="transfers" lowStockCount={lowStockCount}
        actions={(
          <>
            <Button type="button" size="compact" variant="workspace" onClick={onCancel} disabled={command.isPending}>Cancel</Button>
            <Button type="submit" size="compact" disabled={!ready || command.isPending}>
              <BruviIcon name="send" size={16} className="mr-[8px]" />
              {source?.kind === "warehouse" ? "Send to warehouse" : "Request transfer"}
            </Button>
          </>
        )}
      />
      <div className="grid items-start gap-[16px] @5xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className="flex min-w-0 flex-col gap-[16px]">
          <Card className={cn(CARD, "flex flex-col gap-[16px] p-[20px]")}>
            <h2 className={HEADING}>From and to</h2>
            <div className="grid items-end gap-[16px] sm:grid-cols-[minmax(0,1fr)_16px_minmax(0,1fr)]">
              <label className={cn(LABEL, "flex flex-col gap-[4px]")}>
                From
                <Select selectSize="default" value={source?.id ?? ""} className="h-[48px] border-border-strong font-normal" onChange={(event) => {
                  setSource(event.target.value);
                  setDraftRows([{ itemId: "", quantity: "1" }]);
                  setCandidate("");
                  setChoosing(false);
                }}>
                  {!source && <option value="">Choose source</option>}
                  {locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.code} · {loc.name}</option>)}
                </Select>
              </label>
              <span className="mb-[16px] hidden text-text-secondary sm:block"><BruviIcon name="arrow-right" size={16} /></span>
              <label className={cn(LABEL, "flex flex-col gap-[4px]")}>
                To
                <Select selectSize="default" value={destination?.id ?? ""} className="h-[48px] border-border-strong font-normal" onChange={(event) => setDestination(event.target.value)}>
                  {!destination && <option value="">Choose destination</option>}
                  {locations.filter((loc) => loc.id !== source?.id).map((loc) => <option key={loc.id} value={loc.id}>{loc.name} · {loc.code}</option>)}
                </Select>
              </label>
            </div>
            <p className={CAPTION}>Dispatch and receipt details will appear after the transfer is scheduled.</p>
          </Card>
          <Card className={CARD}>
            <div className="flex min-h-[74px] items-center justify-between gap-[12px] px-[20px] py-[16px]">
              <div>
                <h2 className={HEADING}>Lines</h2>
                <p className={CAPTION}>Suggested quantities use destination par and available source stock.</p>
              </div>
              <Button type="button" variant="link" disabled={!unused.length} onClick={() => { setCandidate(unused[0]?.ingredient_id ?? ""); setChoosing((open) => !open); }}>
                <BruviIcon name="add" size={16} className="mr-[8px]" /> Add line
              </Button>
            </div>
            {choosing && (
              <div className="flex gap-[8px] border-t border-border px-[20px] py-[12px]">
                <Select aria-label="Ingredient to add" containerClassName="min-w-0 flex-1" value={candidate} onChange={(event) => setCandidate(event.target.value)}>
                  {unused.map((item) => <option key={item.ingredient_id} value={item.ingredient_id}>{item.name}</option>)}
                </Select>
                <Button type="button" size="compact" disabled={!unused.some((item) => item.ingredient_id === candidate)} onClick={() => {
                  setDraftRows((previous) => [...previous, { itemId: candidate, quantity: "1" }]);
                  setChoosing(false);
                }}>Add</Button>
              </div>
            )}
            <TransferTable columns={[{ label: "Item" }, { label: "At source", width: 110 }, { label: "Store has / par", width: 136 }, { label: "Suggested", width: 96 }, { label: "Send", width: 126 }]}>
              {rows.length === 0 && <tr><td colSpan={5} className={CAPTION}>{sourceStock.isPending && source ? "Loading source stock…" : "No source stock available."}</td></tr>}
              {rows.map(({ item, index, balance, par, suggested, quantity }) => (
                <tr key={item.ingredient_id}>
                  <td>
                    <div className="flex items-center gap-[8px]">
                      <div className="min-w-0 flex-1">
                        <TransferLineLabel name={item.name} detail={item.unit} />
                      </div>
                      <Button type="button" variant="ghost" size="sm" className="h-[28px] w-[28px] px-0" aria-label={`Remove ${item.name}`} onClick={() => setDraftRows((previous) => previous.filter((_, rowIndex) => rowIndex !== index))}>×</Button>
                    </div>
                  </td>
                  <td className={cn(TRANSFER_NUMBER, "text-right")}>{QUANTITY.format(item.on_hand)}</td>
                  <td className={cn(TRANSFER_NUMBER, "text-right")}>{balance && par !== null ? `${QUANTITY.format(balance.on_hand)} / ${QUANTITY.format(par)}` : "—"}</td>
                  <td className={cn(TRANSFER_NUMBER, "text-right")}>{suggested === null ? "—" : QUANTITY.format(suggested)}</td>
                  <td>
                    <Input type="number" min="0.001" max={item.on_hand} step="0.001" aria-label={`Send quantity for ${item.name}`} value={quantity}
                      onChange={(event) => {
                        const next = event.target.value;
                        setDraftRows((previous) => previous.map((row, rowIndex) => rowIndex === index ? { ...row, quantity: next } : row));
                      }}
                      className={QUANTITY_FIELD}
                    />
                  </td>
                </tr>
              ))}
            </TransferTable>
          </Card>
          {(command.error || sourceStock.error || destinationStock.error) && <p role="alert" className="text-[14px] text-error">{(command.error || sourceStock.error || destinationStock.error)?.message}</p>}
        </section>
        <Card className={cn(CARD, "flex min-h-[244px] flex-col gap-[8px] p-[20px]")}>
          <h2 className={HEADING}>Summary</h2>
          {[
            ["Lines", rows.length],
            ["Value at cost", `₹${money(value)}`],
            ["Destination", destination?.name ?? "—"],
          ].map(([label, display]) => (
            <div key={label} className="flex min-h-[36px] items-center justify-between gap-[12px] text-[14px] leading-[20px]">
              <span className="text-text-secondary">{label}</span>
              <span className="text-right font-bold">{display}</span>
            </div>
          ))}
        </Card>
      </div>
    </form>
  );
}

function ReceiveTransfer({ transfer, lowStockCount, onCancel, onReceived }: {
  transfer: Transfer;
  lowStockCount?: number;
  onCancel: () => void;
  onReceived: (status: string) => void;
}) {
  const command = useStockCommand();
  const stock = useStock(transfer.destination_id ?? undefined);
  const [quantities, setQuantities] = React.useState<Record<string, string>>({});
  const [closeShort, setCloseShort] = React.useState(false);
  const [note, setNote] = React.useState("");
  const rows = transfer.lines.map((line) => {
    const remaining = Number(Math.max(0, line.quantity - (line.received_quantity ?? 0)).toFixed(6));
    const input = quantities[line.ingredient_id] ?? String(remaining);
    return { line, remaining, input, received: Number(input) };
  });
  const ready = rows.some((row) => row.received > 0) && rows.every(({ received, remaining, line }) =>
    validQuantity(received, line.unit, 0) && received <= remaining) && (!closeShort || note.trim().length > 0);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || command.isPending) return;
    command.mutate({
      action: "receive",
      operation_id: transfer.id,
      lines: rows.filter((row) => row.received > 0).map(({ line, received }) => ({ ingredient_id: line.ingredient_id, quantity: received })),
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(closeShort ? { close_short: true } : {}),
    }, { onSuccess: (result) => onReceived(result.status) });
  }

  return (
    <form onSubmit={submit} className="w-full @container flex flex-col gap-[24px] pb-[24px]">
      <InventoryDetailHeader
        title={`Receive ${shortId(transfer.id)}`} breadcrumb={`Inventory / Transfers / ${shortId(transfer.id)}`} active="transfers" lowStockCount={lowStockCount}
        actions={(
          <>
            <Button type="button" size="compact" variant="workspace" onClick={onCancel} disabled={command.isPending}>Cancel</Button>
            <Button type="submit" size="compact" disabled={!ready || command.isPending}>Confirm receipt</Button>
          </>
        )}
      />
      <div className="grid items-start gap-[16px] @5xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-[16px]">
          <Card className={CARD}>
            <div className="min-h-[74px] px-[20px] py-[16px]">
              <h2 className={HEADING}>Check each line</h2>
              <p className={CAPTION}>{transfer.location_name} → {transfer.destination_name}</p>
            </div>
            <TransferTable columns={[{ label: "Item" }, { label: "Remaining", width: 106 }, { label: "Received", width: 112 }, { label: "Difference", width: 112 }, { label: "Status", width: 112 }]}>
              {rows.map(({ line, remaining, input, received }) => (
                <tr key={line.ingredient_id}>
                  <td><TransferLineLabel name={line.name} detail={lotDetails(transfer, line.ingredient_id, line.unit)} /></td>
                  <td className={cn(TRANSFER_NUMBER, "text-right")}>{QUANTITY.format(remaining)}</td>
                  <td>
                    <Input type="number" min={0} max={remaining} step="0.001" aria-label={`Received quantity for ${line.name}`} value={input}
                      onChange={(event) => {
                        const next = event.target.value;
                        setQuantities((previous) => ({ ...previous, [line.ingredient_id]: next }));
                      }}
                      className={cn(QUANTITY_FIELD, received !== remaining && "border-error")}
                    />
                  </td>
                  <td className={cn(TRANSFER_NUMBER, "text-right", received !== remaining && "text-error")}>{QUANTITY.format(received - remaining)}</td>
                  <td className="text-right"><Badge className={received === remaining ? "bg-success-surface text-success" : "bg-warning-surface text-warning"}>{received === remaining ? "OK" : "Variance"}</Badge></td>
                </tr>
              ))}
            </TransferTable>
          </Card>
          <Card className={cn(CARD, "flex flex-col gap-[12px] p-[20px]")}>
            <h2 className={HEADING}>On arrival</h2>
            <label className="flex items-center gap-[8px] text-[14px] leading-[20px] text-text-secondary">
              <input type="checkbox" checked={closeShort} onChange={(event) => setCloseShort(event.target.checked)} />
              Close short and record the remaining quantity as a discrepancy
            </label>
            <label className={cn(LABEL, "flex flex-col gap-[4px]")}>
              Note for the warehouse
              <textarea
                maxLength={1000}
                required={closeShort}
                className="min-h-[64px] rounded-[12px] border border-border-strong px-[12px] py-[10px] text-[14px] leading-[20px] font-normal"
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
            {command.error && <p role="alert" className="text-[14px] text-error">{command.error.message}</p>}
          </Card>
        </div>
        <Card className={cn(CARD, "flex flex-col gap-[8px] p-[20px]")}>
          <div>
            <h2 className={HEADING}>Store after receipt</h2>
            <p className={CAPTION}>{transfer.destination_name}</p>
          </div>
          {rows.map(({ line, received }) => {
            const balance = stock.data?.find((item) => item.ingredient_id === line.ingredient_id);
            return (
              <div key={line.ingredient_id} className="flex min-h-[36px] items-center justify-between gap-[12px] text-[14px] leading-[20px]">
                <span className="text-text-secondary">{line.name}</span>
                <span className="text-right font-bold tnum">{balance ? `${QUANTITY.format(balance.on_hand)} → ${QUANTITY.format(balance.on_hand + received)} ${line.unit}` : "—"}</span>
              </div>
            );
          })}
        </Card>
      </div>
    </form>
  );
}
