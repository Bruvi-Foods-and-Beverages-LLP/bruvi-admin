"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useAppStore } from "@/stores/use-app-store";
import { useAuthStore } from "@/stores/use-auth-store";
import type {
  AddonAttachRow,
  ChannelMixMonth,
  CohortRetentionRow,
  DailySalesPoint,
  DrinkMixTile,
  LtvChannelRow,
  OrderFrequencyBin,
  ProductContributionRow,
  RfmSegmentCell,
  StoreAnalyticsRow,
  StoreProfitabilityRow,
  TopTrendProduct,
  WeeklyCustomerOrders,
} from "@/types/analytics";

export type AnalyticsRange = 7 | 30 | 90;

export interface AnalyticsOutlet {
  id: string;
  code: string;
  name: string;
  city: string;
}

export interface BusinessAnalyticsPayload {
  kpis: {
    netSalesInr: number;
    prevNetSalesInr?: number;
    netSalesLakh: number;
    netSalesDeltaPct: number | null;
    orders: number;
    prevOrders?: number;
    ordersDeltaPct: number | null;
    aovInr: number;
    prevAovInr?: number;
    aovDeltaPct?: number | null;
    appSharePct?: number;
    prevAppSharePct?: number | null;
    appShareDeltaPts?: number | null;
    discountsInr: number;
    refundsInr: number;
    activeStores: number;
  };
  dailySales: Array<DailySalesPoint & { orders: number }>;
  channelMix: ChannelMixMonth[];
  topStores: Array<{
    id: string;
    name: string;
    code: string;
    netSalesLakh: number;
    orders: number;
  }>;
}

export interface StoresAnalyticsPayload {
  stores: StoreAnalyticsRow[];
}

export interface ProductsAnalyticsPayload {
  totalRevenueInr: number;
  drinkMix: Array<DrinkMixTile & { units: number }>;
  addons: AddonAttachRow[];
  topTrends: TopTrendProduct[];
}

export interface CustomersAnalyticsPayload {
  kpis: {
    totalCustomers: number;
    repeatRatePct: number;
    avgOrders: number;
    avgLtvInr: number;
  };
  weeklyOrders: WeeklyCustomerOrders[];
  frequencyBins: OrderFrequencyBin[];
  ltvByChannel: LtvChannelRow[];
  rfmSegments: RfmSegmentCell[];
}

export interface CohortsAnalyticsPayload {
  cohorts: CohortRetentionRow[];
}

export interface ContributionAnalyticsPayload {
  items: ProductContributionRow[];
}

export interface ProfitabilityAnalyticsPayload {
  stores: StoreProfitabilityRow[];
}

export function useAnalyticsOutlets() {
  const user = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["analytics", user, "outlets"],
    enabled: !!user,
    staleTime: 60_000,
    queryFn: ({ signal }) =>
      apiClient.get<{ items: AnalyticsOutlet[] }>("/admin/analytics/outlets", { signal }),
  });
}

export function useAnalytics<T>(
  endpoint: string,
  params: Record<string, string | number | undefined> = {},
  enabled = true,
) {
  const user = useAuthStore((s) => s.user?.id);
  const activeStoreId = useAppStore((s) => s.activeStoreId);
  const outletId =
    params.outlet_id ??
    (activeStoreId && activeStoreId !== "all" ? activeStoreId : undefined);

  const queryParams = { ...params, outlet_id: outletId };

  return useQuery({
    queryKey: ["analytics", user, endpoint, queryParams],
    enabled: enabled && !!user,
    staleTime: 30_000,
    retry: false,
    queryFn: ({ signal }) =>
      apiClient.get<T>(`/admin/analytics/${endpoint}`, {
        params: queryParams,
        signal,
      }),
  });
}

export function formatInrCompact(inr: number): string {
  const abs = Math.abs(inr);
  const sign = inr < 0 ? "-" : "";
  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(1)} L`;
  }
  if (abs >= 1_000) {
    const k = abs / 1_000;
    return `${sign}₹${Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)}K`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

export function formatInrCompactFromLakh(lakh: number): string {
  return formatInrCompact(lakh * 100_000);
}

export function downloadAnalyticsCsv(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    const safe =
      typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? "'" + v : String(v);
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const blob = new Blob(
    ["\uFEFF", rows.map((r) => r.map(cell).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8;" },
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
