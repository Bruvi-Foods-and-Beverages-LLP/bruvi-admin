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
import { useAuthStore } from "@/stores/use-auth-store";
import type {
  LotRecord,
  ReceiptRecord,
  SupplierRecord,
  WarehousePage,
} from "@/lib/warehouse/workflow-types";
import {
  WarehouseRecordLink,
  WarehouseWorkspace,
  WorkflowNotice,
  WorkflowPagination,
  WorkflowStatus,
  WorkflowTable,
  workflowDate,
  workspaceState,
} from "./warehouse-workspace";

type Directory = "suppliers" | "receipts" | "lots";

const directories = {
  suppliers: {
    title: "Suppliers",
    tab: "suppliers",
    path: "/warehouse/suppliers",
    search: "Search supplier or code",
    columns: ["Supplier", "Lead time", "Status"],
    empty: "No suppliers at this depot",
  },
  receipts: {
    title: "Receiving",
    tab: "receiving",
    path: "/warehouse/receiving",
    search: "Search GRN, purchase order or supplier",
    columns: [
      "Goods receipt",
      "Purchase order",
      "Supplier",
      "Received",
      "Status",
    ],
    empty: "No goods receipts at this depot",
  },
  lots: {
    title: "Batches",
    tab: "batches",
    path: "/warehouse/batches",
    search: "Search batch, SKU or supplier",
    columns: ["Batch", "Item", "Supplier", "Manufactured", "Expires", "Status"],
    empty: "No batches at this depot",
  },
} as const;

type DirectoryRecord = SupplierRecord | ReceiptRecord | LotRecord;

export function WarehouseDirectoryView({
  resource,
  locationId,
}: {
  resource: Directory;
  locationId?: string;
}) {
  const config = directories[resource];
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timeout = setTimeout(() => {
      setFilter(search.trim());
      setPage(1);
    }, 200);
    return () => clearTimeout(timeout);
  }, [search]);
  const context = useWarehouseResource<WarehousePage<DirectoryRecord>>(
    resource,
    locationId,
    { search: filter || undefined, page },
  );
  const rows = context.query.data?.items ?? [];
  const siteId = context.site?.id;
  const timeZone = context.site?.time_zone;
  const state = workspaceState(context);
  const role = useAuthStore((state) => state.user?.role);
  const canReceive =
    role === "SUPER_ADMIN" || role === "ADMIN" || role === "WAREHOUSE";

  function exportSuppliers() {
    const suppliers = rows.filter(
      (row): row is SupplierRecord => "lead_time_days" in row,
    );
    downloadInventoryCsv("warehouse-suppliers.csv", [
      ["Code", "Supplier", "Lead time (days)", "Status"],
      ...suppliers.map((row) => [
        row.code,
        row.name,
        row.lead_time_days ?? "",
        row.is_active ? "Active" : "Inactive",
      ]),
    ]);
  }

  return (
    <WarehouseWorkspace
      context={context}
      tab={config.tab}
      title={config.title}
      path={config.path}
      actions={
        resource === "receipts" && siteId && canReceive ? (
          <Button size="compact" asChild>
            <Link href={warehouseHref("/warehouse/purchase-orders", siteId)}>
              Select PO to receive
            </Link>
          </Button>
        ) : resource === "suppliers" ? (
          <>
            <Button
              size="compact"
              variant="workspace"
              disabled={!rows.length}
              onClick={exportSuppliers}
              title="Export this page"
            >
              Export
            </Button>
            <Button size="compact" disabled title="Supplier setup is pending">
              Add supplier
            </Button>
          </>
        ) : null
      }
    >
      <div className="flex gap-2">
        <input
          type="search"
          aria-label={config.search}
          placeholder={config.search}
          maxLength={120}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-9 min-w-0 w-full max-w-xs rounded-[12px] border border-border-input bg-white px-3 text-[13px]"
        />
        {search && (
          <Button
            variant="workspace"
            size="compact"
            onClick={() => {
              setSearch("");
              setFilter("");
              setPage(1);
            }}
          >
            Clear
          </Button>
        )}
      </div>
      <Card className="overflow-hidden rounded-[16px] shadow-none">
        <WorkflowTable
          columns={[...config.columns]}
          notice={state ? <WorkflowNotice context={context} /> : undefined}
          empty={
            !state && !rows.length
              ? filter
                ? "No records match this search"
                : config.empty
              : undefined
          }
        >
          {rows.map((row) => {
            const path = `${config.path}/${row.id}`;
            if ("grn_number" in row)
              return (
                <tr key={row.id}>
                  <td>
                    <WarehouseRecordLink path={path} siteId={siteId}>
                      {row.grn_number}
                    </WarehouseRecordLink>
                  </td>
                  <td>
                    <WarehouseRecordLink
                      path={`/warehouse/purchase-orders/${row.purchase_order_id}`}
                      siteId={siteId}
                    >
                      {row.po_number}
                    </WarehouseRecordLink>
                  </td>
                  <td>{row.supplier_name}</td>
                  <td>{workflowDate(row.received_at, timeZone, true)}</td>
                  <td>
                    <WorkflowStatus value={row.status} />
                  </td>
                </tr>
              );
            if ("lot_code" in row)
              return (
                <tr key={row.id}>
                  <td>
                    <WarehouseRecordLink path={path} siteId={siteId}>
                      {row.lot_code}
                    </WarehouseRecordLink>
                  </td>
                  <td>
                    <div className="font-bold">{row.item_name}</div>
                    <div className="text-xs text-text-muted">
                      {row.sku} · {row.base_unit}
                    </div>
                  </td>
                  <td>{row.supplier_name}</td>
                  <td>{workflowDate(row.manufactured_on)}</td>
                  <td>{workflowDate(row.expires_on)}</td>
                  <td>
                    <WorkflowStatus value={row.status} />
                  </td>
                </tr>
              );
            return (
              <tr key={row.id}>
                <td>
                  <WarehouseRecordLink path={path} siteId={siteId}>
                    {row.name}
                  </WarehouseRecordLink>
                  <div className="text-xs text-text-muted">{row.code}</div>
                </td>
                <td>
                  {row.lead_time_days == null
                    ? "—"
                    : `${row.lead_time_days} days`}
                </td>
                <td>
                  <WorkflowStatus
                    value={row.is_active ? "active" : "inactive"}
                  />
                </td>
              </tr>
            );
          })}
        </WorkflowTable>
        {context.query.data && (
          <WorkflowPagination {...context.query.data} onPage={setPage} />
        )}
      </Card>
    </WarehouseWorkspace>
  );
}
