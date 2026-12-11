"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InventoryEmptyState } from "@/components/inventory/inventory-query-state";
import {
  useWarehouseRecord,
  useWarehouseResource,
} from "@/lib/warehouse/use-warehouse";
import type {
  TransferDetail,
  TransferRecord,
  WarehousePage,
} from "@/lib/warehouse/workflow-types";
import {
  count,
  WarehousePanel,
  WarehouseRecordLink,
  WarehouseWorkspace,
  WorkflowFields,
  WorkflowNotice,
  WorkflowPagination,
  WorkflowStatus,
  WorkflowTable,
  workflowDate,
  workflowLabel,
  workspaceState,
} from "./warehouse-workspace";
import { WarehouseTransferActions } from "./warehouse-transfer-actions";
import { useAuthStore } from "@/stores/use-auth-store";
import { cn } from "@/lib/utils/cn";

const stages = [
  { id: "to_pick", label: "To pick", dot: "bg-text-muted" },
  { id: "picking", label: "Picking", dot: "bg-warning" },
  { id: "packed", label: "Packed", dot: "bg-primary" },
  { id: "dispatched", label: "Dispatched", dot: "bg-success" },
] as const;

const stageFor = (transfer: TransferRecord) =>
  ["in_transit", "partially_received", "received"].includes(
    transfer.inventory_status,
  )
    ? "dispatched"
    : transfer.pick_status;
const reference = (id: string) => id.slice(0, 8).toUpperCase();

