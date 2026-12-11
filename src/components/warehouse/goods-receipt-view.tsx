"use client";

import { Button } from "@/components/ui/button";
import { InventoryEmptyState } from "@/components/inventory/inventory-query-state";
import {
  useWarehouseCommand,
  useWarehouseReceivingBins,
  useWarehouseRecord,
} from "@/lib/warehouse/use-warehouse";
import { useAuthStore } from "@/stores/use-auth-store";
import type { ReceiptDetail } from "@/lib/warehouse/workflow-types";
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

export function GoodsReceiptView({
  id,
  locationId,
}: {
  id: string;
  locationId?: string;
}) {
  const context = useWarehouseRecord<ReceiptDetail>("receipts", locationId, id);
  const receipt = context.query.data;
  const site = context.site;
  const role = useAuthStore((state) => state.user?.role);
  const canReceive =
    role === "SUPER_ADMIN" || role === "ADMIN" || role === "WAREHOUSE";
  const post = useWarehouseCommand(`receipts/${id}/post`, site?.id);
  const binOptions = useWarehouseReceivingBins(
    site,
    receipt?.status === "draft",
  );
  const back = "/warehouse/receiving";
  const inspections =
    receipt?.lines.flatMap((line) =>
      line.inspections.map((check, index) => ({
        ...check,
        key: `${line.id}:${index}`,
        item: line.item_name,
      })),
    ) ?? [];
  const arrival = inspections.find(
    (check) => check.temperature_c != null,
  )?.temperature_c;
  const bins = [
    ...new Set(
      (receipt?.lines ?? [])
        .map(
          (line) =>
            line.bins ??
            binOptions.data?.items.find((bin) => bin.id === line.putaway_bin_id)
              ?.code,
        )
        .filter(Boolean),
    ),
  ];

  return (
    <WarehouseWorkspace
      context={context}
      tab="receiving"
      title={
        receipt
          ? `${receipt.grn_number} · ${receipt.supplier_name}`
          : "Goods receipt"
      }
      path={back}
      actions={
        receipt &&
        canReceive && (
          <Button
            size="compact"
            disabled={receipt.status !== "draft" || post.isPending}
            onClick={() => post.mutate({})}
          >
            {receipt.status === "posted"
              ? "GRN posted"
              : post.isPending
                ? "Posting…"
                : "Post GRN"}
          </Button>
        )
      }
    >
      {post.error && (
        <p role="alert" className="text-sm text-red-700">
          {post.error.message}
        </p>
      )}
      {!receipt ? (
        <WarehousePanel title="Goods receipt">
          <WorkflowNotice context={context} label="Goods receipt" back={back} />
        </WarehousePanel>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1.8fr_1fr]">
          <div className="space-y-4">
            <WarehousePanel
              title="Receipt details"
              subtitle={workflowLabel(receipt.status)}
            >
              <div className="grid gap-4 border-t border-border px-5 py-4 text-[13px] sm:grid-cols-3">
                <div>
                  <p className="text-xs text-text-muted">Purchase order</p>
                  <WarehouseRecordLink
                    path={`/warehouse/purchase-orders/${receipt.purchase_order_id}`}
                    siteId={site?.id}
                  >
                    {receipt.po_number}
                  </WarehouseRecordLink>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Supplier</p>
                  <WarehouseRecordLink
                    path={`/warehouse/suppliers/${receipt.supplier_id}`}
                    siteId={site?.id}
                  >
                    {receipt.supplier_name}
                  </WarehouseRecordLink>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Received by</p>
                  <p className="font-bold">{receipt.received_by_name ?? "—"}</p>
                  <p className="text-xs">
                    {workflowDate(receipt.received_at, site?.time_zone, true)}
                  </p>
                </div>
              </div>
            </WarehousePanel>
            <WarehousePanel
              title="Received lines"
              subtitle={`${receipt.lines.length} lines`}
            >
              <WorkflowTable
                columns={[
                  "Item · batch",
                  "Ordered",
                  "Received",
                  "PO open",
                  "Rejected",
                  "Mfg · Exp",
                ]}
                empty={!receipt.lines.length ? "No lines recorded" : undefined}
              >
                {receipt.lines.map((line) => (
                  <tr key={line.id}>
                    <td>
                      <div className="font-bold">{line.item_name}</div>
                      <WarehouseRecordLink
                        path={`/warehouse/batches/${line.lot_id}`}
                        siteId={site?.id}
                      >
                        {line.lot_code}
                      </WarehouseRecordLink>
                    </td>
                    <td>
                      {count.format(line.ordered_qty)} {line.purchase_unit}
                    </td>
                    <td className="font-extrabold">
                      {count.format(line.received_base_qty / line.pack_size)}
                    </td>
                    <td className="text-warning">
                      {count.format(line.remaining_order_qty)}
                    </td>
                    <td>
                      {count.format(line.rejected_base_qty / line.pack_size)}
                      {line.rejection_reason && (
                        <p className="mt-1 text-xs text-text-muted">
                          {line.rejection_reason}
                        </p>
                      )}
                    </td>
                    <td>
                      {workflowDate(line.manufactured_on)} ·{" "}
                      {workflowDate(line.expires_on)}
                    </td>
                  </tr>
                ))}
              </WorkflowTable>
            </WarehousePanel>
            <WarehousePanel
              title="Quality check"
              subtitle={
                inspections.length
                  ? `${inspections.filter((check) => check.result === "pass").length} of ${inspections.length} passed`
                  : undefined
              }
            >
              {inspections.length ? (
                <div className="grid gap-4 px-5 pb-5 sm:grid-cols-[150px_1fr]">
                  <div className="rounded-[12px] bg-success-surface p-3">
                    <p className="text-[12px]">Temperature recorded</p>
                    <p className="font-display text-xl font-extrabold">
                      {arrival == null ? "—" : `${arrival} °C`}
                    </p>
                  </div>
                  <ul className="divide-y divide-border">
                    {inspections.map((check) => (
                      <li
                        key={check.key}
                        className="flex justify-between gap-2 py-2 text-sm"
                      >
                        <div>
                          <div className="font-semibold">
                            {workflowLabel(check.check_code)}
                          </div>
                          <div className="text-xs text-text-muted">
                            {check.item}
                          </div>
                        </div>
                        <WorkflowStatus value={check.result} />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <InventoryEmptyState
                  compact
                  title="No inspections recorded"
                  description="Quality checks appear as they are recorded."
                />
              )}
              <p className="px-5 pb-4 text-xs text-text-muted">
                Photo evidence is unavailable in this view.
              </p>
            </WarehousePanel>
          </div>
          <div className="space-y-4">
            <WarehousePanel title="3-way match">
              {receipt.invoice_matches.length ? (
                receipt.invoice_matches.map((match) => {
                  const hold =
                    match.invoice_net_minor != null &&
                    match.matched_net_minor != null
                      ? Math.max(
                          0,
                          match.invoice_net_minor - match.matched_net_minor,
                        )
                      : null;
                  return (
                    <div
                      key={match.invoice_number}
                      className="border-t border-border pt-3"
                    >
                      <p className="flex items-center justify-between gap-2 px-5 pb-2 text-xs">
                        <span>
                          {match.invoice_number} ·{" "}
                          {workflowDate(match.issued_on)}
                        </span>
                        <WorkflowStatus value={match.status} />
                      </p>
                      <WorkflowFields
                        entries={[
                          [
                            "Purchase order net",
                            workflowMoney(
                              match.order_net_minor,
                              match.currency_code,
                            ),
                          ],
                          [
                            "Matched receipt net",
                            workflowMoney(
                              match.matched_net_minor,
                              match.currency_code,
                            ),
                          ],
                          [
                            "Invoice net",
                            workflowMoney(
                              match.invoice_net_minor,
                              match.currency_code,
                            ),
                          ],
                          [
                            "Net variance to hold",
                            <span key="variance" className="text-error">
                              {workflowMoney(hold, match.currency_code)}
                            </span>,
                          ],
                        ]}
                      />
                    </div>
                  );
                })
              ) : (
                <InventoryEmptyState
                  compact
                  title="Invoice not recorded"
                  description="The linked supplier invoice will appear here."
                />
              )}
              <div className="px-5 pb-4">
                <Button
                  className="w-full"
                  variant="workspace"
                  size="compact"
                  disabled
                  title="Credit note requests are pending"
                >
                  Request credit note
                </Button>
              </div>
            </WarehousePanel>
            <WarehousePanel
              title={
                receipt.status === "posted" ? "Posted to stock" : "On posting"
              }
            >
              <WorkflowFields
                entries={[
                  ["Put-away bins", bins.join(", ") || null],
                  [
                    "Posted at",
                    workflowDate(receipt.posted_at, site?.time_zone, true),
                  ],
                  [
                    "Status",
                    <WorkflowStatus key="status" value={receipt.status} />,
                  ],
                ]}
              />
            </WarehousePanel>
          </div>
        </div>
      )}
    </WarehouseWorkspace>
  );
}
