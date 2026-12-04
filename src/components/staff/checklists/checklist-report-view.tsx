"use client";

import * as React from "react";
import { Calendar, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { StaffChecklistsApi, type ChecklistReportResponse } from "@/lib/api/staff-checklists";

function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ChecklistReportView() {
  const [days, setDays] = React.useState(7);
  const [report, setReport] = React.useState<ChecklistReportResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    setLoading(true);
    StaffChecklistsApi.getReport(days)
      .then(setReport)
      .catch(() => setReport(null))
      .finally(() => setLoading(false));
  }, [days]);

  const kpis = report?.kpis;

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      {/* Header matching A146.4 */}
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-sans text-[11px] leading-4 font-semibold tracking-[0.06em] uppercase text-text-muted">
            STAFF · CHECKLISTS · LAST {days} DAYS
          </span>
          <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">
            Checklist report
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-end">
          <div className="relative inline-flex items-center">
            <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-text-muted" />
            <select
              aria-label="Date range"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="h-9 appearance-none rounded-[10px] border border-border-input bg-white pl-9 pr-7 text-[13px] font-bold text-text outline-none cursor-pointer hover:bg-background-subtle"
            >
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </div>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => window.open(StaffChecklistsApi.getExportReportUrl(days), "_blank")}
            className="gap-1.5"
          >
            <Download className="h-4 w-4 text-text-muted" />
            <span>Export</span>
          </Button>
        </div>
      </div>

      <StaffTabBar active="checklists" />

      {/* 4 KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] font-semibold text-text-muted">Runs</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : (kpis?.runs ?? 0).toLocaleString("en-IN")}
          </span>
          <span className="font-sans text-[12px] text-text-muted">
            {kpis ? `${kpis.storesCount} stores · ${kpis.templatesCount} checklists` : "Loading…"}
          </span>
        </Card>

        <div className="rounded-[16px] border border-success/20 bg-success-surface p-5 flex flex-col justify-between gap-2">
          <span className="font-sans text-[12px] font-semibold text-text-secondary">On time</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : `${kpis?.onTimePct ?? 100}%`}
          </span>
          <span className="font-sans text-[12px] text-success font-semibold">
            Across selected window
          </span>
        </div>

        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] font-semibold text-text-muted">Late</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : kpis?.lateCount ?? 0}
          </span>
          <span className="font-sans text-[12px] text-text-muted tnum">
            {kpis ? `${kpis.latePct}%` : "0%"}
          </span>
        </Card>

        <div className="rounded-[16px] border border-error/20 bg-[#FDECEC] p-5 flex flex-col justify-between gap-2">
          <span className="font-sans text-[12px] font-semibold text-text-secondary">Missed</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : kpis?.missedCount ?? 0}
          </span>
          <span className="font-sans text-[12px] text-text-secondary tnum">
            {kpis ? `${kpis.missedPct}% of runs` : "0%"}
          </span>
        </div>
      </div>

      {/* By store (Worst first) */}
      <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-display text-[17px] font-extrabold text-text">By store</h2>
          <p className="text-[12px] text-text-muted mt-0.5">Worst first</p>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                <th className="py-3 pl-6 pr-3">Store</th>
                <th className="py-3 px-3 text-right">Runs</th>
                <th className="py-3 px-3 text-right">On time</th>
                <th className="py-3 px-3 text-right">Late</th>
                <th className="py-3 px-3 text-right">Missed</th>
                <th className="py-3 px-3 text-right">Failed readings</th>
                <th className="py-3 pl-4 pr-6">Most often missed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="py-3.5 px-6">
                      <Skeleton className="h-8 w-full rounded-[8px]" />
                    </td>
                  </tr>
                ))
              ) : (report?.byStore ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[13px] text-text-muted">
                    No store checklist runs recorded in this period.
                  </td>
                </tr>
              ) : (
                (report?.byStore ?? []).map((row) => (
                  <tr key={row.storeId} className="bg-white hover:bg-background-subtle">
                    <td className="py-3.5 pl-6 pr-3 text-[13px] font-bold text-text">
                      {row.storeName}
                    </td>
                    <td className="py-3.5 px-3 text-right text-[13px] font-bold text-text tnum">
                      {row.runs}
                    </td>
                    <td className="py-3.5 px-3 text-right text-[13px] font-bold text-text tnum">
                      {row.onTimePct}%
                    </td>
                    <td className="py-3.5 px-3 text-right text-[13px] font-bold text-text tnum">
                      {row.late}
                    </td>
                    <td className="py-3.5 px-3 text-right text-[13px] font-bold text-text tnum">
                      {row.missed}
                    </td>
                    <td className="py-3.5 px-3 text-right text-[13px] font-bold text-text tnum">
                      {row.failedReadings}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-[13px] text-text-secondary">
                      {row.mostOftenMissed}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Failed readings */}
      <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-display text-[17px] font-extrabold text-text">Failed readings</h2>
          <p className="text-[12px] text-text-muted mt-0.5">Values outside the range HQ set</p>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                <th className="py-3 pl-6 pr-3">When</th>
                <th className="py-3 px-3">Store</th>
                <th className="py-3 px-3">Item</th>
                <th className="py-3 px-3 text-right">Value</th>
                <th className="py-3 pl-4 pr-6">What happened</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="py-3.5 px-6">
                      <Skeleton className="h-8 w-full rounded-[8px]" />
                    </td>
                  </tr>
                ))
              ) : (report?.failedReadings ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[13px] text-text-muted">
                    No failed readings recorded in this period.
                  </td>
                </tr>
              ) : (
                (report?.failedReadings ?? []).map((row) => (
                  <tr key={row.id} className="bg-white hover:bg-background-subtle">
                    <td className="py-3.5 pl-6 pr-3 text-[13px] text-text-secondary whitespace-nowrap tnum">
                      {formatWhen(row.recordedAt)}
                    </td>
                    <td className="py-3.5 px-3 text-[13px] text-text-secondary">
                      {row.storeName}
                    </td>
                    <td className="py-3.5 px-3 text-[13px] font-bold text-text">
                      {row.itemLabel}
                    </td>
                    <td className="py-3.5 px-3 text-right text-[13px] font-bold text-text tnum">
                      {row.value}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-[13px] text-text-secondary">
                      {row.resolutionNote}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
