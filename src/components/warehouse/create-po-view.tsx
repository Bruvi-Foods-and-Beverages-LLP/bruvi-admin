"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api/client";
import { useAuthStore } from "@/stores/use-auth-store";
import {
  useWarehouseRecord,
  useWarehouseResource,
  warehouseHref,
} from "@/lib/warehouse/use-warehouse";
import type {
  SupplierDetail,
  SupplierRecord,
  WarehousePage,
} from "@/lib/warehouse/workflow-types";
import {
  WarehousePanel,
  WarehouseWorkspace,
  WorkflowFields,
  WorkflowNotice,
  WorkflowTable,
  workflowMoney,
  workspaceState,
} from "./warehouse-workspace";

type FormLine = { supplier_item_id: string; quantity: string };
const inputClass =
  "h-9 w-full rounded-[12px] border border-border-input bg-white px-3 text-[13px]";

export function CreatePoView({
  locationId,
  initialSupplier,
}: { locationId?: string; initialSupplier?: string } = {}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const admin = useAuthStore(
    (state) =>
      state.user?.role === "SUPER_ADMIN" || state.user?.role === "ADMIN",
  );
  const context = useWarehouseResource<WarehousePage<SupplierRecord>>(
    "suppliers",
    locationId,
    { limit: 100 },
  );
  const site = context.site;
  const suppliers = (context.query.data?.items ?? []).filter(
    (item) => item.is_active,
  );
  const [supplierId, setSupplierId] = useState(initialSupplier ?? "");
  const selectedSupplier = suppliers.find(
    (supplier) => supplier.id === supplierId,
  );
  const supplier = useWarehouseRecord<SupplierDetail>(
    "suppliers",
    site?.id,
    site ? selectedSupplier?.id : undefined,
  );
  const [lines, setLines] = useState<FormLine[]>([]);
  const [selection, setSelection] = useState("");
  const [expectedOn, setExpectedOn] = useState("");
  const [notes, setNotes] = useState("");
  const summaryRef = useRef<HTMLDivElement>(null);
  const lastRequest = useRef<{ fingerprint: string; id: string } | null>(null);
  const approvalRequest = useRef<{ orderId: string; id: string } | null>(null);
  const [savedDraft, setSavedDraft] = useState<string>();
  const items = supplier.query.data?.items ?? [];
  const picked = lines.map((line) => ({
    line,
    item: items.find((item) => item.id === line.supplier_item_id),
  }));
  const currencies = new Set(
    picked.flatMap(({ item }) => (item ? [item.currency_code] : [])),
  );
  const subtotal = picked.reduce(
    (sum, { line, item }) =>
      sum + (item?.catalog_price_minor ?? 0) * (Number(line.quantity) || 0),
    0,
  );
  const back = warehouseHref("/warehouse/purchase-orders", site?.id);
  const ready =
    admin &&
    Boolean(
      site && selectedSupplier && lines.length && currencies.size === 1,
    ) &&
    picked.every(({ line, item }) => {
      const quantity = Number(line.quantity);
      return (
        item?.catalog_price_minor != null &&
        /^\d+(\.\d{1,3})?$/.test(line.quantity) &&
        quantity >= Math.max(0.001, item.minimum_purchase_qty ?? 0) &&
        quantity <= 1_000_000
      );
    });
  const save = useMutation({
    mutationFn: async (submitForApproval: boolean) => {
      if (!ready || !site || !selectedSupplier)
        throw new Error("Complete the purchase order lines before saving.");
      const payload = {
        location_id: site.id,
        supplier_id: selectedSupplier.id,
        expected_on: expectedOn || null,
        notes: notes.trim() || null,
        lines: lines.map((line) => ({
          supplier_item_id: line.supplier_item_id,
          quantity: Number(line.quantity),
        })),
      };
      const fingerprint = JSON.stringify(payload);
      if (lastRequest.current?.fingerprint !== fingerprint)
        lastRequest.current = { fingerprint, id: crypto.randomUUID() };
      const record = await apiClient.post<{ id: string; po_number: string }>(
        "/admin/warehouse/purchase-orders",
        {
          ...payload,
          request_id: lastRequest.current.id,
        },
      );
      if (submitForApproval) {
        setSavedDraft(record.id);
        if (approvalRequest.current?.orderId !== record.id) {
          approvalRequest.current = {
            orderId: record.id,
            id: crypto.randomUUID(),
          };
        }
        await apiClient.post(
          `/admin/warehouse/purchase-orders/${record.id}/actions`,
          {
            location_id: site.id,
            request_id: approvalRequest.current.id,
            action: "submit",
          },
        );
      }
      return record;
    },
    onSuccess: (record) => {
      void queryClient.invalidateQueries({ queryKey: ["warehouse"] });
      router.push(
        warehouseHref(`/warehouse/purchase-orders/${record.id}`, site?.id),
      );
    },
  });

  return (
    <WarehouseWorkspace
      context={context}
      tab="purchase-orders"
      title="New purchase order"
      path="/warehouse/purchase-orders/new"
      actions={
        <>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            disabled
            title="Reorder suggestions are pending"
          >
            Use reorder suggestions
          </Button>
          <Button
            type="button"
            size="compact"
            disabled={!lines.length}
            onClick={() => summaryRef.current?.focus()}
          >
            Preview PO
          </Button>
        </>
      }
    >
      {workspaceState(context) && (
        <WarehousePanel title="Supplier & delivery">
          <WorkflowNotice context={context} />
        </WarehousePanel>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (ready && !save.isPending) save.mutate(false);
        }}
        className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1.8fr_1fr]"
      >
        <div className="space-y-4">
          <WarehousePanel title="Supplier & delivery">
            <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
              <label className="space-y-1 text-[13px] font-bold">
                Supplier
                <select
                  className={inputClass}
                  value={selectedSupplier?.id ?? ""}
                  disabled={!suppliers.length || save.isPending}
                  onChange={(event) => {
                    setSupplierId(event.target.value);
                    setLines([]);
                    setSelection("");
                  }}
                >
                  <option value="">
                    {suppliers.length
                      ? "Select supplier"
                      : "No suppliers available"}
                  </option>
                  {suppliers.map((entry) => (
                    <option value={entry.id} key={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-[13px] font-bold">
                Deliver to
                <input
                  className={inputClass}
                  readOnly
                  value={site ? `${site.code} · ${site.name}` : ""}
                />
              </label>
              <label className="space-y-1 text-[13px] font-bold">
                Expected delivery
                <input
                  type="date"
                  className={inputClass}
                  value={expectedOn}
                  disabled={save.isPending}
                  onChange={(event) => setExpectedOn(event.target.value)}
                />
              </label>
              <label className="space-y-1 text-[13px] font-bold">
                Payment terms
                <input
                  className={inputClass}
                  readOnly
                  value={supplier.query.data?.payment_terms ?? "—"}
                />
              </label>
            </div>
          </WarehousePanel>
          <WarehousePanel title="Lines">
            <div className="flex flex-wrap gap-2 px-5 pb-4">
              <select
                aria-label="Contract item"
                className={`${inputClass} max-w-xs`}
                value={selection}
                disabled={!items.length || save.isPending || lines.length >= 50}
                onChange={(event) => setSelection(event.target.value)}
              >
                <option value="">
                  {selectedSupplier
                    ? "Choose contract item"
                    : "Select a supplier first"}
                </option>
                {items
                  .filter(
                    (item) =>
                      item.catalog_price_minor != null &&
                      !lines.some((line) => line.supplier_item_id === item.id),
                  )
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.item_name} · {item.supplier_sku}
                    </option>
                  ))}
              </select>
              <Button
                type="button"
                size="compact"
                variant="workspace"
                disabled={!selection || save.isPending || lines.length >= 50}
                onClick={() => {
                  const item = items.find((entry) => entry.id === selection);
                  if (!item) return;
                  setLines([
                    ...lines,
                    {
                      supplier_item_id: item.id,
                      quantity: String(
                        Math.max(1, item.minimum_purchase_qty ?? 0),
                      ),
                    },
                  ]);
                  setSelection("");
                }}
              >
                Add line
              </Button>
            </div>
            {selectedSupplier && supplier.query.isError && (
              <p className="px-5 pb-4 text-sm text-error" role="alert">
                Unable to load the supplier’s contract items.
              </p>
            )}
            <WorkflowTable
              columns={["Item", "Qty", "Unit price", "Line total", "Action"]}
              empty={!picked.length ? "No purchase order lines" : undefined}
            >
              {picked.flatMap(({ line, item }) =>
                !item
                  ? []
                  : [
                      <tr key={item.id}>
                        <td>
                          <div className="font-bold">{item.item_name}</div>
                          <div className="text-xs text-text-muted">
                            {item.sku} · {item.purchase_unit}
                            {item.minimum_purchase_qty
                              ? ` · minimum ${item.minimum_purchase_qty}`
                              : ""}
                          </div>
                        </td>
                        <td>
                          <input
                            className={`${inputClass} max-w-24`}
                            inputMode="decimal"
                            aria-label={`Quantity for ${item.item_name}`}
                            value={line.quantity}
                            disabled={save.isPending}
                            onChange={(event) =>
                              setLines(
                                lines.map((entry) =>
                                  entry.supplier_item_id === item.id
                                    ? { ...entry, quantity: event.target.value }
                                    : entry,
                                ),
                              )
                            }
                          />
                        </td>
                        <td>
                          {workflowMoney(
                            item.catalog_price_minor,
                            item.currency_code,
                          )}
                        </td>
                        <td>
                          {workflowMoney(
                            (item.catalog_price_minor ?? 0) *
                              (Number(line.quantity) || 0),
                            item.currency_code,
                          )}
                        </td>
                        <td>
                          <Button
                            type="button"
                            variant="ghost"
                            size="compact"
                            disabled={save.isPending}
                            onClick={() =>
                              setLines(
                                lines.filter(
                                  (entry) => entry.supplier_item_id !== item.id,
                                ),
                              )
                            }
                          >
                            Remove
                          </Button>
                        </td>
                      </tr>,
                    ],
              )}
            </WorkflowTable>
            <label className="block space-y-2 p-5 text-[13px] font-bold">
              Notes
              <textarea
                className="min-h-16 w-full rounded-[12px] border border-border-input p-3 font-normal"
                maxLength={2000}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                disabled={save.isPending}
              />
            </label>
          </WarehousePanel>
        </div>
        <div className="space-y-4" ref={summaryRef} tabIndex={-1}>
          <WarehousePanel title="Summary">
            <WorkflowFields
              entries={[
                [
                  "Subtotal",
                  currencies.size !== 1
                    ? "—"
                    : workflowMoney(subtotal, [...currencies][0]),
                ],
                ["Tax", "Pending pricing approval"],
                ["Status", "Draft"],
              ]}
            />
            {currencies.size > 1 && (
              <p role="alert" className="px-5 pb-4 text-sm text-error">
                Choose items in one currency.
              </p>
            )}
          </WarehousePanel>
          {save.isError && (
            <p
              role="alert"
              className="rounded-[12px] bg-error-surface p-3 text-sm text-error"
            >
              {save.error.message}
              {savedDraft && (
                <>
                  {" "}
                  <Link
                    className="underline"
                    href={warehouseHref(
                      `/warehouse/purchase-orders/${savedDraft}`,
                      site?.id,
                    )}
                  >
                    Open the saved purchase order
                  </Link>
                </>
              )}
            </p>
          )}
        </div>
        <div className="col-span-full flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
          <Button asChild variant="ghost" size="compact">
            <Link href={back}>Cancel</Link>
          </Button>
          <Button
            type="submit"
            variant="workspace"
            size="compact"
            disabled={!ready || save.isPending}
          >
            {save.isPending && !save.variables ? "Saving…" : "Save draft"}
          </Button>
          <Button
            type="button"
            size="compact"
            disabled={!ready || save.isPending}
            onClick={() => save.mutate(true)}
          >
            {save.isPending && save.variables
              ? "Submitting…"
              : "Send for approval"}
          </Button>
        </div>
      </form>
    </WarehouseWorkspace>
  );
}