export function WarehouseTransfersView({
  locationId,
  transferId,
}: { locationId?: string; transferId?: string } = {}) {
  const [selection, setSelection] = useState<string>();
  const [page, setPage] = useState(1);
  const context = useWarehouseResource<WarehousePage<TransferRecord>>(
    "transfers",
    locationId,
    { page, limit: 50 },
  );
  const data = context.query.data;
  const rows = data?.items ?? [];
  const site = context.site;
  const role = useAuthStore((state) => state.user?.role);
  const canCreate = role === "ADMIN" || role === "SUPER_ADMIN";
  const selectedId =
    selection ?? (page === 1 ? transferId : undefined) ?? rows[0]?.id;
  const detail = useWarehouseRecord<TransferDetail>(
    "transfers",
    site?.id,
    site ? selectedId : undefined,
  );
  const selected = detail.query.data;
  const state = workspaceState(context);
  const pending = rows.filter(
    (row) => row.inventory_status === "requested",
  ).length;

  return (
    <WarehouseWorkspace
      context={context}
      tab="transfers"
      title="Outbound transfers"
      path="/warehouse/transfers"
      actions={
        <>
          <Button
            variant="workspace"
            size="compact"
            disabled
            title="Pick-list generation is pending"
          >
            Print pick lists
          </Button>
          {site && canCreate && (
            <Button size="compact" asChild>
              <Link
                href={`/inventory/transfers?new=1&from=${encodeURIComponent(site.id)}`}
              >
                New transfer
              </Link>
            </Button>
          )}
        </>
      }
    >
      {state && (
        <WarehousePanel title="Transfer board">
          <WorkflowNotice context={context} />
        </WarehousePanel>
      )}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.55fr_1fr]">
        <section className="space-y-4">
          <div className="flex flex-wrap gap-5 text-[13px] text-text-muted">
            <p>
              <strong className="mr-1 font-display text-xl text-text">
                {data?.total ?? "—"}
              </strong>{" "}
              transfers
            </p>
            <p>
              <strong className="mr-1 font-display text-xl text-text">
                {data
                  ? new Set(
                      rows.flatMap((row) =>
                        row.vehicle_reference ? [row.vehicle_reference] : [],
                      ),
                    ).size
                  : "—"}
              </strong>{" "}
              vehicles shown
            </p>
            <p>
              <strong className="mr-1 font-display text-xl text-text">
                {data ? pending : "—"}
              </strong>{" "}
              awaiting dispatch on this page
            </p>
          </div>
          <div className="overflow-x-auto pb-2">
            <div className="grid min-w-[600px] grid-cols-4 items-start gap-3">
              {stages.map((stage) => {
                const items = rows.filter(
                  (row) =>
                    stageFor(row) === stage.id &&
                    row.inventory_status !== "rejected",
                );
                return (
                  <div
                    key={stage.id}
                    className="space-y-2 rounded-[16px] border border-border bg-background-subtle p-2.5"
                  >
                    <div className="flex justify-between gap-2 px-1 text-xs font-bold">
                      <span className="flex items-center gap-1.5">
                        <span
                          className={cn("h-2 w-2 rounded-full", stage.dot)}
                        />
                        {stage.label}
                      </span>
                      <span className="text-text-muted">{items.length}</span>
                    </div>
                    {items.length ? (
                      items.map((row) => (
                        <button
                          key={row.id}
                          type="button"
                          aria-pressed={row.id === selectedId}
                          className={cn(
                            "block w-full rounded-[12px] border bg-white p-2.5 text-left text-xs",
                            row.id === selectedId
                              ? "border-primary ring-1 ring-primary"
                              : "border-border",
                          )}
                          onClick={() => setSelection(row.id)}
                        >
                          <span className="flex justify-between gap-1">
                            <strong>{reference(row.id)}</strong>
                            <span className="text-text-muted">
                              {workflowDate(row.eta_at, site?.time_zone, true)}
                            </span>
                          </span>
                          <span className="my-1 block font-semibold">
                            → {row.destination_name}
                          </span>
                          <span className="text-text-muted">
                            {row.vehicle_reference ?? "Vehicle unassigned"}
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="px-1 py-4 text-xs text-text-muted">
                        {state ? "—" : "No transfers"}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          {data && (
            <Card className="overflow-hidden rounded-[16px] shadow-none">
              <WorkflowPagination
                {...data}
                onPage={(next) => {
                  setSelection(undefined);
                  setPage(next);
                }}
              />
            </Card>
          )}
        </section>
        <div className="space-y-4">
          {!selected ? (
            <WarehousePanel title="Transfer details">
              {!state && selectedId ? (
                <WorkflowNotice
                  context={detail}
                  label="Transfer"
                  back="/warehouse/transfers"
                />
              ) : (
                <InventoryEmptyState
                  compact
                  title="No transfer selected"
                  description="Choose a transfer to inspect its destination and pick lines."
                />
              )}
            </WarehousePanel>
          ) : (
            <>
              <WarehousePanel
                title={reference(selected.id)}
                subtitle={workflowLabel(selected.inventory_status)}
              >
                <WorkflowFields
                  entries={[
                    ["Destination", selected.destination_name],
                    [
                      "Stage",
                      <WorkflowStatus key="stage" value={stageFor(selected)} />,
                    ],
                    ["Vehicle", selected.vehicle_reference],
                    ["Driver", selected.driver_name],
                    [
                      "ETA",
                      workflowDate(selected.eta_at, site?.time_zone, true),
                    ],
                  ]}
                />
                <WorkflowTable
                  columns={["Item", "Requested", "Received"]}
                  empty={
                    !selected.lines.length ? "No transfer lines" : undefined
                  }
                >
                  {selected.lines.map((line) => (
                    <tr key={line.ingredient_id}>
                      <td className="font-bold">{line.item_name}</td>
                      <td>
                        {count.format(line.requested_base_qty)} {line.base_unit}
                      </td>
                      <td>{count.format(line.received_base_qty)}</td>
                    </tr>
                  ))}
                </WorkflowTable>
              </WarehousePanel>
              <WarehouseTransferActions
                key={selected.id}
                transfer={selected}
                siteId={site?.id}
              />
              <WarehousePanel title="Lot allocations">
                <WorkflowTable
                  columns={["Batch", "Bin", "Allocated", "Received"]}
                  empty={
                    !selected.allocations.length
                      ? "No lots allocated"
                      : undefined
                  }
                >
                  {selected.allocations.map((lot) => (
                    <tr key={lot.id}>
                      <td>
                        <WarehouseRecordLink
                          path={`/warehouse/batches/${lot.lot_id}`}
                          siteId={site?.id}
                        >
                          {lot.lot_code}
                        </WarehouseRecordLink>
                        {lot.released_at && (
                          <div className="text-xs text-text-muted">
                            Released
                          </div>
                        )}
                      </td>
                      <td>{lot.bin_code}</td>
                      <td>
                        {count.format(lot.allocated_base_qty)} {lot.base_unit}
                      </td>
                      <td>{count.format(lot.received_base_qty)}</td>
                    </tr>
                  ))}
                </WorkflowTable>
              </WarehousePanel>
              <WarehousePanel title="Hand-off signatures">
                <InventoryEmptyState
                  compact
                  title="No signatures available"
                  description="Dispatch, driver and store hand-off evidence is not yet available."
                />
              </WarehousePanel>
            </>
          )}
        </div>
      </div>
    </WarehouseWorkspace>
  );
}
