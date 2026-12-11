"use client";

import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { useAuthStore } from "@/stores/use-auth-store";

export interface WarehouseSite {
  id: string;
  code: string;
  name: string;
  time_zone: string;
}

export interface WarehouseAppointment {
  id: string;
  dock_code: string;
  purchase_order_id: string | null;
  transfer_id: string | null;
  reference: string | null;
  party_name: string | null;
  starts_at: string;
  vehicle_reference: string | null;
  status: "scheduled" | "arrived" | "completed";
  transfer_status: string | null;
  pick_status: string | null;
}

export interface WarehouseDashboard {
  site: WarehouseSite;
  as_of: string;
  local_date: string;
  stock_skus: number;
  expiring_lots: number;
  low_stock_skus: number;
  catalog_value_minor: number | null;
  open_purchase_orders: number;
  pending_receipts: number;
  pending_transfers: number;
  dock_appointments: WarehouseAppointment[];
  zones: Array<{
    id: string;
    code: string;
    name: string;
    storage_class: string;
    configured_pallet_positions: number | null;
    min_temperature_c: number | null;
    max_temperature_c: number | null;
    temperature_c: number | null;
    temperature_recorded_at: string | null;
  }>;
}

export interface WarehouseStockPage {
  items: Array<{
    sku: string;
    item_name: string;
    lot_id: string;
    lot_code: string;
    bin_id: string;
    bin_code: string;
    zone_code: string;
    supplier_name: string;
    base_unit: string;
    on_hand_base_qty: number;
    reserved_base_qty: number;
    available_base_qty: number;
    catalog_unit_cost_minor: number | null;
    catalog_value_minor: number | null;
    expires_on: string | null;
    display_status:
      | "in_stock"
      | "low"
      | "expiring"
      | "reorder"
      | "expired"
      | "quarantined"
      | "recalled";
  }>;
  total: number;
  page: number;
  limit: number;
  sku_count: number;
  zones: Array<{ id: string; code: string; name: string }>;
  suppliers: Array<{ id: string; name: string }>;
}

type QueryParams = Record<string, string | number | boolean | undefined>;

function useWarehouseRead<T>(
  resource: string,
  params: QueryParams,
  enabled = true,
  keepDepotData = false,
) {
  const userId = useAuthStore((state) => state.user?.id);
  return useQuery({
    queryKey: ["warehouse", userId, resource, params],
    queryFn: ({ signal }) =>
      apiClient.get<T>(`/admin/warehouse/${resource}`, { params, signal }),
    enabled: enabled && Boolean(userId),
    staleTime: 15_000,
    retry: false,
    placeholderData: keepDepotData
      ? (previous, query) => {
          const previousParams = query?.queryKey[3] as QueryParams | undefined;
          return userId &&
            query?.queryKey[1] === userId &&
            params.location_id &&
            previousParams?.location_id === params.location_id
            ? previous
            : undefined;
        }
      : undefined,
  });
}

export function useWarehouseDepot(locationId?: string) {
  const sitesQuery = useWarehouseRead<{ items: WarehouseSite[] }>("sites", {});
  const sites = sitesQuery.data?.items ?? [];
  const site = locationId
    ? sites.find((entry) => entry.id === locationId.toLowerCase())
    : sites[0];
  return {
    sitesQuery,
    sites,
    site,
    unavailable: Boolean(locationId && sitesQuery.isSuccess && !site),
  };
}

export function useWarehouseDashboard(site?: WarehouseSite) {
  return useWarehouseRead<WarehouseDashboard>(
    "overview",
    { location_id: site?.id },
    Boolean(site),
  );
}

export function useWarehouseStock(
  site: WarehouseSite | undefined,
  filters: QueryParams,
) {
  return useWarehouseRead<WarehouseStockPage>(
    "stock",
    { ...filters, location_id: site?.id },
    Boolean(site),
    true,
  );
}

export function warehouseUnavailable(error: Error | null) {
  return error instanceof ApiClientError && error.statusCode === 404;
}

export function warehouseAccessDenied(error: Error | null) {
  return error instanceof ApiClientError && error.statusCode === 403;
}

export function warehouseHref(path: string, locationId?: string) {
  return locationId
    ? `${path}${path.includes("?") ? "&" : "?"}location_id=${encodeURIComponent(locationId)}`
    : path;
}

export type WarehouseResource =
  "receipts" | "purchase-orders" | "suppliers" | "transfers" | "lots";

const warehouseRecordId =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useWarehouseResource<T>(
  resource: WarehouseResource,
  locationId?: string,
  filters: QueryParams = {},
) {
  const depot = useWarehouseDepot(locationId);
  const query = useWarehouseRead<T>(
    resource,
    { ...filters, location_id: depot.site?.id },
    Boolean(depot.site),
  );
  return { ...depot, query };
}

export function useWarehouseRecord<T>(
  resource: WarehouseResource,
  locationId?: string,
  recordId?: string,
) {
  const depot = useWarehouseDepot(locationId);
  const validId = Boolean(recordId && warehouseRecordId.test(recordId));
  const query = useWarehouseRead<T>(
    `${resource}/${encodeURIComponent(recordId ?? "")}`,
    { location_id: depot.site?.id },
    Boolean(depot.site && validId),
  );
  return {
    ...depot,
    query,
    unavailable: depot.unavailable || Boolean(recordId && !validId),
  };
}

export function useWarehouseReceivingBins(
  site?: WarehouseSite,
  enabled = true,
) {
  return useWarehouseRead<{
    items: Array<{
      id: string;
      code: string;
      zone_name: string;
      storage_class: string;
    }>;
  }>("receiving-options", { location_id: site?.id }, Boolean(site) && enabled);
}

export function useWarehouseCommand<TResult>(
  resource: string,
  locationId?: string,
) {
  const queryClient = useQueryClient();
  const request = useRef<{ payload: string; id: string } | null>(null);
  return useMutation({
    mutationFn: (input: Record<string, unknown>) => {
      if (!locationId) throw new Error("Select a warehouse depot.");
      const payload = JSON.stringify({ resource, locationId, input });
      if (request.current?.payload !== payload) {
        request.current = { payload, id: crypto.randomUUID() };
      }
      return apiClient.post<TResult>(`/admin/warehouse/${resource}`, {
        ...input,
        location_id: locationId,
        request_id: request.current.id,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["warehouse"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory"] }),
      ]);
      request.current = null;
    },
  });
}

export const isPurchaseReceivable = (status: string) =>
  ["sent", "in_transit", "partially_received"].includes(status);
