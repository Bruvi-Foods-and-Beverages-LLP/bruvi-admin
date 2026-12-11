"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InventoryEmptyState } from "@/components/inventory/inventory-query-state";
import {
  useWarehouseRecord,
  warehouseHref,
} from "@/lib/warehouse/use-warehouse";
import type { SupplierDetail } from "@/lib/warehouse/workflow-types";
import {
  WarehousePanel,
  WarehouseRecordLink,
  WarehouseWorkspace,
  WorkflowFields,
  WorkflowNotice,
  WorkflowStatus,
  WorkflowTable,
  workflowDate,
  workflowLabel,
  workflowMoney,
} from "./warehouse-workspace";

export function SupplierDetailView({
  supplierId,
  locationId,
}: {
  supplierId: string;
  locationId?: string;
}) {
  const context = useWarehouseRecord<SupplierDetail>(
    "suppliers",
    locationId,
    supplierId,
  );
  const supplier = context.query.data;
  const site = context.site;
  const back = "/warehouse/suppliers";

  return (
    <WarehouseWorkspace
      context={context}
      tab="suppliers"
      title={supplier?.name ?? "Supplier"}
      path={back}
      actions={
        supplier && (
          <>
            <Button
              variant="workspace"
              size="compact"
              disabled
              title="Supplier messaging is pending"
            >
              Message supplier
            </Button>
            <Button asChild size="compact">
              <Link
                href={warehouseHref(
                  `/warehouse/purchase-orders/new?supplier_id=${supplier.id}`,
                  site?.id,
                )}
              >
                New PO to supplier
              </Link>
            </Button>
          </>
        )
      }
    >
      {!supplier ? (
        <WarehousePanel title="Supplier">
          <WorkflowNotice context={context} label="Supplier" back={back} />
        </WarehousePanel>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1.8fr_1fr]">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                "On-time delivery",
                "Fill rate",
                "Quality rejects",
                "Lead time",
              ].map((label, index) => (
                <Card key={label} className="rounded-[16px] p-3 shadow-none">
                  <p className="text-[12px] font-medium text-text-muted">
                    {label}
                  </p>
                  <p className="font-display text-xl font-extrabold">
                    {index === 3 && supplier.lead_time_days != null
                      ? `${supplier.lead_time_days} d`
                      : "—"}
                  </p>
                  <p className="text-[11px] text-text-muted">
                    {index === 3
                      ? "Configured lead time"
                      : "Measurement unavailable"}
                  </p>
                </Card>
              ))}
            </div>
            <WarehousePanel
              title="Items supplied"
              subtitle={`${supplier.items.length} SKUs`}
            >
              <WorkflowTable
                columns={["Item", "Minimum order", "Contract price"]}
                empty={
                  !supplier.items.length ? "No contracted items" : undefined
                }
              >
                {supplier.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="font-bold">{item.item_name}</div>
                      <div className="text-xs text-text-muted">
                        {item.sku} · {item.supplier_sku}
                      </div>
                    </td>
                    <td>
                      {item.minimum_purchase_qty == null
                        ? "—"
                        : `${item.minimum_purchase_qty} ${item.purchase_unit}`}
                    </td>
                    <td className="font-bold">
                      {workflowMoney(
                        item.catalog_price_minor,
                        item.currency_code,
                      )}
                    </td>
                  </tr>
                ))}
              </WorkflowTable>
            </WarehousePanel>
            <WarehousePanel title="Recent deliveries">
              <WorkflowTable
                columns={["GRN", "Date", "Purchase order", "Status"]}
                empty={
                  !supplier.deliveries.length
                    ? "No posted deliveries"
                    : undefined
                }
              >
                {supplier.deliveries.map((delivery) => (
                  <tr key={delivery.id}>
                    <td>
                      <WarehouseRecordLink
                        path={`/warehouse/receiving/${delivery.id}`}
                        siteId={site?.id}
                      >
                        {delivery.grn_number}
                      </WarehouseRecordLink>
                    </td>
                    <td>
                      {workflowDate(delivery.received_at, site?.time_zone)}
                    </td>
                    <td>{delivery.po_number}</td>
                    <td>
                      <WorkflowStatus value={delivery.status} />
                    </td>
                  </tr>
                ))}
              </WorkflowTable>
            </WarehousePanel>
          </div>
          <div className="space-y-4">
            <WarehousePanel title="Supplier profile" subtitle={supplier.code}>
              <WorkflowFields
                entries={[
                  [
                    "Status",
                    <WorkflowStatus
                      key="status"
                      value={supplier.is_active ? "active" : "inactive"}
                    />,
                  ],
                  ["Contact", supplier.contact_name],
                  ["Email", supplier.contact_email],
                  ["GSTIN", supplier.tax_registration],
                  ["Payment terms", supplier.payment_terms],
                  ["Country", supplier.country_code],
                ]}
              />
            </WarehousePanel>
            <WarehousePanel title="Open POs">
              {supplier.open_orders.length ? (
                <ul className="divide-y divide-border px-5 pb-3">
                  {supplier.open_orders.map((order) => (
                    <li
                      key={order.id}
                      className="flex justify-between gap-2 py-3 text-[13px]"
                    >
                      <div>
                        <WarehouseRecordLink
                          path={`/warehouse/purchase-orders/${order.id}`}
                          siteId={site?.id}
                        >
                          {order.po_number}
                        </WarehouseRecordLink>
                        <p className="text-xs text-text-muted">
                          ETA {workflowDate(order.expected_on)}
                        </p>
                      </div>
                      <WorkflowStatus value={order.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <InventoryEmptyState
                  compact
                  title="No open purchase orders"
                  description="Current orders for this depot will appear here."
                />
              )}
            </WarehousePanel>
            <WarehousePanel title="Documents">
              {supplier.documents.length ? (
                <ul className="divide-y divide-border px-5 pb-3">
                  {supplier.documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex justify-between gap-2 py-2 text-[13px]"
                    >
                      <div className="font-semibold">
                        {workflowLabel(doc.document_type)}
                        <p className="text-xs text-text-muted">
                          {doc.document_number ?? "—"}
                        </p>
                      </div>
                      <span>{workflowDate(doc.expires_on)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <InventoryEmptyState
                  compact
                  title="No supplier documents"
                  description="Compliance documents will appear here when attached."
                />
              )}
            </WarehousePanel>
          </div>
        </div>
      )}
    </WarehouseWorkspace>
  );
}
