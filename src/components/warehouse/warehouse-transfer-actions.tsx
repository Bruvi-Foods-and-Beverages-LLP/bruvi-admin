"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useWarehouseCommand } from "@/lib/warehouse/use-warehouse";
import type { TransferDetail } from "@/lib/warehouse/workflow-types";
import { useAuthStore } from "@/stores/use-auth-store";
import { WarehousePanel } from "./warehouse-workspace";

const pickActions = {
  to_pick: { action: "pick", label: "Reserve lots and start picking" },
  picking: { action: "pack", label: "Mark packed" },
  packed: { action: "dispatch", label: "Dispatch to store" },
};

const quantityFormat = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 6,
});

export function WarehouseTransferActions({
  transfer,
  siteId,
}: {
  transfer: TransferDetail;
  siteId?: string;
}) {
  const role = useAuthStore((state) => state.user?.role);
  const canFulfill =
    role === "ADMIN" || role === "SUPER_ADMIN" || role === "WAREHOUSE";
  const canReceive = role === "ADMIN" || role === "SUPER_ADMIN";
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const command = useWarehouseCommand(
    `transfers/${transfer.id}/actions`,
    siteId,
  );
  const requested = transfer.inventory_status === "requested";
  const receiving = ["in_transit", "partially_received"].includes(
    transfer.inventory_status,
  );
  if ((!requested || !canFulfill) && (!receiving || !canReceive)) return null;

  const next = pickActions[transfer.pick_status];
  const openBatches = transfer.allocations.filter(
    (batch) => Number(batch.remaining_base_qty) > 0,
  );
  const lines = openBatches
    .filter((batch) => Number(quantities[batch.id]) > 0)
    .map((batch) => ({
      allocation_id: batch.id,
      quantity: quantities[batch.id],
    }));

  function receive(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (command.isPending || !lines.length || lines.length > 500) return;
    command.mutate(
      { action: "receive", lines },
      { onSuccess: () => setQuantities({}) },
    );
  }

  return (
    <WarehousePanel title={requested ? "Fulfillment" : "Store delivery"}>
      <div className="space-y-3 px-5 pb-4">
        {requested ? (
          <div className="flex flex-wrap gap-2">
            <Button
              size="compact"
              disabled={command.isPending}
              onClick={() => command.mutate({ action: next.action })}
            >
              {command.isPending && command.variables?.action === next.action
                ? "Updating…"
                : next.label}
            </Button>
            <Button
              size="compact"
              variant="workspace"
              disabled={command.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    "Cancel this transfer and release any reserved lots?",
                  )
                ) {
                  command.mutate({ action: "cancel" });
                }
              }}
            >
              Cancel transfer
            </Button>
          </div>
        ) : openBatches.length ? (
          <form className="space-y-3" onSubmit={receive}>
            <p className="text-xs text-text-muted">
              Enter the quantities the store accepted for each lot. Any
              remaining quantity stays in transit.
            </p>
            {openBatches.map((batch) => {
              const whole = ["PIECE", "PCS", "SET"].includes(
                batch.base_unit.toUpperCase(),
              );
              return (
                <label
                  key={batch.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span>
                    <strong>{batch.lot_code}</strong> · {batch.item_name}
                    <span className="block text-xs text-text-muted">
                      {quantityFormat.format(Number(batch.remaining_base_qty))}{" "}
                      {batch.base_unit} in transit · from {batch.bin_code}
                    </span>
                  </span>
                  <input
                    aria-label={`Received for ${batch.lot_code} from ${batch.bin_code}`}
                    className="h-9 w-28 rounded-[12px] border border-border-input bg-white px-3"
                    type="number"
                    min="0"
                    max={batch.remaining_base_qty}
                    step={whole ? "1" : "0.000001"}
                    value={quantities[batch.id] ?? ""}
                    placeholder="0"
                    disabled={command.isPending}
                    onChange={(event) => {
                      const value = event.target.value;
                      setQuantities((current) => ({
                        ...current,
                        [batch.id]: value,
                      }));
                    }}
                  />
                </label>
              );
            })}
            {lines.length > 500 && (
              <p role="alert" className="text-sm text-error">
                Record up to 500 lot lines per receipt.
              </p>
            )}
            <Button
              type="submit"
              size="compact"
              disabled={
                !lines.length || lines.length > 500 || command.isPending
              }
            >
              {command.isPending ? "Posting…" : "Record store receipt"}
            </Button>
          </form>
        ) : (
          <p className="text-sm text-text-muted">
            No dispatched lot quantities are available to receive.
          </p>
        )}
        {command.error && (
          <p role="alert" className="text-sm text-error">
            {command.error.message}
          </p>
        )}
      </div>
    </WarehousePanel>
  );
}
