export interface WarehousePage<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export type PurchaseStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "sent"
  | "in_transit"
  | "partially_received"
  | "received"
  | "closed"
  | "rejected"
  | "cancelled";

export interface PurchaseOrder {
  id: string;
  po_number: string;
  supplier_id: string;
  supplier_name: string;
  status: PurchaseStatus;
  currency_code: string;
  created_at: string;
  expected_on: string | null;
  item_names?: string | null;
  total_minor?: number | null;
  ordered_qty?: number | null;
  received_qty?: number | null;
  purchase_unit?: string | null;
}

export interface PurchasePage extends WarehousePage<PurchaseOrder> {
  matching_total: number;
  status_counts: Partial<Record<PurchaseStatus, number>>;
}

export interface PurchaseDetail extends PurchaseOrder {
  notes: string | null;
  payment_terms: string | null;
  lines: Array<{
    id: string;
    sku: string;
    item_name: string;
    purchase_unit: string;
    ordered_purchase_qty: number;
    base_units_per_purchase_unit: number;
    received_base_qty: number;
    unit_price_minor: number;
    tax_minor: number;
  }>;
  receipts: Array<
    Pick<ReceiptRecord, "id" | "grn_number" | "status" | "received_at">
  >;
  activity: Array<{ id: string; event_type: string; occurred_at: string }>;
}

export interface SupplierRecord {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
  lead_time_days: number | null;
}

export interface SupplierDetail extends SupplierRecord {
  contact_name: string | null;
  contact_email: string | null;
  payment_terms: string | null;
  tax_registration: string | null;
  country_code: string | null;
  items: Array<{
    id: string;
    item_name: string;
    sku: string;
    supplier_sku: string;
    purchase_unit: string;
    minimum_purchase_qty: number | null;
    catalog_price_minor: number | null;
    currency_code: string;
  }>;
  documents: Array<{
    id: string;
    document_type: string;
    document_number: string | null;
    expires_on: string | null;
  }>;
  open_orders: Array<
    Pick<PurchaseOrder, "id" | "po_number" | "status" | "expected_on">
  >;
  deliveries: Array<
    Pick<
      ReceiptRecord,
      "id" | "grn_number" | "po_number" | "received_at" | "status"
    >
  >;
}

export interface ReceiptRecord {
  id: string;
  grn_number: string;
  purchase_order_id: string;
  po_number: string;
  supplier_name: string;
  status: "draft" | "posted" | "cancelled";
  received_at: string;
  posted_at: string | null;
}

export interface ReceiptDetail extends ReceiptRecord {
  supplier_id: string;
  received_by_name: string | null;
  lines: Array<{
    id: string;
    lot_id: string;
    lot_code: string;
    item_name: string;
    base_unit: string;
    ordered_qty: number;
    purchase_unit: string;
    pack_size: number;
    remaining_order_qty: number;
    received_base_qty: number;
    accepted_base_qty: number;
    rejected_base_qty: number;
    rejection_reason: string | null;
    manufactured_on: string | null;
    expires_on: string | null;
    bins: string | null;
    putaway_bin_id?: string | null;
    inspections: Array<{
      check_code: string;
      result: "pass" | "fail" | "not_applicable";
      temperature_c: number | null;
      notes: string | null;
      inspected_at: string;
    }>;
  }>;
  invoice_matches: Array<{
    invoice_number: string;
    issued_on: string;
    status: string;
    currency_code: string;
    invoice_net_minor: number | null;
    order_net_minor: number | null;
    matched_net_minor: number | null;
  }>;
}

export interface TransferRecord {
  id: string;
  inventory_status: string;
  pick_status: "to_pick" | "picking" | "packed";
  destination_id: string;
  destination_code: string;
  destination_name: string;
  vehicle_reference: string | null;
  eta_at: string | null;
}

export interface TransferDetail extends TransferRecord {
  driver_name: string | null;
  created_at: string;
  lines: Array<{
    ingredient_id: string;
    item_name: string;
    base_unit: string;
    requested_base_qty: number;
    received_base_qty: number;
  }>;
  allocations: Array<{
    id: string;
    lot_id: string;
    lot_code: string;
    bin_code: string;
    allocated_base_qty: number;
    item_name: string;
    base_unit: string;
    dispatched_base_qty: number;
    received_base_qty: number;
    remaining_base_qty: string;
    released_at: string | null;
  }>;
}

export interface LotRecord {
  id: string;
  lot_code: string;
  sku: string;
  item_name: string;
  base_unit: string;
  supplier_name: string;
  manufactured_on: string | null;
  expires_on: string | null;
  status: "active" | "quarantined" | "recalled";
}

export interface LotDetail extends LotRecord {
  stock: Array<{
    bin_id: string;
    bin_code: string;
    on_hand_base_qty: number;
    available_base_qty: number;
    reserved_base_qty: number;
  }>;
  receipts: Array<{
    id: string;
    grn_number: string;
    status: string;
    accepted_base_qty: number;
  }>;
  outbound_allocations: Array<{
    transfer_id: string;
    destination_name: string;
    inventory_status: string;
    pick_status: string;
    allocated_base_qty: number;
    released_at: string | null;
  }>;
  inspection_summary: {
    passed: number;
    failed: number;
    last_inspected_at: string | null;
  };
}
