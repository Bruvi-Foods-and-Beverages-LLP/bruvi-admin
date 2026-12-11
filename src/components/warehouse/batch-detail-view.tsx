"use client";

import { Button } from "@/components/ui/button";
import { InventoryEmptyState } from "@/components/inventory/inventory-query-state";
import { useWarehouseRecord } from "@/lib/warehouse/use-warehouse";
import type { LotDetail } from "@/lib/warehouse/workflow-types";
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
} from "./warehouse-workspace";

export function BatchDetailView({
  batchId,
  locationId,
}: {
  batchId: string;
  locationId?: string;
}) {
  const context = useWarehouseRecord<LotDetail>("lots", locationId, batchId);
  const lot = context.query.data;
  const site = context.site;
  const back = "/warehouse/batches";
  const allocations =
    lot?.outbound_allocations.filter((entry) => !entry.released_at) ?? [];
  const destinations = new Set(
    allocations.map((entry) => entry.destination_name),
  ).size;
  const inStock =
    lot?.stock.reduce((sum, row) => sum + row.on_hand_base_qty, 0) ?? 0;

  return (
    <WarehouseWorkspace
      context={context}
      tab="batches"
      title={lot ? `Batch ${lot.lot_code}` : "Batch detail"}
      path={back}
      actions={
        lot && (
          <>
            <Button
              variant="workspace"
              size="compact"
              disabled
              title="Certificate downloads are pending"
            >
              Download QC cert
            </Button>
            <Button size="compact" disabled title="Lot movements are pending">
              Move batch
            </Button>
          </>
        )
      }
    >
      {!lot ? (
        <WarehousePanel title="Batch">
          <WorkflowNotice context={context} label="Batch" back={back} />
        </WarehousePanel>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1.8fr_1fr]">
          <div className="space-y-4">
            <WarehousePanel title={lot.item_name} subtitle={lot.sku}>
              <div className="grid gap-4 border-t border-border px-5 py-4 text-[13px] sm:grid-cols-3">
                <div>
                  <p className="text-xs text-text-muted">Supplier</p>
                  <p className="font-bold">{lot.supplier_name}</p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Manufactured</p>
                  <p className="font-bold">
                    {workflowDate(lot.manufactured_on)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Expires</p>
                  <p className="font-bold">{workflowDate(lot.expires_on)}</p>
                </div>
              </div>
            </WarehousePanel>
            <WarehousePanel
              title="Where it went"
              subtitle={`${count.format(inStock)} ${lot.base_unit} on hand`}
            >
              <WorkflowTable
                columns={["Depot bin", "On hand", "Reserved", "Available"]}
                empty={!lot.stock.length ? "No stock at this depot" : undefined}
              >
                {lot.stock.map((row) => (
                  <tr key={row.bin_id}>
                    <td className="font-bold">{row.bin_code}</td>
                    <td>{count.format(row.on_hand_base_qty)}</td>
                    <td>{count.format(row.reserved_base_qty)}</td>
                    <td>{count.format(row.available_base_qty)}</td>
                  </tr>
                ))}
              </WorkflowTable>
              <WorkflowTable
                columns={[
                  "Outbound transfer",
                  "Destination",
                  "Allocation",
                  "Status",
                ]}
                empty={
                  !allocations.length ? "No outbound allocations" : undefined
                }
              >
                {allocations.map((row, index) => (
                  <tr key={`${row.transfer_id}:${index}`}>
                    <td>
                      <WarehouseRecordLink
                        path={`/warehouse/transfers?transfer_id=${row.transfer_id}`}
                        siteId={site?.id}
                      >
                        {row.transfer_id.slice(0, 8).toUpperCase()}
                      </WarehouseRecordLink>
                    </td>
                    <td>{row.destination_name}</td>
                    <td>
                      {count.format(row.allocated_base_qty)} {lot.base_unit}
                    </td>
                    <td>
                      <WorkflowStatus
                        value={
                          row.inventory_status === "requested"
                            ? row.pick_status
                            : row.inventory_status
                        }
                      />
                    </td>
                  </tr>
                ))}
              </WorkflowTable>
            </WarehousePanel>
            <WarehousePanel title="Temperature log">
              <InventoryEmptyState
                compact
                title="No batch temperature readings"
                description="Zone readings do not measure the temperature of this lot."
              />
            </WarehousePanel>
          </div>
          <div className="space-y-4">
            <WarehousePanel title="Quality">
              <WorkflowFields
                entries={[
                  [
                    "Batch status",
                    <WorkflowStatus key="lot-status" value={lot.status} />,
                  ],
                  ["Passed checks", lot.inspection_summary?.passed ?? 0],
                  ["Failed checks", lot.inspection_summary?.failed ?? 0],
                  [
                    "Last inspection",
                    workflowDate(
                      lot.inspection_summary?.last_inspected_at,
                      site?.time_zone,
                      true,
                    ),
                  ],
                  ["Certificate", "Unavailable"],
                ]}
              />
              {lot.receipts.length ? (
                <ul className="divide-y divide-border px-5 pb-3">
                  {lot.receipts.map((receipt) => (
                    <li
                      key={receipt.id}
                      className="flex justify-between gap-2 py-2 text-[13px]"
                    >
                      <WarehouseRecordLink
                        path={`/warehouse/receiving/${receipt.id}`}
                        siteId={site?.id}
                      >
                        {receipt.grn_number}
                      </WarehouseRecordLink>
                      <span>
                        {count.format(receipt.accepted_base_qty)}{" "}
                        {lot.base_unit}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 pb-4 text-xs text-text-muted">
                  No linked goods receipts.
                </p>
              )}
            </WarehousePanel>
            <WarehousePanel title="Recall readiness">
              <WorkflowFields
                entries={[
                  ["Linked store destinations", destinations],
                  ["Cups served", "Unavailable"],
                ]}
              />
              <p className="px-5 pb-4 text-xs text-text-muted">
                A linked allocation may still be at the depot. Use the transfer
                stage to check whether it was dispatched.
              </p>
              <div className="px-5 pb-4">
                <Button
                  className="w-full"
                  variant="workspace"
                  size="compact"
                  disabled
                  title="Recall initiation is pending"
                >
                  Start recall
                </Button>
              </div>
            </WarehousePanel>
          </div>
        </div>
      )}
    </WarehouseWorkspace>
  );
}
