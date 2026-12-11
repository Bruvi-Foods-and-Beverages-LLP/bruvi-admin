"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { InventoryEmptyState } from "@/components/inventory/inventory-query-state";
import { Button } from "@/components/ui/button";
import {
  isPurchaseReceivable,
  useWarehouseCommand,
  useWarehouseReceivingBins,
  type WarehouseSite,
  useWarehouseRecord,
  warehouseHref,
} from "@/lib/warehouse/use-warehouse";
import type { PurchaseDetail } from "@/lib/warehouse/workflow-types";
import { useAuthStore } from "@/stores/use-auth-store";
import {
  count,
  WarehousePanel,
  WarehouseWorkspace,
  WorkflowNotice,
} from "./warehouse-workspace";

const control =
  "h-9 min-w-0 w-full rounded-[12px] border border-border-input bg-white px-3 text-sm";
const label = "grid gap-1 text-xs font-semibold text-text-muted";
const purchaseOrders = "/warehouse/purchase-orders";

interface BatchInput {
  key: string;
  orderLine: string;
  lot: string;
  manufactured: string;
  expiry: string;
  received: string;
  rejected: string;
  reason: string;
  bin: string;
  qcPassed: boolean;
  temperature: string;
}

function newBatch(): BatchInput {
  return {
    key: crypto.randomUUID(),
    orderLine: "",
    lot: "",
    manufactured: "",
    expiry: "",
    received: "",
    rejected: "0",
    reason: "",
    bin: "",
    qcPassed: false,
    temperature: "",
  };
}

export function CreateReceiptView({
  locationId,
  purchaseOrderId,
}: {
  locationId?: string;
  purchaseOrderId?: string;
}) {
  const context = useWarehouseRecord<PurchaseDetail>(
    "purchase-orders",
    locationId,
    purchaseOrderId,
  );
  const order = context.query.data;
  const siteId = context.site?.id;
  const role = useAuthStore((state) => state.user?.role);
  const canReceive =
    role === "SUPER_ADMIN" || role === "ADMIN" || role === "WAREHOUSE";
  const orderPath = order ? `${purchaseOrders}/${order.id}` : purchaseOrders;
  return (
    <WarehouseWorkspace
      context={context}
      tab="receiving"
      title="New goods receipt"
      path={orderPath}
    >
      {!purchaseOrderId || !canReceive ? (
        <InventoryEmptyState
          title={
            !canReceive
              ? "Receiving access required"
              : "Choose a purchase order"
          }
          description="Open a sent purchase order at this depot to start a goods receipt."
          actionLabel="Purchase orders"
          actionHref={warehouseHref(purchaseOrders, siteId)}
        />
      ) : !order || !context.site ? (
        <WarehousePanel title="Purchase order">
          <WorkflowNotice
            context={context}
            label="Purchase order"
            back={purchaseOrders}
          />
        </WarehousePanel>
      ) : !isPurchaseReceivable(order.status) ? (
        <InventoryEmptyState
          title="Purchase order is closed to receiving"
          description="Only sent, in-transit, and partially received orders can accept a new receipt."
          actionLabel="Back to purchase order"
          actionHref={warehouseHref(orderPath, siteId)}
        />
      ) : (
        <ReceiptForm key={order.id} order={order} site={context.site} />
      )}
    </WarehouseWorkspace>
  );
}

