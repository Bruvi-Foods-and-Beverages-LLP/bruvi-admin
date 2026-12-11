"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useAuthStore } from "@/stores/use-auth-store";

export function useInventory<T>(path: string, enabled = true, refreshInterval?: number) {
  const user = useAuthStore(state => state.user);
  return useQuery({
    queryKey: ["inventory", user?.id, path],
    queryFn: ({ signal }) => apiClient.get<T>(`/admin/inventory/${path}`, { signal }),
    enabled: enabled && !!user,
    staleTime: 15_000,
    ...(refreshInterval ? { refetchInterval: refreshInterval, refetchOnWindowFocus: true } : {}),
    retry: false,
  });
}

export function useRefreshInventory() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: ["inventory"] });
}

export function downloadInventoryCsv(name: string, rows: (string | number)[][]) {
  function cell(value: string | number) {
    const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? "'" + value : String(value);
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  const blob = new Blob(["\uFEFF", rows.map(row => row.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
