import { InventoryEmptyState } from "@/components/inventory/inventory-query-state";

export type WarehouseReadState =
  "loading" | "error" | "unavailable" | "no-depots" | "access-denied";

export function WarehouseReadNotice({
  state,
  retry,
  compact = false,
}: {
  state: WarehouseReadState;
  retry?: () => void;
  compact?: boolean;
}) {
  if (state === "loading") {
    return (
      <div
        className="px-5 py-7"
        role="status"
        aria-label="Loading warehouse data"
      >
        <div className="h-4 w-40 rounded bg-background-subtle animate-pulse" />
      </div>
    );
  }

  if (state === "error") {
    return (
      <div role="alert">
        <InventoryEmptyState
          compact={compact}
          icon="warehouse"
          title="Unable to load warehouse data"
          description="The warehouse request failed. Try loading it again."
          actionLabel={retry ? "Retry" : undefined}
          onAction={retry}
        />
      </div>
    );
  }

  if (state === "access-denied") {
    return (
      <InventoryEmptyState
        compact={compact}
        icon="warehouse"
        title="Warehouse access required"
        description="Your account does not have permission to view warehouse data."
      />
    );
  }

  return (
    <InventoryEmptyState
      compact={compact}
      icon="warehouse"
      title={
        state === "unavailable"
          ? "Warehouse unavailable"
          : "No warehouse sites available"
      }
      description={
        state === "unavailable"
          ? "Select a warehouse you can access."
          : "A warehouse appears here after it is configured and assigned to your account."
      }
    />
  );
}
