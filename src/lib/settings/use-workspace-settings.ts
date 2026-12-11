"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type SetStateAction } from "react";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { useAuthStore } from "@/stores/use-auth-store";

const base = "/admin/settings";

type Parameters = Record<string, string | number | undefined>;
export function useWorkspaceSettingsQuery<T>(
  path: string,
  params?: Parameters,
) {
  const userId = useAuthStore((state) => state.user?.id);
  const queryKey = ["workspace-settings", userId, path, params] as const;
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) =>
      apiClient.get<T>(`${base}/${path}`, { params, signal }),
    enabled: Boolean(userId),
    staleTime: 15_000,
    retry: false,
  });
  return { ...query, queryKey };
}

export interface BrandTokens {
  source: string;
  palette: Array<{ name: string; hex: string }>;
  typography: Array<{
    family: string;
    role: string;
    style: "display" | "body" | "overline";
    sample: string;
  }>;
  app: {
    name: string;
    iconSpec: string;
    splashTagline: string;
    splashNote: string;
    /** 1024 px app icon (Figma character mark), from the brand bucket; null until seeded. */
    iconUrl: string | null;
  };
}

export interface GeneralMeta {
  gstin: string | null;
  gstState: string | null;
  activeStores: number;
  storesOverridingHours: number;
  lastCall: string | null;
}

export interface PaymentsMeta {
  mix: Array<{ method: string; label: string; count: number; pct: number }>;
  refundsToday: { count: number; amountPaise: number };
  razorpayWebhook: {
    lastEventType: string | null;
    lastEventAt: string | null;
    events24h: number;
    deliveredPct: number | null;
  };
}

export interface WorkspaceSetting<T, M = unknown> {
  value: T;
  revision: number;
  updated_at: string;
  assets?: { navy: string | null; white: string | null };
  tokens?: BrandTokens;
  meta?: M;
}

export function useWorkspaceSettingsForm<T, M = unknown>(
  section: "general" | "brand" | "payments",
  empty: T,
) {
  const query = useWorkspaceSettingsQuery<WorkspaceSetting<T, M>>(section);
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Pick<
    WorkspaceSetting<T>,
    "value" | "revision"
  > | null>(null);
  const value = draft?.value ?? query.data?.value ?? empty;
  const save = useMutation({
    mutationFn: (input: Pick<WorkspaceSetting<T>, "value" | "revision">) =>
      apiClient.patch<WorkspaceSetting<T, M>>(`${base}/${section}`, input),
    onError(error) {
      if (error instanceof ApiClientError && error.statusCode === 409) {
        void queryClient.invalidateQueries({
          queryKey: query.queryKey,
          exact: true,
        });
      }
    },
    onSuccess(record) {
      queryClient.setQueryData(query.queryKey, record);
      setDraft(null);
      void queryClient.invalidateQueries({ queryKey: ["workspace-settings"] });
    },
  });
  function change(next: SetStateAction<T>) {
    const loaded = query.data;
    if (!loaded) return;
    setDraft((previous) => ({
      revision: previous?.revision ?? loaded.revision,
      value:
        typeof next === "function"
          ? (next as (previous: T) => T)(previous?.value ?? loaded.value)
          : next,
    }));
  }

  return {
    query,
    value,
    draft,
    change,
    save,
    discard() {
      save.reset();
      setDraft(null);
    },
  };
}
