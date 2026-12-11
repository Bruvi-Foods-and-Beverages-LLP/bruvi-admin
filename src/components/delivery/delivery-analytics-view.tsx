"use client";

import * as React from "react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { KpiCard } from "@/components/ui/kpi-card";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { downloadAnalyticsCsv } from "@/lib/analytics/use-analytics";
import { useDeliveryOpsSummary } from "@/lib/delivery/use-delivery-ops";
import { cn } from "@/lib/utils/cn";

export function DeliveryAnalyticsView() {
  const query = useDeliveryOpsSummary();
  const data = query.data;
  const [exportNotice, setExportNotice] = React.useState(false);

  const totals = React.useMemo(() => {
    const rows = data?.storeRanking ?? [];
    const delivered = rows.reduce((s, r) => s + r.delivered, 0);
    const failed = rows.reduce((s, r) => s + r.failed, 0);
    const timed = rows.filter((r) => r.avgMinutes !== null);
    const avgMin = timed.length
      ? Math.round(timed.reduce((s, r) => s + (r.avgMinutes ?? 0), 0) / timed.length)
      : null;
    const onTimeRows = rows.filter((r) => r.onTimePct !== null);
    const onTimePct = onTimeRows.length
      ? Number((onTimeRows.reduce((s, r) => s + (r.onTimePct ?? 0), 0) / onTimeRows.length).toFixed(1))
      : null;
    return { delivered, failed, avgMin, onTimePct };
  }, [data]);

  const handleExport = () => {
    if (!data) return;
    downloadAnalyticsCsv("delivery-analytics-14d.csv", [
      ["Store", "Code", "Delivered", "Failed", "On-time %", "Avg time (min)", "Avg fee (INR)"],
      ...data.storeRanking.map((r) => [
        r.store,
        r.code,
        r.delivered,
        r.failed,
        r.onTimePct ?? "",
        r.avgMinutes ?? "",
        r.avgFeeInr ?? "",
      ]),
    ]);
    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 2400);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <DeliveryModuleHeader
        overline="BRUVI DELIVERY · LAST 14 DAYS"
        title="Delivery analytics"
        actions={
          <Button
            type="button"
            variant="workspace"
            size="compact"
            disabled={!data?.storeRanking.length}
            onClick={handleExport}
          >
            <BruviIcon name="download" size={16} className="mr-1.5" />
            <span>{exportNotice ? "Exported CSV" : "Export CSV"}</span>
          </Button>
        }
      />

      <DeliveryTabBar active="analytics" />

      {!data ? (
        <ModuleQueryBody error={query.error} retry={query.refetch} label="Loading delivery analytics" />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              variant="inverse"
              label="Delivered · 14d"
              value={totals.delivered.toLocaleString("en-IN")}
              sublabel="Completed shipments"
            />
            <KpiCard
              label="On-time rate"
              value={totals.onTimePct !== null ? `${totals.onTimePct}%` : "—"}
              sublabel="Target ≤ 30 min"
            />
            <KpiCard
              label="Average delivery time"
              value={totals.avgMin !== null ? `${totals.avgMin} min` : "—"}
              sublabel="Booked to delivered"
            />
            <KpiCard
              label="Failed / on hold"
              value={totals.failed.toLocaleString("en-IN")}
              valueTone={totals.failed > 0 ? "error" : "default"}
              sublabel="Requires ops review"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 items-start">
            <Card className="rounded-[16px] shadow-none overflow-hidden">
              <div className="px-5 py-4 flex items-center justify-between gap-2">
                <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-text">
                  Store delivery performance
                </h2>
                <span className="text-[12px] font-medium text-text-muted">Last 14 days</span>
              </div>

              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse">
                  <thead>
                    <tr className="h-9 bg-background-subtle border-y border-border text-left text-[11px] font-bold uppercase tracking-[0.04em] text-text-muted">
                      <th className="py-2 pl-5 pr-3">Store</th>
                      <th className="py-2 px-3 text-right">Delivered</th>
                      <th className="py-2 px-3 text-right">Failed</th>
                      <th className="py-2 px-3 text-right">On time</th>
                      <th className="py-2 px-3 text-right">Avg time</th>
                      <th className="py-2 pl-3 pr-5 text-right">Avg fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.storeRanking.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-2">
                          <ModuleEmptyState
                            compact
                            icon="parcel"
                            title="No delivery shipments yet"
                            description="Store delivery metrics will populate once delivery orders are dispatched."
                          />
                        </td>
                      </tr>
                    ) : (
                      data.storeRanking.map((r) => (
                        <tr key={r.id} className="hover:bg-background-subtle/60 transition-colors">
                          <td className="py-3 pl-5 pr-3">
                            <p className="text-[14px] font-bold text-text">{r.store}</p>
                            <p className="text-[12px] text-text-muted">{r.code} · {r.city}</p>
                          </td>
                          <td className="py-3 px-3 text-right font-display text-[14px] font-extrabold text-text tnum">
                            {r.delivered}
                          </td>
                          <td className="py-3 px-3 text-right text-[14px] font-semibold text-text tnum">
                            {r.failed}
                          </td>
                          <td
                            className={cn(
                              "py-3 px-3 text-right text-[14px] font-bold tnum",
                              r.onTimePct === null
                                ? "text-text-muted"
                                : r.onTimePct < 90
                                  ? "text-error"
                                  : "text-success",
                            )}
                          >
                            {r.onTimePct !== null ? `${r.onTimePct}%` : "—"}
                          </td>
                          <td className="py-3 px-3 text-right text-[14px] text-text-secondary tnum">
                            {r.avgMinutes !== null ? `${r.avgMinutes} min` : "—"}
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right text-[14px] font-semibold text-text tnum">
                            {r.avgFeeInr !== null ? `₹${r.avgFeeInr}` : "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-4">
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Daily volume · 14 days
              </h2>
              {data.dailyEconomics.every((d) => d.delivered === 0 && d.failed === 0) ? (
                <ModuleEmptyState
                  compact
                  icon="parcel"
                  title="No daily volume yet"
                  description="Delivered vs failed shipments over the past 14 days will appear here."
                />
              ) : (
                <div className="grid grid-cols-14 gap-1.5 h-36 items-end pt-2">
                  {data.dailyEconomics.map((d) => {
                    const maxD = Math.max(...data.dailyEconomics.map((x) => x.delivered + x.failed), 1);
                    const total = d.delivered + d.failed;
                    const pct = Math.round((total / maxD) * 100);
                    return (
                      <div key={d.day} className="flex flex-col items-center gap-1">
                        <div className="w-full h-28 flex items-end">
                          {total > 0 ? (
                            <div
                              className="w-full rounded-[4px] bg-primary"
                              style={{ height: `${Math.max(pct, 6)}%` }}
                              title={`${d.day}: ${d.delivered} delivered, ${d.failed} failed`}
                            />
                          ) : (
                            <div className="w-full h-1.5 rounded-[4px] bg-background-subtle" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