function ReceiptForm({
  order,
  site,
}: {
  order: PurchaseDetail;
  site: WarehouseSite;
}) {
  const [batches, setBatches] = useState<BatchInput[]>([]);
  const [validationError, setValidationError] = useState("");
  const router = useRouter();
  const bins = useWarehouseReceivingBins(site);
  const save = useWarehouseCommand<{ id: string }>(
    `purchase-orders/${order.id}/receipts`,
    site.id,
  );
  const lines = order.lines.filter(
    (line) =>
      line.ordered_purchase_qty * line.base_units_per_purchase_unit >
      line.received_base_qty,
  );

  function update(key: string, patch: Partial<BatchInput>) {
    setValidationError("");
    setBatches((current) =>
      current.map((batch) =>
        batch.key === key ? { ...batch, ...patch } : batch,
      ),
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending || !batches.length) return;
    const receiptLines = batches.map((batch) => ({
      purchase_order_line_id: batch.orderLine,
      lot_code: batch.lot.trim(),
      manufactured_on: batch.manufactured || null,
      expires_on: batch.expiry || null,
      received_qty: Number(batch.received),
      rejected_qty: Number(batch.rejected),
      rejection_reason: batch.reason.trim() || null,
      putaway_bin_id: batch.bin || null,
      qc_passed: batch.qcPassed,
      temperature_c:
        batch.temperature === "" ? null : Number(batch.temperature),
    }));
    for (const line of receiptLines) {
      if (
        !line.lot_code ||
        line.rejected_qty > line.received_qty ||
        (!line.qc_passed && line.rejected_qty !== line.received_qty) ||
        (line.rejected_qty > 0 && !line.rejection_reason) ||
        (line.received_qty > line.rejected_qty && !line.putaway_bin_id)
      ) {
        setValidationError(
          "Check the batch code, rejected quantity, quality result, and put-away bin.",
        );
        return;
      }
    }
    for (const line of lines) {
      const received = receiptLines
        .filter((entry) => entry.purchase_order_line_id === line.id)
        .reduce(
          (total, entry) => total + Math.round(entry.received_qty * 1000),
          0,
        );
      const remaining = Math.round(
        (line.ordered_purchase_qty -
          line.received_base_qty / line.base_units_per_purchase_unit) *
          1000,
      );
      if (received > remaining) {
        setValidationError(
          `${line.item_name} exceeds the outstanding order quantity.`,
        );
        return;
      }
    }
    save.mutate(
      { lines: receiptLines },
      {
        onSuccess: ({ id }) =>
          router.push(warehouseHref(`/warehouse/receiving/${id}`, site.id)),
      },
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <WarehousePanel
        title="Receipt details"
        subtitle={`${order.po_number} · ${order.supplier_name}`}
      >
        <div className="space-y-4 px-5 pb-5">
          {bins.error && (
            <div
              role="alert"
              className="flex items-center gap-3 text-sm text-red-700"
            >
              Put-away bins could not be loaded.
              <Button
                type="button"
                size="compact"
                variant="workspace"
                onClick={() => void bins.refetch()}
              >
                Retry
              </Button>
            </div>
          )}
          {bins.isSuccess && !bins.data.items.length && (
            <p className="text-sm text-text-muted">
              This depot needs an active bin before accepted stock can be
              received.
            </p>
          )}
          {!batches.length && (
            <p className="text-sm text-text-muted">
              {lines.length
                ? "Add each delivered batch and record its inspection result."
                : "There are no outstanding purchase order lines."}
            </p>
          )}
          {batches.map((batch, index) => {
            const accepted = Number(batch.received) > Number(batch.rejected);
            return (
              <fieldset
                key={batch.key}
                disabled={save.isPending}
                className="space-y-3 rounded-[16px] border border-border p-4"
              >
                <legend className="px-1 text-sm font-bold">
                  Batch {index + 1}
                </legend>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <label className={label}>
                    Purchase order item
                    <select
                      required
                      className={control}
                      value={batch.orderLine}
                      onChange={(e) =>
                        update(batch.key, { orderLine: e.target.value })
                      }
                    >
                      <option value="">Select an item</option>
                      {lines.map((line) => (
                        <option key={line.id} value={line.id}>
                          {line.item_name} ·{" "}
                          {count.format(
                            line.ordered_purchase_qty -
                              line.received_base_qty /
                                line.base_units_per_purchase_unit,
                          )}{" "}
                          {line.purchase_unit} open
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={label}>
                    Supplier batch code
                    <input
                      required
                      maxLength={80}
                      className={control}
                      value={batch.lot}
                      onChange={(e) =>
                        update(batch.key, { lot: e.target.value })
                      }
                    />
                  </label>
                  <label className={label}>
                    Received quantity
                    <input
                      required
                      type="number"
                      min="0.001"
                      max="1000000"
                      step="0.001"
                      className={control}
                      value={batch.received}
                      onChange={(e) =>
                        update(batch.key, { received: e.target.value })
                      }
                    />
                  </label>
                  <label className={label}>
                    Manufactured on
                    <input
                      type="date"
                      max={batch.expiry || undefined}
                      className={control}
                      value={batch.manufactured}
                      onChange={(e) =>
                        update(batch.key, { manufactured: e.target.value })
                      }
                    />
                  </label>
                  <label className={label}>
                    Expires on
                    <input
                      type="date"
                      min={batch.manufactured || undefined}
                      className={control}
                      value={batch.expiry}
                      onChange={(e) =>
                        update(batch.key, { expiry: e.target.value })
                      }
                    />
                  </label>
                  <label className={label}>
                    Temperature (°C)
                    <input
                      type="number"
                      min="-273.15"
                      max="999.99"
                      step="0.01"
                      className={control}
                      value={batch.temperature}
                      onChange={(e) =>
                        update(batch.key, { temperature: e.target.value })
                      }
                    />
                  </label>
                  <label className={label}>
                    Rejected quantity
                    <input
                      required
                      type="number"
                      min="0"
                      max={batch.received || undefined}
                      step="0.001"
                      className={control}
                      value={batch.rejected}
                      onChange={(e) =>
                        update(batch.key, { rejected: e.target.value })
                      }
                    />
                  </label>
                  <label className={label}>
                    Rejection reason
                    <input
                      required={Number(batch.rejected) > 0}
                      maxLength={500}
                      className={control}
                      value={batch.reason}
                      onChange={(e) =>
                        update(batch.key, { reason: e.target.value })
                      }
                    />
                  </label>
                  <label className={label}>
                    Put-away bin
                    <select
                      required={accepted}
                      disabled={bins.isPending || !bins.data?.items.length}
                      className={control}
                      value={batch.bin}
                      onChange={(e) =>
                        update(batch.key, { bin: e.target.value })
                      }
                    >
                      <option value="">
                        {bins.isPending ? "Loading bins…" : "Select a bin"}
                      </option>
                      {bins.data?.items.map((bin) => (
                        <option key={bin.id} value={bin.id}>
                          {bin.zone_name} · {bin.code}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={batch.qcPassed}
                      onChange={(e) =>
                        update(batch.key, { qcPassed: e.target.checked })
                      }
                    />
                    Accepted stock passed inspection
                  </label>
                  <Button
                    type="button"
                    size="compact"
                    variant="workspace"
                    onClick={() =>
                      setBatches((current) =>
                        current.filter((entry) => entry.key !== batch.key),
                      )
                    }
                  >
                    Remove batch
                  </Button>
                </div>
              </fieldset>
            );
          })}
          <Button
            type="button"
            size="compact"
            variant="workspace"
            disabled={!lines.length || batches.length >= 50 || save.isPending}
            onClick={() => {
              const batch = newBatch();
              setBatches((current) => [
                ...current,
                { ...batch, orderLine: lines.length === 1 ? lines[0].id : "" },
              ]);
            }}
          >
            Add batch
          </Button>
        </div>
      </WarehousePanel>
      {(validationError || save.error) && (
        <p role="alert" className="text-sm text-red-700">
          {validationError || save.error?.message}
        </p>
      )}
      <div className="flex justify-end">
        <Button
          type="submit"
          size="compact"
          disabled={!batches.length || save.isPending}
        >
          {save.isPending ? "Saving…" : "Save receipt draft"}
        </Button>
      </div>
    </form>
  );
}
