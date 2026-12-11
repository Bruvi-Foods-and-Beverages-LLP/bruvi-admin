"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { TableEmptyRow } from "@/components/feedback/empty-state";
import { InventoryEmptyState } from "@/components/inventory/inventory-query-state";
import { WarehouseDepotPicker } from "./warehouse-depot-picker";
import {
  WarehouseModuleHeader,
  WarehouseTabBar,
} from "./warehouse-header-and-tabs";
import {
  WarehouseReadNotice,
  type WarehouseReadState,
} from "./warehouse-read-state";
import {
  warehouseAccessDenied,
  warehouseHref,
  warehouseUnavailable,
  type WarehouseSite,
} from "@/lib/warehouse/use-warehouse";
import type { WarehouseSectionTab } from "@/types/warehouse";

interface ReadQuery {
  isPending: boolean;
  error: Error | null;
  refetch: () => unknown;
}

interface ReadContext {
  sites: WarehouseSite[];
  site: WarehouseSite | undefined;
  sitesQuery: ReadQuery;
  query: ReadQuery;
  unavailable: boolean;
}

export function workspaceState(
  context: ReadContext,
): WarehouseReadState | null {
  const error = context.sitesQuery.error ?? context.query.error;
  if (context.sitesQuery.isPending) return "loading";
  if (warehouseAccessDenied(error)) return "access-denied";
  if (context.unavailable || warehouseUnavailable(error)) return "unavailable";
  if (error) return "error";
  if (!context.site) return "no-depots";
  if (context.query.isPending) return "loading";
  return null;
}

export function WarehouseWorkspace({
  context,
  tab,
  title,
  path,
  actions,
  children,
}: {
  context: ReadContext;
  tab: WarehouseSectionTab;
  title: string;
  path: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <WarehouseModuleHeader
        breadcrumb={`Warehouse / ${tab.replaceAll("-", " ")}`}
        title={title}
        actions={
          <>
            <WarehouseDepotPicker
              sites={context.sites}
              site={context.site}
              unavailable={context.unavailable}
              path={path}
            />
            {actions}
          </>
        }
      />
      <WarehouseTabBar active={tab} locationId={context.site?.id} />
      {children}
    </div>
  );
}

export function WorkflowNotice({
  context,
  label = "record",
  back,
}: {
  context: ReadContext;
  label?: string;
  back?: string;
}) {
  const state = workspaceState(context);
  if (!state) return null;
  const retry = () =>
    void (context.sitesQuery.error
      ? context.sitesQuery.refetch()
      : context.query.refetch());
  if (state === "unavailable" && back && context.site) {
    return (
      <InventoryEmptyState
        title={`${label} unavailable`}
        description="The record could not be found at this depot."
        actionLabel="Back to list"
        actionHref={warehouseHref(back, context.site.id)}
      />
    );
  }
  return <WarehouseReadNotice state={state} retry={retry} />;
}

export const workflowLabel = (value: string) => {
  const labels: Record<string, string> = {
    pending_approval: "Awaiting approval",
    in_transit: "In transit",
    to_pick: "To pick",
    partially_received: "Partially received",
    pending_match: "Pending match",
  };
  return (
    labels[value] ??
    value.replace(/[_\.]/g, " ").replace(/^./, (char) => char.toUpperCase())
  );
};

export function WorkflowStatus({ value }: { value: string }) {
  const positive = [
    "active",
    "closed",
    "received",
    "posted",
    "matched",
    "resolved",
    "pass",
    "packed",
  ];
  const problem = [
    "held",
    "quarantined",
    "recalled",
    "failed",
    "rejected",
    "expired",
  ];
  const pending = [
    "pending_approval",
    "partially_received",
    "picking",
    "pending_match",
  ];
  const tone = positive.includes(value)
    ? "bg-success-surface text-success"
    : problem.includes(value)
      ? "bg-error-surface text-error"
      : pending.includes(value)
        ? "bg-warning-surface text-warning"
        : value === "sent" || value === "in_transit"
          ? "bg-info-surface text-info"
          : "bg-background-subtle text-text-secondary";
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${tone}`}
    >
      {workflowLabel(value)}
    </span>
  );
}

export const count = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 3,
});
export function workflowDate(
  value: string | null | undefined,
  timeZone = "Asia/Kolkata",
  withTime = false,
) {
  if (!value) return "—";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T00:00:00Z` : value);
  if (isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: dateOnly ? "UTC" : timeZone,
    ...(withTime && !dateOnly ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(date);
}

export function workflowMoney(
  minor: number | null | undefined,
  currency = "INR",
) {
  return minor == null
    ? "—"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
        minimumFractionDigits: 0,
      }).format(minor / 100);
}

export function WarehouseRecordLink({
  path,
  siteId,
  children,
}: {
  path: string;
  siteId?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={warehouseHref(path, siteId)}
      className="font-bold text-primary hover:underline underline-offset-2"
    >
      {children}
    </Link>
  );
}

export function WarehousePanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Card className="overflow-hidden rounded-[16px] shadow-none">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 className="text-[16px] font-extrabold text-text">{title}</h2>
        {subtitle && (
          <span className="text-[12px] text-text-muted">{subtitle}</span>
        )}
      </div>
      {children}
    </Card>
  );
}

export function WorkflowTable({
  columns,
  children,
  empty,
  notice,
}: {
  columns: string[];
  children?: ReactNode;
  empty?: string;
  notice?: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-left text-[13px]">
        <thead>
          <tr className="h-9 border-y border-border bg-background-subtle text-[11px] font-bold uppercase tracking-wide text-text-muted">
            {columns.map((column) => (
              <th
                className="px-3 first:pl-5 last:pr-5"
                scope="col"
                key={column}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border [&>tr>td]:px-3 [&>tr>td]:py-3 [&>tr>td:first-child]:pl-5 [&>tr>td:last-child]:pr-5">
          {children}
          {notice && (
            <tr>
              <td colSpan={columns.length}>{notice}</td>
            </tr>
          )}
          {empty && (
            <TableEmptyRow
              colSpan={columns.length}
              title={empty}
              description="Records will appear here when available."
            />
          )}
        </tbody>
      </table>
    </div>
  );
}

export function WorkflowPagination({
  page,
  limit,
  total,
  onPage,
}: {
  page: number;
  limit: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background-subtle px-5 py-3 text-[12px] text-text-muted">
      <span>
        {start > total
          ? "No results on this page"
          : `${start}–${end} of ${total}`}
      </span>
      <div className="flex gap-4">
        {page > 1 && (
          <button
            onClick={() => onPage(page - 1)}
            className="font-bold text-primary"
          >
            ← Previous
          </button>
        )}
        {end < total && (
          <button
            onClick={() => onPage(page + 1)}
            className="font-bold text-primary"
          >
            Next →
          </button>
        )}
      </div>
    </div>
  );
}

export function WorkflowFields({
  entries,
}: {
  entries: Array<[string, ReactNode]>;
}) {
  return (
    <dl className="grid grid-cols-1 gap-0 px-5 pb-3 text-[13px] sm:grid-cols-2 xl:grid-cols-1">
      {entries.map(([label, value]) => (
        <div
          key={label}
          className="flex justify-between gap-3 border-t border-border py-2.5"
        >
          <dt className="text-text-muted">{label}</dt>
          <dd className="text-right font-bold">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
