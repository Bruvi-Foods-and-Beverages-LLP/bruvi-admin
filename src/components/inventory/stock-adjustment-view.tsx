"use client";

import { isWholeStockUnit } from "@/lib/inventory/stock-units";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import {
  InventoryModuleHeader,
  InventoryTabBar,
} from "@/components/inventory/inventory-header-and-tabs";
import { InventoryEmptyState, InventoryQueryState } from "@/components/inventory/inventory-query-state";
import { useOperations, useStock, useStockCommand, useStockLocations, type Balance, type Operation } from "@/lib/inventory/stock-forms";
import type { AdjustmentReason } from "@/types/inventory";
import { useAuthStore } from "@/stores/use-auth-store";
import { cn } from "@/lib/utils/cn";

const REASONS: AdjustmentReason[] = [
  "Damaged / leaking",
  "Count correction",
  "Expired",
  "Theft / loss",
];

export function StockAdjustmentView({initialStoreId, initialItemId}: {initialStoreId?: string; initialItemId?: string}) {
  const {location, permissions, loading, error} = useStockLocations(initialStoreId);
  const stock = useStock(location?.id);
  const history = useOperations("adjust", location?.id, !!location);
  const [choice, selectItem] = React.useState(initialItemId);
  const items = stock.data ?? [];
  const selectedItem = choice ? items.find(i => i.ingredient_id === choice) : items[0];
  if (!location || !selectedItem) {
    if (loading || (location && stock.isPending) || error || stock.error) {
      return (
        <InventoryQueryState
          title="Adjust stock"
          tab="store-stock"
          error={error || stock.error}
        />
      );
    }
    return (
      <div className="w-full flex flex-col gap-6 pb-12">
        <InventoryModuleHeader breadcrumb="Inventory / Store stock" title="Adjust stock" />
        <InventoryTabBar active="store-stock" />
        <Card className="rounded-[16px] shadow-none p-5">
          <InventoryEmptyState
            icon="parcel"
            title="No stock item selected"
            description="Select an active ingredient from Store stock to record a manual adjustment."
            actionLabel="View store stock"
            actionHref="/inventory/store-stock"
          />
        </Card>
      </div>
    );
  }
  return <AdjustmentForm key={location.id + selectedItem.ingredient_id + ":" + selectedItem.version} branch={location} items={items} selectedItem={selectedItem} selectItem={selectItem} canWrite={!!permissions?.write} canApprove={!!permissions?.approve} history={history.data ?? []} historyStatus={history.error?.message ?? (history.isPending ? "Loading history…" : "")}/>;
}

