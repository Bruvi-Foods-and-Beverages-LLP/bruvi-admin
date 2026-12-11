"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { downloadInventoryCsv } from "@/lib/inventory/use-inventory";
import {
  useWarehouseResource,
  warehouseHref,
} from "@/lib/warehouse/use-warehouse";
import type {
  PurchasePage,
  PurchaseStatus,
} from "@/lib/warehouse/workflow-types";
import {
  count,
  WarehouseRecordLink,
  WarehouseWorkspace,
  WorkflowNotice,
  WorkflowPagination,
  WorkflowStatus,
  WorkflowTable,
  workflowDate,
  workflowLabel,
  workflowMoney,
  workspaceState,
} from "./warehouse-workspace";

const statuses: PurchaseStatus[] = [
  "draft",
  "pending_approval",
  "approved",
  "sent",
  "in_transit",
  "partially_received",
  "received",
  "closed",
  "rejected",
  "cancelled",
];

export function PurchaseOrdersView({
  locationId,
}: { locationId?: string } = {}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState<PurchaseStatus | "">("");
  const [days, setDays] = useState("30");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilter(search.trim());
      setPage(1);
    }, 200);
    return () => clearTimeout(timer);
  }, [search]);
  const context = useWarehouseResource<PurchasePage>(
    "purchase-orders",
    locationId,
    {
      page,
      search: filter || undefined,
      days: days || undefined,
      status: status || undefined,
    },
  );
  const data = context.query.data;
  const rows = data?.items ?? [];
  const state = workspaceState(context);

  const exportPage = () =>
    downloadInventoryCsv("warehouse-purchase-orders.csv", [
      [
        "PO",
        "Supplier",
        "Items",
        "Created",
        "Expected",
        "Amount",
        "Currency",
        "Status",
      ],
      ...rows.map((row) => [
        row.po_number,
        row.supplier_name,
        row.item_names ?? "",
        row.created_at,
        row.expected_on ?? "",
        row.total_minor == null ? "" : row.total_minor / 100,
        row.currency_code,
        row.status,
      ]),
    ]);

  return (
    <WarehouseWorkspace
      context={context}
      tab="purchase-orders"
      title="Purchase orders"
      path="/warehouse/purchase-orders"
      actions={
        <>
          <Button
            size="compact"
            variant="workspace"
            disabled={!rows.length}
            onClick={exportPage}
            title="Export this page"
          >
            Export
          </Button>
          <Button asChild size="compact">
            <Link
              href={warehouseHref(
                "/warehouse/purchase-orders/new",
                context.site?.id,
              )}
            >
              New purchase order
            </Link>
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          aria-label="Purchase order status"
          className="flex flex-wrap gap-1 rounded-[12px] bg-background-subtle p-1 text-[12px]"
        >
          {(["", ...statuses] as const)
            .filter(
              (entry) =>
                entry === "" ||
                entry === status ||
                [
                  "draft",
                  "pending_approval",
                  "sent",
                  "in_transit",
                  "partially_received",
                  "closed",
                ].includes(entry) ||
                Boolean(data?.status_counts[entry]),
            )
            .map((entry) => (
              <button
                key={entry || "all"}
                type="button"
                aria-pressed={status === entry}
                className={`rounded-[9px] px-2 py-1.5 font-semibold ${status === entry ? "bg-white shadow-sm" : "text-text-muted"}`}
                onClick={() => {
                  setStatus(entry);
                  setPage(1);
                }}
              >
                {entry ? workflowLabel(entry) : "All"}{" "}
                <span className="text-[11px] text-text-muted">
                  {entry
                    ? (data?.status_counts[entry] ?? 0)
                    : (data?.matching_total ?? 0)}
                </span>
              </button>
            ))}
        </div>
        <input
          type="search"
          aria-label="Search purchase orders"
          placeholder="PO, supplier or SKU"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          maxLength={120}
          className="h-9 min-w-40 flex-1 rounded-[12px] border border-border-input bg-white px-3 text-sm"
        />
        <select
          aria-label="Purchase order date range"
          value={days}
          onChange={(event) => {
            setDays(event.target.value);
            setPage(1);
          }}
          className="h-9 rounded-[12px] border border-border-input bg-white px-3 text-sm"
        >
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="">All dates</option>
        </select>
      </div>
      <Card className="overflow-hidden rounded-[16px] shadow-none">
        <WorkflowTable
          columns={[
            "PO",
            "Supplier · items",
            "Created",
            "ETA",
            "Value",
            "Received",
            "Status",
          ]}
          notice={state ? <WorkflowNotice context={context} /> : undefined}
          empty={
            !state && !rows.length
              ? "No purchase orders match these filters"
              : undefined
          }
        >
          {rows.map((order) => {
            const progress =
              order.ordered_qty && order.received_qty != null
                ? Math.min(
                    100,
                    Math.round((order.received_qty * 100) / order.ordered_qty),
                  )
                : null;
            return (
              <tr key={order.id}>
                <td>
                  <WarehouseRecordLink
                    path={`/warehouse/purchase-orders/${order.id}`}
                    siteId={context.site?.id}
                  >
                    {order.po_number}
                  </WarehouseRecordLink>
                </td>
                <td>
                  <div className="font-bold">{order.supplier_name}</div>
                  <div className="text-[11px] text-text-muted">
                    {order.item_names ?? "—"}
                  </div>
                </td>
                <td>
                  {workflowDate(order.created_at, context.site?.time_zone)}
                </td>
                <td>{workflowDate(order.expected_on)}</td>
                <td className="text-right font-extrabold">
                  {workflowMoney(order.total_minor, order.currency_code)}
                </td>
                <td>
                  {progress === null ? (
                    "—"
                  ) : (
                    <div className="min-w-[90px] text-[11px] text-text-muted">
                      <progress
                        className="h-2 w-full accent-primary"
                        max={100}
                        value={progress}
                        aria-label={`${order.po_number} received`}
                      />
                      {count.format(order.received_qty ?? 0)} /{" "}
                      {count.format(order.ordered_qty ?? 0)}{" "}
                      {order.purchase_unit}
                    </div>
                  )}
                </td>
                <td>
                  <WorkflowStatus value={order.status} />
                </td>
              </tr>
            );
          })}
        </WorkflowTable>
        {data && <WorkflowPagination {...data} onPage={setPage} />}
      </Card>
    </WarehouseWorkspace>
  );
}
