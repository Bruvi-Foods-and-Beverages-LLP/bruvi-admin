"use client";

import * as React from "react";
import { apiClient } from "./client";

export interface StaffCatalogApp {
  appKey: "STAFF_APP" | "POS" | "KDS" | "WAREHOUSE_APP" | "HQ_ADMIN";
  label: string;
  subtitle: string;
  defaultScope: string;
  /** An admin icon name, e.g. "phone". */
  icon: string;
  hqOnly: boolean;
}

export interface LabourPolicy {
  maxWeeklyHours: number;
  minRestHours: number;
  shortNoticeHours: number;
  shortNoticeBonusPaise: number;
  clockInEarlyMinutes: number;
}

export interface StaffCatalog {
  apps: StaffCatalogApp[];
  policy: LabourPolicy;
}

export const StaffCatalogApi = {
  get() {
    return apiClient.get<StaffCatalog>("/v1/admin/staff-catalog");
  },
  updatePolicy(patch: Partial<LabourPolicy>) {
    return apiClient.patch<LabourPolicy>("/v1/admin/staff-catalog/policy", patch);
  },
};

let cached: Promise<StaffCatalog> | null = null;

/** Loads the catalog once per page load; a failure is retried on the next use. */
export function loadStaffCatalog(): Promise<StaffCatalog> {
  cached ??= StaffCatalogApi.get().catch((error) => {
    cached = null;
    throw error;
  });
  return cached;
}

/** Drops the cached copy, e.g. after the rules were changed. */
export function refreshStaffCatalog() {
  cached = null;
}

/**
 * The apps and scheduling rules from the backend (`staff_app_catalog`, `staff_labour_policy`).
 * Null until loaded: callers show nothing rather than guess a rule.
 */
export function useStaffCatalog(): StaffCatalog | null {
  const [catalog, setCatalog] = React.useState<StaffCatalog | null>(null);
  React.useEffect(() => {
    let live = true;
    loadStaffCatalog()
      .then((value) => {
        if (live) setCatalog(value);
      })
      .catch(() => {
        // Screens still work; labels fall back to the app key.
      });
    return () => {
      live = false;
    };
  }, []);
  return catalog;
}

/** "Staff app" for "STAFF_APP"; the key itself until the catalog has loaded. */
export function appLabel(catalog: StaffCatalog | null, key: string): string {
  return catalog?.apps.find((a) => a.appKey === key)?.label ?? key;
}
