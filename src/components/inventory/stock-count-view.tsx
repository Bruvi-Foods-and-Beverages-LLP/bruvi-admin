"use client";

import { isWholeStockUnit } from "@/lib/inventory/stock-units";
import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { TableEmptyRow } from "@/components/feedback/empty-state";
import { BruviIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pagination, usePagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { InventoryDetailHeader } from "./inventory-header-and-tabs";
import { InventoryEmptyState, InventoryQueryState } from "./inventory-query-state";
import type { InventoryAlerts } from "@/lib/inventory/dashboard-types";
import { useInventory } from "@/lib/inventory/use-inventory";
import {
  money, useOperations, useStock, useStockCommand, useStockLocations,
  type Balance, type Operation,
} from "@/lib/inventory/stock-forms";
import { useAuthStore } from "@/stores/use-auth-store";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/formatters";

const COUNT_STATUS: Record<string, string> = {
  draft: "Draft",
  pending: "Awaiting approval",
  posted: "Approved",
  rejected: "Rejected",
};

const COUNT_TITLE = "Stock count";

function signedMoney(value: number) {
  const sign = value < 0 ? "−" : value > 0 ? "+" : "";
  return `${sign}₹${money(Math.abs(value))}`;
}

function varianceColor(value: number) {
  return value < 0 ? "text-error" : value > 0 ? "text-success" : "text-text-muted";
}

function quantityStep(unit: string) {
  return isWholeStockUnit(unit) ? 1 : 0.001;
}

export function StockCountView({ initialStoreId, initialCountId }: { initialStoreId?: string; initialCountId?: string | null }) {
  const { location, locations, select, loading, error, permissions, refetchLocations } = useStockLocations(initialStoreId, true);
  const alerts = useInventory<InventoryAlerts>("alerts");

  if (loading || error) {
    return <InventoryQueryState title={COUNT_TITLE} tab="counts" error={error} retry={refetchLocations} />;
  }

  const storePicker = locations.length > 0 && (
    <Select
      leftIcon="store"
      aria-label="Count store"
      containerClassName="w-full sm:w-[224px]"
      value={location?.id ?? ""}
      onChange={(event) => select(event.target.value)}
    >
      {!location && <option value="">Select store</option>}
      {locations.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
    </Select>
  );

  if (!location) {
    return (
      <div className="flex w-full flex-col gap-[24px] pb-[24px]">
        <InventoryDetailHeader breadcrumb="Inventory / Counts" title={COUNT_TITLE} active="counts" lowStockCount={alerts.data?.total} actions={storePicker} />
        <Card className="rounded-[16px] shadow-none">
          <InventoryEmptyState
            title={locations.length ? "Choose a store" : "No stores available"}
            description={locations.length ? "Select a store to start a physical count or open its history." : "Counts are available for stores in your inventory access scope."}
          />
        </Card>
      </div>
    );
  }

  const linkedCount = !initialStoreId || initialStoreId === location.id || initialStoreId === location.outlet_id
    ? initialCountId
    : undefined;
  return (
    <CountWorkspace
      key={location.id}
      location={location}
      initialCountId={linkedCount}
      storePicker={storePicker}
      lowStockCount={alerts.data?.total}
      canWrite={!!permissions?.write}
      canApprove={!!permissions?.approve}
    />
  );
}

type CountLocation = { id: string; name: string };

function CountWorkspace({ location, initialCountId, storePicker, lowStockCount, canWrite, canApprove }: {
  location: CountLocation;
  initialCountId?: string | null;
  storePicker: React.ReactNode;
  lowStockCount?: number;
  canWrite: boolean;
  canApprove: boolean;
}) {
  const stock = useStock(location.id);
  const operations = useOperations("count", location.id, true);
  const items = stock.data ?? [];
  const sessions = operations.data ?? [];
  // undefined follows the latest saved count. null starts a separate session.
  const [selection, setSelection] = React.useState<string | null | undefined>(initialCountId);
  const op = selection === undefined ? sessions[0] : sessions.find((session) => session.id === selection);
  const creating = selection === null;
  const canStart = canWrite && items.length > 0 && !stock.error;
  const showForm = (op && (op.status !== "draft" || !!stock.data)) || (creating && canStart);
  const startCount = () => setSelection(null);

  function renderHeader(actions?: React.ReactNode) {
    return (
      <InventoryDetailHeader
        breadcrumb={op ? `Inventory / Counts / ${op.id.slice(0, 8).toUpperCase()}` : "Inventory / Counts"}
        title={COUNT_TITLE}
        active="counts"
        lowStockCount={lowStockCount}
        headerClassName="sm:flex-col sm:items-start xl:flex-row xl:items-end [&>div:last-child]:max-w-full"
        actions={<>
          {storePicker}
          {sessions.length > 0 && (
            <Button asChild size="compact" variant="workspace"><a href="#count-history">History</a></Button>
          )}
          {canStart && !creating && (
            <Button type="button" size="compact" variant={actions ? "workspace" : "default"} onClick={startCount}>New count</Button>
          )}
          {actions}
        </>}
      />
    );
  }

  return (
    <div className="flex w-full flex-col gap-[24px] pb-[24px]">
      {showForm ? (
        <CountForm
          key={op ? `${op.id}:${op.status}:${op.updated_at}` : "new"}
          items={items}
          location={location}
          op={op}
          onSaved={setSelection}
          canWrite={canWrite}
          canApprove={canApprove}
          renderHeader={renderHeader}
        />
      ) : renderHeader()}
      {stock.error && (
        <Card className="rounded-[16px] shadow-none">
          <InventoryEmptyState icon="alert" title="Unable to load stock for counting" description={stock.error.message}
            actionLabel="Retry stock" onAction={() => { void stock.refetch(); }} />
        </Card>
      )}
      {typeof selection === "string" && operations.data && !op && (
        <Card className="rounded-[16px] shadow-none">
          <InventoryEmptyState title="Count session unavailable" description="Choose a saved count from this store’s history." />
        </Card>
      )}
      {operations.error ? (
        <Card className="rounded-[16px] shadow-none">
          <InventoryEmptyState icon="alert" title="Unable to load count history" description={operations.error.message}
            actionLabel="Retry history" onAction={() => { void operations.refetch(); }} />
        </Card>
      ) : operations.isPending || (creating && stock.isPending) ? (
        <Card role="status" className="rounded-[16px] p-5 text-body-s text-text-secondary shadow-none">
          {creating ? "Loading ingredients to count…" : "Loading count history…"}
        </Card>
      ) : (
        <CountHistory
          sessions={sessions}
          selectedId={op?.id}
          onSelect={setSelection}
          onNewCount={canStart && !creating ? startCount : undefined}
          emptyDescription={canWrite && !stock.isPending && !items.length
            ? "This store has no active ingredients to count."
            : "Saved drafts, submitted counts, and approved counts for this store will appear here."}
        />
      )}
    </div>
  );
}

function countStatusTone(status: string) {
  switch (status) {
    case "posted": return "bg-success-surface text-success";
    case "rejected": return "bg-error-surface text-error";
    case "pending": return "bg-warning-surface text-warning";
    default: return "bg-background-subtle text-text-secondary";
  }
}

function CountHistory({ sessions, selectedId, onSelect, onNewCount, emptyDescription }: {
  sessions: Operation[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onNewCount?: () => void;
  emptyDescription: string;
}) {
  const { pageItems, paginationProps } = usePagination(sessions, 10, "counts");
  const headingId = React.useId();
  return (
    <section id="count-history" aria-labelledby={headingId} className="scroll-mt-4">
      <Card className="overflow-hidden rounded-[16px] shadow-none">
        <h2 id={headingId} className="px-[20px] py-[16px] text-title">Count history</h2>
        <div className="overflow-x-auto">
          <table aria-labelledby={headingId} className="w-full min-w-[520px] text-left text-body-s">
            <thead className="border-y border-border bg-background-subtle text-[11px] font-bold uppercase tracking-[0.04em] text-text-muted">
              <tr className="[&>th]:h-9 [&>th]:px-[12px]">
                <th scope="col" className="pl-[20px]!">Count</th>
                <th scope="col">Started</th>
                <th scope="col">Items</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pageItems.map((session) => {
                const reference = session.id.slice(0, 8).toUpperCase();
                return (
                  <tr key={session.id} className={cn("[&>td]:h-[48px] [&>td]:px-[12px]", session.id === selectedId && "bg-background-subtle")}>
                    <td className="pl-[20px]!">
                      <Button
                        type="button"
                        variant="ghost"
                        size="compact"
                        className="-ml-[8px] px-[8px]"
                        aria-label={`Open count ${reference}`}
                        aria-current={session.id === selectedId ? "true" : undefined}
                        onClick={() => onSelect(session.id)}
                      >
                        {reference}
                      </Button>
                    </td>
                    <td className="whitespace-nowrap text-text-secondary">{formatDateTime(session.created_at)}</td>
                    <td className="tnum">{session.lines.length}</td>
                    <td><Badge className={countStatusTone(session.status)}>{COUNT_STATUS[session.status] ?? session.status}</Badge></td>
                  </tr>
                );
              })}
              {!sessions.length && <TableEmptyRow colSpan={4} title="No counts yet" description={emptyDescription}
                actionLabel={onNewCount ? "Start first count" : undefined} onAction={onNewCount} />}
            </tbody>
          </table>
        </div>
        {sessions.length > paginationProps.pageSize && <Pagination {...paginationProps} />}
      </Card>
    </section>
  );
}

interface CountFormProps {
  items: Balance[];
  location: CountLocation;
  op?: Operation;
  onSaved: (id: string) => void;
  renderHeader: (actions?: React.ReactNode) => React.ReactNode;
  canWrite: boolean;
  canApprove: boolean;
}

function CountForm({ items, location, op, onSaved, canWrite, canApprove, renderHeader }: CountFormProps) {
  const user = useAuthStore((state) => state.user);
  const command = useStockCommand();
  const [comment, setComment] = React.useState(op?.note ?? "");
  const [lines, setLines] = React.useState(() => {
    const saved = (op?.lines ?? []).map((line) => ({
      id: line.ingredient_id, name: line.name, unit: line.unit,
      expected: line.before_quantity, counted: String(line.quantity),
      unitCostPaise: line.unit_cost_paise, version: line.expected_version ?? 0,
    }));
    if (op && op.status !== "draft") return saved;
    const seen = new Set(saved.map((line) => line.id));
    return [...saved, ...items.filter((item) => !seen.has(item.ingredient_id)).map((item) => ({
      id: item.ingredient_id, name: item.name, unit: item.unit,
      expected: item.on_hand, counted: "",
      unitCostPaise: item.unit_cost_paise, version: item.version,
    }))];
  });

  const editing = canWrite && (!op || (op.status === "draft" && op.created_by === user?.id));
  const reviewing = op?.status === "pending" && canApprove && (user?.role === "SUPER_ADMIN" || op.created_by !== user?.id);
  const canReject = reviewing && op.created_by !== user?.id;
  const rows = lines.map((line) => {
    const quantity = Number(line.counted);
    const entered = line.counted !== "";
    const valid = Number.isFinite(quantity) && quantity >= 0 && quantity <= 999999999 &&
      (quantityStep(line.unit) !== 1 || Number.isInteger(quantity)) &&
      quantity === Number(quantity.toFixed(3));
    const comparable = entered && valid && line.version > 0;
    const difference = comparable ? Number((quantity - line.expected).toFixed(3)) : null;
    const valuePaise = difference === null ? null : Math.round(difference * line.unitCostPaise);
    return { ...line, quantity, entered, valid, difference, valuePaise };
  });
  const counted = rows.filter((row) => row.entered && row.valid);
  const variances = counted.filter((row) => row.difference !== null && row.difference !== 0);
  const shortfalls = variances.filter((row) => (row.difference ?? 0) < 0);
  const recount = shortfalls.length ? shortfalls : variances;
  const expectedValue = counted.reduce((sum, row) => sum + (row.version > 0 ? row.expected * row.unitCostPaise : 0), 0);
  const { loss, gain } = variances.reduce(({ loss, gain }, row) => ({
    loss: loss + Math.min(0, row.valuePaise ?? 0),
    gain: gain + Math.max(0, row.valuePaise ?? 0),
  }), { loss: 0, gain: 0 });
  const comparableCount = counted.some((row) => row.difference !== null);
  const net = (loss + gain) / 100;
  const netLabel = comparableCount ? signedMoney(net) : "N/A";
  const hasOpeningCounts = rows.some((row) => row.version === 0);
  const accuracy = expectedValue > 0 ? Math.max(0, (1 - (gain - loss) / expectedValue) * 100).toFixed(1) : null;
  const ready = counted.length > 0 && rows.every((row) => !row.entered || row.valid);
  const busy = command.isPending;
  const status = editing && ready ? "Ready to submit" : op ? COUNT_STATUS[op.status] ?? op.status : "New count";
  const badgeTone = editing && ready ? countStatusTone("posted") : countStatusTone(op?.status ?? "");
  const actorName = op ? op.actor_name : user?.fullName;
  const initials = actorName?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
  const focusRow = recount[0];
  const shortagePercent = focusRow && focusRow.expected > 0 && (focusRow.difference ?? 0) < 0
    ? Number((-100 * (focusRow.difference ?? 0) / focusRow.expected).toFixed(1))
    : null;

  function save(draft: boolean) {
    if (!editing || !ready || busy) return;
    const payload = {
      lines: counted.map((row) => ({ ingredient_id: row.id, quantity: row.quantity, expected_version: row.version })),
      note: comment.trim(),
    };
    command.mutate(op ? {
      ...payload, action: draft ? "save_draft" : "submit", operation_id: op.id,
    } : {
      ...payload, action: "count", draft, location_id: location.id,
    }, { onSuccess: (result) => onSaved(result.id) });
  }

  function recountOrReject() {
    if (canReject && op) {
      command.mutate({ action: "reject", operation_id: op.id });
      return;
    }
    const ids = new Set(recount.map((row) => row.id));
    setLines((previous) => previous.map((line) => ids.has(line.id) ? { ...line, counted: "" } : line));
    if (focusRow) document.getElementById(`count-quantity-${focusRow.id}`)?.focus();
  }

  return (
    <div className="@container flex w-full flex-col gap-[24px]">
      {renderHeader(editing ? <>
        <Button type="button" size="compact" variant="workspace" disabled={!ready || busy} onClick={() => save(true)}>Save draft</Button>
        <Button type="button" size="compact" disabled={!ready || busy} onClick={() => save(false)}>Submit for approval</Button>
      </> : undefined)}
      {command.error && <p role="alert" className="rounded-[12px] bg-error-surface px-4 py-3 text-body-s text-error">{command.error.message}</p>}

      <Card className="flex min-h-[78px] flex-col gap-[16px] overflow-visible rounded-[16px] px-[20px] py-[16px] shadow-none @5xl:flex-row @5xl:items-center @5xl:gap-[32px]">
        <div className="flex min-w-0 flex-1 items-center gap-[12px]">
          <span aria-hidden="true" className="grid size-[40px] shrink-0 place-items-center rounded-full bg-surface-brand text-label text-text">
            {initials || <BruviIcon name="store" size={18} />}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[16px] leading-[24px] font-bold text-text group-hover:underline">
              {location.name} · {COUNT_TITLE}
            </span>
            <span className="block truncate text-[14px] leading-[20px] text-text-secondary">
              {op
                ? `Started ${formatDateTime(op.created_at, "short")}${actorName ? ` by ${actorName}` : ""}`
                : "Enter the quantities counted at this store"}
            </span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-[32px] gap-y-[12px]">
          <div className="flex w-[160px] flex-col gap-[8px]">
            <div className="flex justify-between text-[12px] leading-[16px] font-bold">
              <span className="text-text-secondary">Progress</span>
              <span className="tnum">{counted.length} / {rows.length} counted</span>
            </div>
            <div
              role="progressbar"
              aria-label="Count progress"
              aria-valuenow={counted.length}
              aria-valuemax={rows.length}
              className="h-[8px] overflow-hidden rounded-[4px] bg-track"
            >
              <div className="h-full rounded-[4px] bg-success" style={{ width: `${rows.length ? counted.length / rows.length * 100 : 0}%` }} />
            </div>
          </div>
          <div className="flex min-w-[113px] flex-col">
            <span className="text-[12px] leading-[16px] font-bold text-text-secondary">Items with variance</span>
            <span className="font-display text-[20px] leading-[28px] font-extrabold [font-variation-settings:'wdth'_112,'wght'_800] tnum">
              {comparableCount ? variances.length : "N/A"}
            </span>
          </div>
          <div className="flex min-w-[74px] flex-col">
            <span className="text-[12px] leading-[16px] font-bold text-text-secondary">Net variance</span>
            <span className={cn("font-display text-[20px] leading-[28px] font-extrabold [font-variation-settings:'wdth'_112,'wght'_800] tnum", varianceColor(net))}>
              {netLabel}
            </span>
          </div>
          <Badge className={cn("h-6 px-2 text-caption-bold", badgeTone)}>{status}</Badge>
        </div>
      </Card>

      <div className="grid gap-[24px] @5xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="flex min-w-0 flex-col rounded-[16px] shadow-none @5xl:min-h-[547px]">
          <div className="max-h-[489px] overflow-auto [scrollbar-width:thin]">
            <table className="w-full min-w-[620px] table-fixed border-separate border-spacing-0 text-[14px] leading-[20px]">
              <colgroup>
                <col />
                <col className="w-[76px]" />
                <col className="w-[104px]" />
                <col className="w-[108px]" />
                <col className="w-[92px]" />
                <col className="w-[100px]" />
              </colgroup>
              <thead className="sticky top-0 z-10 bg-background-subtle text-left text-[12px] leading-[16px] font-bold uppercase text-text-secondary">
                <tr className="[&>th]:h-[36px] [&>th]:border-b [&>th]:border-border [&>th]:pr-[12px]">
                  <th scope="col" className="pl-[20px]">Item</th>
                  <th scope="col" className="pl-[12px]">Unit</th>
                  <th scope="col" className="text-right">Expected</th>
                  <th scope="col" className="text-right">Counted</th>
                  <th scope="col" className="text-right">Variance</th>
                  <th scope="col" className="text-right pr-[20px]!">Value</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const negative = (row.difference ?? 0) < 0;
                  const invalid = row.entered && !row.valid;
                  return (
                    <tr key={row.id} className={cn(
                      "[&>td]:h-[56px] [&>td]:border-b [&>td]:border-border [&>td]:pr-[12px]",
                      negative && "bg-error-surface",
                    )}>
                      <td className="pl-[20px]">
                        <div className="flex items-center gap-[8px]">
                          <span className="size-[20px] shrink-0">
                            {row.entered && row.valid && (
                              <Image src="/images/inventory/count-checked.svg" alt="" width={20} height={20} unoptimized />
                            )}
                          </span>
                          <span className="font-bold text-text">{row.name}</span>
                        </div>
                      </td>
                      <td className="pl-[12px] text-text-secondary">{row.unit}</td>
                      <td className="text-right text-text-secondary tnum">{row.version > 0 ? row.expected : "N/A"}</td>
                      <td className="text-right tnum">
                        {editing ? <Input
                          id={`count-quantity-${row.id}`}
                          aria-label={`Counted quantity for ${row.name}`}
                          aria-invalid={invalid}
                          type="number"
                          min={0}
                          step={quantityStep(row.unit)}
                          disabled={busy}
                          value={row.counted}
                          placeholder="0"
                          onChange={(event) => {
                            const value = event.target.value;
                            setLines((previous) => previous.map((line) => line.id === row.id ? { ...line, counted: value } : line));
                          }}
                          className={cn(
                            "ml-auto h-[36px] w-[80px] rounded-[12px] border px-[12px] text-right text-price-xs tnum placeholder:text-text-muted [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                            (negative || invalid) && "border-error hover:border-error",
                          )}
                        /> : <span className="mr-[12px] text-label">{row.counted || "—"}</span>}
                      </td>
                      <td className={cn("text-right font-bold tnum", varianceColor(row.difference ?? 0))}>
                        {row.version === 0 ? "N/A" : row.difference === null ? "—" : row.difference === 0 ? "0"
                          : `${negative ? "−" : "+"}${Math.abs(row.difference)}${row.unit.toLowerCase() === "g" ? " g" : ""}`}
                      </td>
                      <td className={cn("text-right pr-[20px]! text-price-xs tnum", varianceColor(row.valuePaise ?? 0))}>
                        {row.version === 0 ? "N/A" : row.valuePaise === null ? "—" : signedMoney(row.valuePaise / 100)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-auto flex min-h-[56px] flex-wrap items-center justify-between gap-2 border-t border-border bg-background-subtle px-[20px] py-[8px]">
            <span className="text-label">Net variance · {counted.length} {counted.length === 1 ? "item" : "items"}</span>
            <div className="flex items-center gap-[12px]">
              {comparableCount && <span className="text-caption text-text-secondary tnum">Loss {signedMoney(loss / 100)} · gain {signedMoney(gain / 100)}</span>}
              <span className={cn("w-[80px] text-right text-price-s tnum", varianceColor(net))}>{netLabel}</span>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col gap-[16px] rounded-[16px] p-[20px] shadow-none">
          <div className="flex flex-col gap-[4px]">
            <h2 className="text-[18px] leading-[26px] font-extrabold text-text">
              {reviewing ? "Review count" : editing ? "Submit for approval" : status}
            </h2>
            <p className="text-[14px] leading-[20px] text-text-secondary">
              {editing ? "Enter the quantities you physically counted. Enter 0 for an item you verified is out, and leave items you did not count blank."
                : op?.status === "posted" ? "This count was posted to Store stock and is saved as a read-only record."
                  : op?.status === "pending" ? "This count is in the approval queue. Approval posts the counted quantities to Store stock."
                    : "This saved count is read-only."}
            </p>
          </div>

          {hasOpeningCounts && (
            <p className="rounded-[12px] bg-background-subtle px-[12px] py-[10px] text-body-s text-text-secondary">
              {op?.status === "posted"
                ? "This count established the opening stock for items marked N/A."
                : "N/A marks items with no prior recorded balance. Approval establishes their opening stock."}
            </p>
          )}

          {(editing || reviewing) && focusRow && (
            <div className="flex gap-[8px] rounded-[16px] bg-warning-surface p-[12px] text-[14px] leading-[20px] text-text">
              <Image src="/images/inventory/count-warning.svg" alt="" width={20} height={20} unoptimized className="size-[20px] shrink-0" />
              <p>
                {shortagePercent === null
                  ? `${focusRow.name} differs from recorded stock.`
                  : `${focusRow.name} is ${shortagePercent}% under expected stock.`} An authorized reviewer must approve the count.
              </p>
            </div>
          )}

          {op?.status === "pending" && (
            <Button asChild variant="ghost" size="compact" className="self-start">
              <Link href="/notifications?tab=approvals">Open approvals</Link>
            </Button>
          )}
          <div className="flex justify-between gap-[12px] text-[14px] leading-[20px]">
            <span className="text-text-secondary">Accuracy this count</span>
            <span className="font-bold tnum">{accuracy === null ? "N/A" : `${accuracy}%`}</span>
          </div>

          {editing ? <div className="flex flex-col gap-[8px]">
            <label htmlFor="approver-comment" className="text-label">Comment for approver</label>
            <textarea
              id="approver-comment"
              maxLength={1000}
              disabled={busy}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              className="h-[80px] min-h-[80px] resize-y rounded-[12px] border border-text-muted px-[16px] py-[12px] text-[14px] leading-[20px] text-text outline-none focus-visible:ring-2 focus-visible:ring-focus"
            />
          </div> : comment && <div className="flex flex-col gap-[8px]">
            <span className="text-label">Comment for approver</span>
            <p className="whitespace-pre-wrap rounded-[12px] bg-background-subtle p-[12px] text-body-s text-text">{comment}</p>
          </div>}

          {(editing || reviewing) && <div className="mt-auto flex flex-wrap gap-[8px]">
            {(canReject || (editing && recount.length > 0)) && (
              <Button
                type="button"
                variant="workspace"
                disabled={busy || (!canReject && !recount.length)}
                onClick={recountOrReject}
              >
                {canReject ? "Reject" : recount.length ? `Recount ${recount.length}` : "Recount"}
              </Button>
            )}
            <Button
              type="button"
              className="flex-1 shadow-none"
              disabled={busy || (!reviewing && (!editing || !ready))}
              onClick={() => reviewing && op ? command.mutate({ action: "approve", operation_id: op.id }) : save(false)}
            >
              {reviewing ? "Approve count" : "Submit for approval"}
            </Button>
          </div>}
        </Card>
      </div>
    </div>
  );
}
