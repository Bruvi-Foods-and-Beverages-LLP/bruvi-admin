import type { LowStockAlertItem, UpcomingDeliveryItem, WasteReasonSummary } from "@/types/inventory";

export interface InventoryOverview {
  storeCount: number;
  initializedBalances: number;
  storeValue: number;
  warehouseCount: number;
  warehouseValue: number;
  belowPar: number;
  affectedStores: number;
  outCount: number;
  uncounted: number;
  wasteValue: number;
  accuracy: number | null;
  countedAt: string | null;
  hasUsage: boolean;
  columns: { id: string; name: string; unit: string }[];
  matrix: { id: string; name: string; cells: InventoryCoverageCell[] }[];
  requestedTransfers: number;
  deliveries: (UpcomingDeliveryItem & { etaAt: string | null })[];
  waste: Omit<WasteReasonSummary, "colorClass">[];
}

export interface InventoryCoverageCell {
  id: string;
  onHand: number | null;
  days: number | null;
  out: boolean;
}

export interface ReorderPolicy {
  id: string; title: string; subtitle: string; enabled: boolean; editable: boolean;
  enabledStores: number; storeCount: number;
}
export interface InventoryAlerts {
  alerts: (Omit<LowStockAlertItem, "coverLabel"> & {
    locationId: string;
    coverDays: number | null;
    incomingEta: string | null;
  })[];
  menu: {
    id: string;
    productName: string;
    storeName: string;
    ingredients: string[];
    severity: "low" | "out";
    hidden: boolean;
    imageUrl: string | null;
  }[];
  rules: ReorderPolicy[];
  actionable: number; total: number; canApply: boolean;
}
