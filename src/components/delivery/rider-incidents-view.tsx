"use client";

import * as React from "react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { downloadAnalyticsCsv } from "@/lib/analytics/use-analytics";
import { useDeliveryOpsSummary } from "@/lib/delivery/use-delivery-ops";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import { clockIst, dateIst, shortStore, useDeliveryIncidents } from "@/lib/delivery/fleet-api";

export function RiderIncidentsView() {
  const query = useDeliveryOpsSummary();
  const data = query.data;
  const [exportNotice, setExportNotice] = React.useState(false);

  const handleExport = () => {
    if (!data) return;
    downloadAnalyticsCsv("delivery-incidents-and-ratings.csv", [
      ["Order", "Store", "Customer", "Rider", "Status", "Reason"],
      ...data.failedDeliveries.map((f) => [
        f.orderNumber,
        f.store,
        f.customerName,
        f.riderName,
        f.status,
        f.reason,
      ]),
    ]);
    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 2400);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <DeliveryModuleHeader
        overline="BRUVI DELIVERY · INCIDENTS & RATINGS"
        title="Rider incidents"
        actions={
          <Button
            type="button"
            variant="workspace"
            size="compact"
            disabled={!data?.failedDeliveries.length && !data?.lowRatings.length}
            onClick={handleExport}
          >
            <BruviIcon name="download" size={16} className="mr-1.5" />
            <span>{exportNotice ? "Exported CSV" : "Export"}</span>
          </Button>
        }
      />

      <DeliveryTabBar active="incidents" />

      {!data ? (
        <ModuleQueryBody error={query.error} retry={query.refetch} label="Loading rider incidents" />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 items-start">
          <div className="flex flex-col gap-6">
          <IncidentsCard />
          <Card className="rounded-[16px] shadow-none overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Delivery exceptions ({data.failedDeliveries.length})
              </h2>
              <span className="text-[12px] text-text-muted">Last 14 days</span>
            </div>
            <div className="p-5">
              {data.failedDeliveries.length === 0 ? (
                <ModuleEmptyState
                  compact
                  icon="parcel"
                  title="No open delivery incidents"
                  description="Failed bookings, holds, and returned shipments will appear here."
                />
              ) : (
                <div className="flex flex-col divide-y divide-border">
                  {data.failedDeliveries.map((inc) => (
                    <div key={inc.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[14px] font-bold text-text truncate">
                          {inc.orderNumber} · {inc.store}
                        </p>
                        <p className="text-[12px] text-text-muted truncate">
                          {inc.riderName} · {inc.reason}
                        </p>
                      </div>
                      <span className="rounded-[12px] bg-error-surface px-2.5 py-0.5 text-[12px] font-bold text-error shrink-0">
                        {inc.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
          </div>

          <Card className="rounded-[16px] shadow-none overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Low delivery ratings ({data.lowRatings.length})
              </h2>
              <span className="text-[12px] text-text-muted">≤ 3 stars</span>
            </div>
            <div className="p-5">
              {data.lowRatings.length === 0 ? (
                <ModuleEmptyState
                  compact
                  icon="alert"
                  title="No low ratings"
                  description="Delivery orders rated 3 stars or below will appear here."
                />
              ) : (
                <div className="flex flex-col divide-y divide-border">
                  {data.lowRatings.map((r) => (
                    <div key={r.id} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold text-text">
                          {r.orderNumber} · {r.store}
                        </span>
                        <span className="rounded-[12px] bg-warning-surface px-2 py-0.5 text-[11px] font-bold text-warning">
                          {r.rating} ★
                        </span>
                      </div>
                      <p className="text-[12px] text-text-muted">
                        {r.comment || "No comment left by customer"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

const SEVERITY_TONE = {
  HIGH: "bg-error-surface text-error",
  MEDIUM: "bg-warning-surface text-warning",
  LOW: "bg-info-surface text-info",
} as const;

/** Rider incidents logged by ops (late drops, spills, accidents), newest open first. */
function IncidentsCard() {
  const query = useDeliveryIncidents();
  const data = query.data;
  return (
    <Card className="rounded-[16px] shadow-none overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <h2 className="font-sans text-[16px] font-extrabold text-text">
          Incidents{data ? ` · ${data.summary.open} open` : ""}
        </h2>
        {data && <span className="text-[12px] text-text-muted tnum">{data.summary.resolved} resolved</span>}
      </div>
      <div className="p-5">
        {!data ? (
          query.error ? (
            <p role="alert" className="text-[12px] text-error">{query.error.message}</p>
          ) : (
            <div className="h-24 animate-pulse rounded-[12px] bg-background-subtle" />
          )
        ) : data.items.length === 0 ? (
          <ModuleEmptyState
            compact
            icon="alert"
            title="No rider incidents"
            description="Late drops, spills and accidents logged by ops appear here."
          />
        ) : (
          <div className="flex flex-col divide-y divide-border">
            {data.items.map((inc) => (
              <Link
                key={inc.id}
                href={`/delivery/incidents/${inc.id}`}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 hover:opacity-80"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-text truncate">
                    {inc.code} · {inc.title}
                  </p>
                  <p className="text-[12px] text-text-muted truncate tnum">
                    {[inc.orderRef, inc.store ? shortStore(inc.store) : null, inc.riderName, `${dateIst(inc.openedAt)} ${clockIst(inc.openedAt)}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-[12px] px-2.5 py-0.5 text-[12px] font-bold shrink-0",
                    inc.status === "OPEN" ? SEVERITY_TONE[inc.severity] : "bg-success-surface text-success",
                  )}
                >
                  {inc.status === "OPEN" ? `${inc.severity.charAt(0)}${inc.severity.slice(1).toLowerCase()} · open` : "Resolved"}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
