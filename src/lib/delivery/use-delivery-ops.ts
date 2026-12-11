"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useAuthStore } from "@/stores/use-auth-store";

export interface DeliveryDailyEcon {
  day: string;
  delivered: number;
  failed: number;
  avgFeeInr: number;
  avgMinutes: number;
}

export interface DeliveryStoreRank {
  id: string;
  store: string;
  code: string;
  city: string;
  delivered: number;
  failed: number;
  onTimePct: number | null;
  avgMinutes: number | null;
  avgFeeInr: number | null;
}

export interface FailedDeliveryItem {
  id: string;
  orderId: string;
  orderNumber: string;
  displayCode: string;
  store: string;
  customerName: string;
  riderName: string;
  status: string;
  reason: string;
  amountInr: number;
  at: string;
}

export interface LowRatingItem {
  id: string;
  orderNumber: string;
  store: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface DeliveryOpsSummary {
  dailyEconomics: DeliveryDailyEcon[];
  storeRanking: DeliveryStoreRank[];
  failedDeliveries: FailedDeliveryItem[];
  lowRatings: LowRatingItem[];
}

export function useDeliveryOpsSummary() {
  const user = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["delivery", user, "ops-summary"],
    enabled: !!user,
    staleTime: 30_000,
    retry: false,
    queryFn: ({ signal }) =>
      apiClient.get<DeliveryOpsSummary>("/admin/delivery/ops-summary", { signal }),
  });
}
