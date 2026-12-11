"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useAppStore } from "@/stores/use-app-store";
import { useAuthStore } from "@/stores/use-auth-store";

const base = "/admin/inventory";
interface Location { id: string; kind: "outlet" | "warehouse"; outlet_id: string | null; code: string; name: string }
interface Locations { items: Location[]; permissions: { write: boolean; approve: boolean; transfer: boolean; waste: boolean } }
export interface Balance {
  location_id: string; ingredient_id: string; name: string; sku: string; unit: string;
  on_hand: number; version: number; unit_cost_paise: number; reorder_level: number;
  par_level?: number; ingredient_reorder_level?: number; use_per_day?: number | null; cover_days?: number | null;
  status: "low" | "out" | "ok" | "uninitialized"; updated_at: string | null;
}
export interface Operation {
  id: string; kind: string; status: string; location_id: string; destination_id?: string | null;
  location_name?: string; destination_name?: string | null; created_by: string; actor_name?: string | null;
  created_at: string; updated_at: string; reason: string | null; note: string | null;
  waste_order_id?: string | null; waste_order_number?: string | null;
  history?: {
    action: string; actor_id: string; at: string; status: string; note?: string | null;
    lines?: {ingredient_id: string; quantity: number; before_quantity: number}[];
  }[];
  fulfillment?: {
    pick_status: "to_pick" | "picking" | "packed";
    vehicle_reference: string | null;
    driver_name: string | null;
    eta_at: string | null;
    allocations: {ingredient_id: string; lot: {lot_code: string; expires_on: string | null} | null}[];
  } | null;
  lines: {ingredient_id: string; name: string; unit: string; quantity: number; received_quantity?: number; before_quantity: number; destination_before_quantity?: number | null; unit_cost_paise: number; expected_version: number | null}[];
}
export function money(amount: number) {
  return amount.toLocaleString("en-IN", {maximumFractionDigits: 2});
}
export function isOperationalStock(sku: string) {
  return !sku.trim().toUpperCase().startsWith("QA-");
}

export function useStockLocations(initial?: string, allPermitted = false) {
  const user = useAuthStore(s => s.user?.id);
  const scope = useAppStore(s => s.activeStoreId);
  const [choice, select] = useState(initial);
  const result = useQuery({
    queryKey: ["inventory", user, "locations"], enabled: !!user,
    queryFn: () => apiClient.get<Locations>(base + "/locations"),
  });
  const allLocations = result.data?.items ?? [];
  const outlets = allLocations.filter(l => l.kind === "outlet");
  const scoped = outlets.filter(l => scope === "all" || scope === l.outlet_id || scope === l.id);
  const locations = allPermitted ? outlets : scoped;
  const selected = locations.find(l => l.id === choice || l.outlet_id === choice);
  const fallback = scoped[0] ?? locations[0];
  const location = selected ?? (choice && (scope === "all" || allPermitted) ? undefined : fallback);
  return {allLocations, locations, location, select, scope, permissions: result.data?.permissions, loading: result.isPending, error: result.error, refetchLocations: result.refetch};
}

async function allPages<T>(path: string, params: Record<string, string | undefined>, signal: AbortSignal) {
  const rows: T[] = [];
  for (let page = 1; ; page++) {
    const {items, total} = await apiClient.get<{items:T[]; total:number}>(base + path, {params: {...params, page, limit: 100}, signal});
    rows.push(...items);
    if (!items.length || rows.length >= total) return rows;
  }
}
export function useStock(locationId?: string) {
  const user = useAuthStore(s => s.user?.id);
  return useQuery({queryKey: ["inventory", user, "stock", locationId], enabled: !!user && !!locationId,
    queryFn: ({signal}) => allPages<Balance>("/stock", {location_id: locationId}, signal), staleTime: 0});
}
export function useOperations(kind: string, locationId: string | undefined, enabled: boolean) {
  const user = useAuthStore(s => s.user?.id);
  return useQuery({queryKey: ["inventory", user, "operations", kind, locationId], enabled: !!user && enabled,
    queryFn: ({signal}) => allPages<Operation>("/operations", {kind, location_id: locationId}, signal), staleTime: 0});
}
export function useStockCommand() {
  const client = useQueryClient();
  const last = useRef<{key:string; id:string} | null>(null);
  return useMutation({
    mutationFn: (command: Record<string, unknown>) => {
      const key = JSON.stringify(command);
      if (last.current?.key !== key) last.current = {key, id: crypto.randomUUID()};
      return apiClient.post<{id:string; status:string}>(base + "/commands", {...command, request_id:last.current.id});
    },
    onSuccess: async (result, command) => {
      last.current = null;
      await Promise.all([
        client.invalidateQueries({queryKey: ["inventory"]}),
        (result.status === "pending" || command.action === "approve" || command.action === "reject")
          ? client.invalidateQueries({queryKey: ["admin-inbox"]})
          : Promise.resolve(),
      ]);
    },
  });
}