function AdjustmentForm({branch, items, selectedItem, selectItem, canWrite, canApprove, history, historyStatus}: {
  branch:{id:string; name:string; code:string}; items:Balance[]; selectedItem:Balance; selectItem:(id:string)=>void;
  canWrite:boolean; canApprove:boolean; history:Operation[]; historyStatus:string;
}) {
  const router = useRouter();
  const command = useStockCommand();
  const actorId = useAuthStore(s => s.user?.id);
  const [showAll,setShowAll] = React.useState(false);
  const [newCount, setNewCount] = React.useState(String(selectedItem.on_hand));
  const [reason, setReason] = React.useState<AdjustmentReason>("Damaged / leaking");
  const [note, setNote] = React.useState("");
  const [savedBanner,setSavedBanner] = React.useState("");
  const parsedNewCount = newCount.trim() ? Number(newCount) : selectedItem.on_hand;
  const delta = Number((parsedNewCount - selectedItem.on_hand).toFixed(3));
  const valueDeltaInr = Math.round(delta * selectedItem.unit_cost_paise) / 100;
  const requiresNote = reason === "Damaged / leaking" || reason === "Theft / loss";
  const needsApproval = Math.abs(valueDeltaInr) >= 500;
  const isDirty = Number.isFinite(delta) && delta !== 0 && parsedNewCount >= 0 && (!isWholeStockUnit(selectedItem.unit) || Number.isInteger(parsedNewCount));
  const stockLink = `/inventory/store-stock?store=${branch.id}`;
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite || command.isPending || !isDirty || (requiresNote && !note.trim())) return;
    command.mutate({action:"adjust",location_id:branch.id, reason,note:note.trim(),lines:[{ingredient_id:selectedItem.ingredient_id,quantity:delta,expected_version:selectedItem.version}]},{
      onSuccess: result => setSavedBanner(result.status === "pending" ? "Adjustment submitted for approval." : "Adjustment posted."),
    });
  };
  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <InventoryModuleHeader
        breadcrumb={`Inventory / Store stock / ${branch.name}`}
        title="Adjust stock"
        actions={
          <>
            <Button asChild variant="workspace" size="compact">
              <Link href="#adjustment-history" onClick={() => setShowAll(true)}>View history</Link>
            </Button>
            <Button
              size="compact"
              onClick={() => {
                setNewCount(String(selectedItem.on_hand));
                setNote("");
                setSavedBanner("");
              }}
            >
              New adjustment
            </Button>
          </>
        }
      />

      <InventoryTabBar active="store-stock" />

      {command.error && <p role="alert" className="text-error">{command.error.message}</p>}
      {savedBanner && (
        <div className="rounded-[12px] border border-success/30 bg-success-surface px-4 py-3 text-[13px] font-bold text-success flex items-center justify-between">
          <span>{savedBanner}</span>
          <Link
            href={stockLink}
            className="underline underline-offset-2"
          >
            Back to Store stock
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 items-start">
        {/* Left: Adjustment Form */}
        <Card className="rounded-[16px] shadow-none p-6">
          <form onSubmit={handleSave} className="flex flex-col gap-5">
            <div>
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                {branch.name} · {branch.code}
              </h2>
              <p className="text-[13px] text-text-muted mt-0.5">
                Adjustments update on-hand stock immediately and are logged
                against your name.
              </p>
            </div>

            {/* Item Selector */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="adjust-item-select" className="text-[13px] font-bold text-text">
                Item
              </label>
              <Select
                id="adjust-item-select"
                selectSize="default"
                value={selectedItem.ingredient_id}
                onChange={(e) => selectItem(e.target.value)}
              >
                {items.map((item) => (
                  <option key={item.ingredient_id} value={item.ingredient_id}>
                    {item.name} ({item.sku})
                  </option>
                ))}
              </Select>
            </div>

            {/* 3-Up Numeric Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text">
                  Current on hand
                </span>
                <div className="h-12 px-3.5 rounded-[12px] bg-background-subtle border border-border flex items-center justify-between">
                  <span className="font-display text-[16px] font-extrabold text-text tnum">
                    {selectedItem.on_hand}
                  </span>
                  <span className="text-[12px] font-medium text-text-muted lowercase">
                    {selectedItem.unit}
                  </span>
                </div>
                <span className="text-[11px] text-text-muted">
                  {selectedItem.updated_at ? `Updated ${new Date(selectedItem.updated_at).toLocaleString()}` : "No movements yet"}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="new-count-input"
                  className="text-[12px] font-bold text-text"
                >
                  New count
                </label>
                <div className="h-12 px-3.5 rounded-[12px] bg-white border-2 border-primary flex items-center justify-between focus-within:ring-2 focus-within:ring-focus-halo">
                  <input
                    id="new-count-input"
                    type="number"
                    min={0}
                    step={isWholeStockUnit(selectedItem.unit) ? 1 : 0.001}
                    value={newCount}
                    onChange={(e) => setNewCount(e.target.value)}
                    className="w-full bg-transparent font-display text-[16px] font-extrabold text-text tnum focus:outline-none"
                  />
                  <span className="text-[12px] font-medium text-text-muted shrink-0 ml-2 lowercase">
                    {selectedItem.unit}
                  </span>
                </div>
                <span className="text-[11px] text-text-muted">
                  {isWholeStockUnit(selectedItem.unit)
                    ? `Whole ${selectedItem.unit.toLowerCase()} only`
                    : `Decimals allowed (${selectedItem.unit.toLowerCase()})`}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[12px] font-bold text-text">Change</span>
                <div
                  className={cn(
                    "h-12 px-3.5 rounded-[12px] flex items-center justify-center text-[14px] font-extrabold tnum",
                    delta < 0
                      ? "bg-error-surface text-error"
                      : delta > 0
                        ? "bg-success-surface text-success"
                        : "bg-background-subtle text-text-muted",
                  )}
                >
                  {delta === 0
                    ? "No change"
                    : `${delta > 0 ? "+" : "−"}${Math.abs(delta)} ${selectedItem.unit.toLowerCase()} · ${valueDeltaInr < 0 ? "−" : "+"}₹${Math.abs(valueDeltaInr).toLocaleString("en-IN")}`}
                </div>
                <span className="text-[11px] text-text-muted tnum">
                  At cost ₹{selectedItem.unit_cost_paise / 100} / {selectedItem.unit.toLowerCase()}
                </span>
              </div>
            </div>

            {/* Reason Radio Pills */}
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-bold text-text">Reason</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {REASONS.map((r) => {
                  const active = reason === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setReason(r)}
                      className={cn(
                        "h-10 px-3 rounded-[12px] border text-[12px] font-bold flex items-center gap-2 transition-all cursor-pointer",
                        active
                          ? "border-primary border-2 bg-white text-text"
                          : "border-border bg-white text-text-secondary hover:bg-background-subtle",
                      )}
                    >
                      <span
                        className={cn(
                          "h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                          active
                            ? "border-primary bg-primary"
                            : "border-border-input",
                        )}
                      >
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        )}
                      </span>
                      <span className="truncate">{r}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Note & Photo */}
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="adjustment-note"
                  className="text-[13px] font-bold text-text"
                >
                  Note
                </label>
                <textarea
                  id="adjustment-note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  required={requiresNote}
                  placeholder="Describe what happened..."
                  className="w-full rounded-[12px] border border-border-input bg-white p-3 text-[13px] text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-focus"
                />
                <span className="text-[11px] text-text-muted">
                  Required for Damaged and Theft / loss
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold text-text">Photo</span>
                <div className="flex items-center gap-2">
                  <button type="button" disabled title="Photo attachments are unavailable"
                    className="h-[74px] w-16 rounded-[12px] border border-dashed border-border-input bg-white hover:bg-background-subtle flex flex-col items-center justify-center gap-0.5 text-[12px] font-bold text-text-muted disabled:opacity-60"
                  >
                    <span className="text-[16px] leading-none">+</span>
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[12px] font-medium text-text-muted">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    isDirty ? "bg-warning" : "bg-success",
                  )}
                />
                {isDirty ? "Unsaved changes" : "No pending delta"}
              </span>

              <div className="flex items-center gap-2.5 self-end sm:self-auto">
                <Button
                  type="button"
                  variant="workspace"
                  size="compact"
                  onClick={() => router.push(stockLink)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="compact"
                  disabled={!canWrite || command.isPending || !isDirty || (requiresNote && !note.trim())}
                >
                  Save adjustment · {valueDeltaInr < 0 ? "−" : "+"}₹
                  {Math.abs(valueDeltaInr).toLocaleString("en-IN")}
                </Button>
              </div>
            </div>
          </form>
        </Card>

        {/* Right: Impact & Recent Adjustments */}
        <div className="flex flex-col gap-4">
          <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-4">
            <h2 className="font-sans text-[16px] font-extrabold text-text">
              Impact
            </h2>
            <div>
              <span
                className={cn(
                  "text-price-l font-display font-extrabold tnum",
                  valueDeltaInr < 0 ? "text-error" : "text-success",
                )}
              >
                {valueDeltaInr < 0 ? "−" : "+"}₹
                {Math.abs(valueDeltaInr).toLocaleString("en-IN")}
              </span>
              <span className="ml-2 text-[13px] font-medium text-text-muted">
                stock value
              </span>
            </div>

            <div className="flex flex-col gap-2 text-[14px]">
              <div className="flex items-center justify-between">
                <span className="text-text-muted">On hand</span>
                <span className="font-bold text-text tnum">
                  {selectedItem.on_hand} → {parsedNewCount} {selectedItem.unit.toLowerCase()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Days of cover</span>
                <span className="font-bold text-text tnum">
                  {selectedItem.use_per_day && selectedItem.use_per_day > 0
                    ? `${(parsedNewCount / selectedItem.use_per_day).toFixed(1)} d`
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Logged as</span>
                <span className="font-bold text-text">
                  Adjustment · {reason.split(" /")[0]}
                </span>
              </div>
            </div>

            <div
              className={cn(
                "rounded-[12px] px-3.5 py-2.5 text-[12px] font-bold flex items-center gap-2",
                needsApproval
                  ? "bg-warning-surface text-warning"
                  : "bg-success-surface text-success",
              )}
            >
              <BruviIcon name={needsApproval ? "alert" : "check"} size={15} />
              <span>
                {needsApproval
                  ? "Manager approval needed · ≥ ₹500"
                  : "No approval needed · under ₹500"}
              </span>
            </div>

          </Card>

          <Card id="adjustment-history" className="rounded-[16px] shadow-none p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Recent adjustments
              </h2>
              <button type="button" onClick={() => setShowAll(!showAll)} className="text-[14px] font-bold text-primary hover:text-primary-pressed cursor-pointer">{showAll ? "Recent" : "All →"}</button>
            </div>
            <div className="flex flex-col divide-y divide-border">
              {!history.length && (
                <InventoryEmptyState
                  compact
                  icon="parcel"
                  title="No adjustments yet"
                  description={historyStatus || "Manual adjustments at this store will appear here."}
                />
              )}
              {(showAll ? history : history.slice(0, 4)).map((adj) => {
                const amount = adj.lines.reduce((sum,l) => sum + l.quantity * l.unit_cost_paise / 100, 0);
                return (
                <div
                  key={adj.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-text truncate">
                      {adj.lines.map(l => `${l.name} ${l.quantity > 0 ? "+" : ""}${l.quantity} ${l.unit}`).join(", ")}
                    </p>
                    <p className="text-[11px] text-text-muted truncate">
                      {new Date(adj.created_at).toLocaleString()} · {adj.reason} · {adj.status}
                    </p>
                    {adj.status === "pending" && canApprove && adj.created_by !== actorId && <div className="flex gap-3">{(["approve","reject"] as const).map(action => <button key={action} type="button" disabled={command.isPending} className="text-[12px] font-bold text-primary capitalize" onClick={() => command.mutate({action,operation_id:adj.id})}>{action}</button>)}</div>}
                  </div>
                  <span
                    className={cn(
                      "text-[13px] font-extrabold tnum shrink-0",
                      amount < 0 ? "text-error" : "text-success",
                    )}
                  >
                    {amount < 0 ? "−" : "+"}₹
                    {Math.abs(amount)}
                  </span>
                </div>
              );})}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
