"use client";

import Link from "next/link";
import { useAuthStore } from "@/stores/use-auth-store";
import { Button } from "@/components/ui/button";
import { InventoryEmptyState } from "@/components/inventory/inventory-query-state";
import {
  isPurchaseReceivable,
  useWarehouseCommand,
  useWarehouseRecord,
  warehouseHref,
} from "@/lib/warehouse/use-warehouse";
import type { PurchaseDetail } from "@/lib/warehouse/workflow-types";
import {
  count,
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

const purchaseActions: Record<
  string,
  Array<{ action: string; label: string }>
> = {
  draft: [{ action: "submit", label: "Submit for approval" }],
  pending_approval: [
    { action: "reject", label: "Reject PO" },
    { action: "approve", label: "Approve PO" },
  ],
  approved: [{ action: "record_sent", label: "Mark sent to supplier" }],
};

export function PurchaseOrderDetailView({
  id,
  locationId,
}: {
  id: string;
  locationId?: string;
}) {
  const context = useWarehouseRecord<PurchaseDetail>(
    "purchase-orders",
    locationId,
    id,
  );
  const order = context.query.data;
  const site = context.site;
  const role = useAuthStore((state) => state.user?.role);
  const canPurchase = role === "ADMIN" || role === "SUPER_ADMIN";
  const command = useWarehouseCommand(
    `purchase-orders/${id}/actions`,
    site?.id,
  );
  const back = "/warehouse/purchase-orders";
  const total = order?.lines.reduce(
    (sum, line) =>
      sum + line.ordered_purchase_qty * line.unit_price_minor + line.tax_minor,
    0,
  );
  return (
    <WarehouseWorkspace
      context={context}
      tab="purchase-orders"
      title={order?.po_number ?? "Purchase order"}
      path={back}
      actions={
        order && (
          <>
            <Button
              variant="workspace"
              size="compact"
              disabled
              title="Order cancellation is pending"
            >
              Cancel PO
            </Button>
            <Button
              variant="workspace"
              size="compact"
              disabled
              title="PO document generation is pending"
            >
              Download PDF
            </Button>
            {canPurchase &&
              purchaseActions[order.status]?.map(({ action, label }) => (
                <Button
                  key={action}
                  variant={action === "reject" ? "workspace" : "default"}
                  size="compact"
                  disabled={command.isPending}
                  onClick={() => command.mutate({ action })}
                >
                  {command.isPending && command.variables?.action === action
                    ? "Updating…"
                    : label}
                </Button>
              ))}
            {(canPurchase || role === "WAREHOUSE") &&
              isPurchaseReceivable(order.status) && (
                <Button size="compact" asChild>
                  <Link
                    href={warehouseHref(
                      `/warehouse/receiving/new?purchase_order_id=${id}`,
                      site?.id,
                    )}
                  >
                    Receive goods
                  </Link>
                </Button>
              )}
          </>
        )
      }
    >
      {command.error && (
        <p role="alert" className="text-sm text-red-700">
          {command.error.message}
        </p>
      )}
      {!order ? (
        <WarehousePanel title="Purchase order">
          <WorkflowNotice
            context={context}
            label="Purchase order"
            back={back}
          />
        </WarehousePanel>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1.8fr_1fr]">
          <div className="space-y-4">
            <WarehousePanel title="Lines" subtitle={order.supplier_name}>
              <WorkflowTable
                columns={[
                  "Item",
                  "Quantity",
                  "Unit price",
                  "Total",
                  "Received",
                ]}
                empty={
                  !order.lines.length ? "No purchase order lines" : undefined
                }
              >
                {order.lines.map((line) => (
                  <tr key={line.id}>
                    <td>
                      <div className="font-bold">{line.item_name}</div>
                      <div className="text-xs text-text-muted">{line.sku}</div>
                    </td>
                    <td>
                      {count.format(line.ordered_purchase_qty)}{" "}
                      {line.purchase_unit}
                    </td>
                    <td>
                      {workflowMoney(
                        line.unit_price_minor,
                        order.currency_code,
                      )}
                    </td>
                    <td className="font-bold">
                      {workflowMoney(
                        line.ordered_purchase_qty * line.unit_price_minor +
                          line.tax_minor,
                        order.currency_code,
                      )}
                    </td>
                    <td>
                      {count.format(
                        line.received_base_qty /
                          line.base_units_per_purchase_unit,
                      )}{" "}
                      {line.purchase_unit}
                    </td>
                  </tr>
                ))}
              </WorkflowTable>
            </WarehousePanel>
            <WarehousePanel title="Progress">
              {order.activity.length ? (
                <ul className="divide-y divide-border px-5 pb-3">
                  {order.activity.map((event) => (
                    <li key={event.id} className="py-3 text-sm">
                      <div className="font-bold">
                        {workflowLabel(event.event_type)}
                      </div>
                      <span className="text-xs text-text-muted">
                        {workflowDate(event.occurred_at, site?.time_zone, true)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <InventoryEmptyState
                  compact
                  title="No order history recorded"
                  description="Approval, dispatch, and receipt activity will appear here."
                />
              )}
            </WarehousePanel>
          </div>
          <div className="space-y-4">
            <WarehousePanel title="Order">
              <WorkflowFields
                entries={[
                  [
                    "Status",
                    <WorkflowStatus key="status" value={order.status} />,
                  ],
                  [
                    "Supplier",
                    <WarehouseRecordLink
                      key="supplier"
                      path={`/warehouse/suppliers/${order.supplier_id}`}
                      siteId={site?.id}
                    >
                      {order.supplier_name}
                    </WarehouseRecordLink>,
                  ],
                  ["Deliver to", site?.name],
                  ["Expected", workflowDate(order.expected_on)],
                  ["Payment terms", order.payment_terms],
                  ["Total", workflowMoney(total, order.currency_code)],
                ]}
              />
              {order.notes && (
                <p className="px-5 pb-4 text-xs text-text-muted">
                  {order.notes}
                </p>
              )}
            </WarehousePanel>
            <WarehousePanel title="Receipts and documents">
              {order.receipts.length ? (
                <ul className="divide-y divide-border px-5 pb-3">
                  {order.receipts.map((receipt) => (
                    <li
                      key={receipt.id}
                      className="flex items-center justify-between gap-3 py-3 text-[13px]"
                    >
                      <WarehouseRecordLink
                        path={`/warehouse/receiving/${receipt.id}`}
                        siteId={site?.id}
                      >
                        {receipt.grn_number}
                      </WarehouseRecordLink>
                      <WorkflowStatus value={receipt.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <InventoryEmptyState
                  compact
                  title="No receipts recorded"
                  description="Linked goods receipts will appear here."
                />
              )}
            </WarehousePanel>
          </div>
        </div>
      )}
    </WarehouseWorkspace>
  );
}
