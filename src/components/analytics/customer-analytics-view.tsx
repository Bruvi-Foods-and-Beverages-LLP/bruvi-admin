"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AnalyticsModuleHeader,
  AnalyticsRangeSelect,
  AnalyticsTabBar,
} from "@/components/analytics/analytics-header-and-tabs";
import { BruviChartTooltipCard } from "@/components/charts/bruvi-chart-primitives";
import {
  ModuleEmptyState,
  ModuleQueryBody,
} from "@/components/feedback/module-state";
import {
  downloadAnalyticsCsv,
  useAnalytics,
  type AnalyticsRange,
  type CustomersAnalyticsPayload,
} from "@/lib/analytics/use-analytics";
import { cn } from "@/lib/utils/cn";

export function CustomerAnalyticsView() {
  const [days, setDays] = React.useState<AnalyticsRange>(30);
  const [selectedRfmId, setSelectedRfmId] = React.useState<string>("");
  const [notice, setNotice] = React.useState<string | null>(null);

  const query = useAnalytics<CustomersAnalyticsPayload>("customers", { days });
  const data = query.data;

  const weeklyOrders = data?.weeklyOrders ?? [];
  const frequencyBins = data?.frequencyBins ?? [];
  const ltvByChannel = data?.ltvByChannel ?? [];
  const rfmSegments = data?.rfmSegments ?? [];

  const selectedRfm =
    rfmSegments.find((r) => r.id === selectedRfmId) ?? rfmSegments[0] ?? null;

  const totalWeeklyOrders = weeklyOrders.reduce(
    (sum, w) => sum + w.returningK + w.newK,
    0,
  );
  const returningSharePct =
    totalWeeklyOrders > 0
      ? Math.round(
          (weeklyOrders.reduce((sum, w) => sum + w.returningK, 0) /
            totalWeeklyOrders) *
            100,
        )
      : 0;
  const regularsSharePct = frequencyBins
    .filter((b) => b.isRegular)
    .reduce((sum, b) => sum + b.pct, 0);

  const handleExport = () => {
    if (!data) return;
    downloadAnalyticsCsv(`customer-analytics-${days}d.csv`, [
      ["Section", "Label", "Metric 1", "Metric 2"],
      [
        "KPI",
        "Total customers",
        data.kpis.totalCustomers,
        `${data.kpis.repeatRatePct}% repeat`,
      ],
      ...ltvByChannel.map((c) => [
        "LTV Channel",
        c.channel,
        `INR ${c.ltvInr}`,
        c.ratioLabel,
      ]),
      ...rfmSegments.map((r) => [
        "RFM Segment",
        r.title,
        `${r.customers} customers`,
        `${r.pct}%`,
      ]),
    ]);
    setNotice(`Exported ${days}-day Customer Analytics CSV`);
    setTimeout(() => setNotice(null), 2400);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <AnalyticsModuleHeader
        overline={`ANALYTICS · LAST ${days} DAYS`}
        title="Customer analytics"
        actions={
          <>
            <AnalyticsRangeSelect value={days} onChange={setDays} />
            <Button
              variant="workspace"
              size="compact"
              disabled={!data || data.kpis.totalCustomers === 0}
              onClick={handleExport}
            >
              Export CSV
            </Button>
            <Button asChild size="compact">
              <Link href="/marketing">Create audience</Link>
            </Button>
          </>
        }
      />

      <AnalyticsTabBar active="customers" />

      {notice && (
        <div className="rounded-[12px] border border-info/30 bg-info-surface px-4 py-2.5 text-[13px] font-bold text-info">
          {notice}
        </div>
      )}

      {query.isLoading ? (
        <ModuleQueryBody label="Loading customer analytics..." />
      ) : query.isError ? (
        <ModuleQueryBody
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : (data?.kpis.totalCustomers ?? 0) === 0 ? (
        <Card className="rounded-[16px] shadow-none">
          <ModuleEmptyState
            icon="users"
            title="No customer analytics yet"
            description="Customer frequency, LTV, and RFM segments populate once orders settle."
          />
        </Card>
      ) : (
        <>
        {/* 4-Card KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="rounded-[16px] shadow-none p-5 flex items-baseline justify-between gap-2">
            <div>
              <span className="block text-[13px] font-medium text-text-muted">
                Active customers
              </span>
              <span className="text-price-l font-display font-extrabold text-text tnum">
                {(data?.kpis.totalCustomers ?? 0).toLocaleString("en-IN")}
              </span>
            </div>
            <span className="text-[12px] font-extrabold text-text-muted tnum">
              {days}d window
            </span>
          </Card>

          <Card className="rounded-[16px] shadow-none p-5 flex items-baseline justify-between gap-2">
            <div>
              <span className="block text-[13px] font-medium text-text-muted">
                Repeat rate
              </span>
              <span className="text-price-l font-display font-extrabold text-text tnum">
                {Math.round(data?.kpis.repeatRatePct ?? 0)}%
              </span>
            </div>
            <span className="text-[12px] font-extrabold text-success tnum">
              2+ orders
            </span>
          </Card>

          <Card className="rounded-[16px] shadow-none p-5 flex items-baseline justify-between gap-2">
            <div>
              <span className="block text-[13px] font-medium text-text-muted">
                Orders per active
              </span>
              <span className="text-price-l font-display font-extrabold text-text tnum">
                {(data?.kpis.avgOrders ?? 0).toFixed(1)}
              </span>
            </div>
            <span className="text-[12px] font-extrabold text-text-muted tnum">
              avg
            </span>
          </Card>

          <Card className="rounded-[16px] shadow-none p-5 flex items-baseline justify-between gap-2">
            <div>
              <span className="block text-[13px] font-medium text-text-muted">
                Avg customer LTV
              </span>
              <span className="text-price-l font-display font-extrabold text-text tnum">
                ₹{Math.round(data?.kpis.avgLtvInr ?? 0).toLocaleString("en-IN")}
              </span>
            </div>
            <span className="text-[12px] font-extrabold text-text-muted tnum">
              net
            </span>
          </Card>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-5 items-start">
          {/* Left: 2 Charts + LTV Table */}
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* New vs Returning Stacked Column Chart */}
              <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-sans text-[15px] font-extrabold text-text">
                      New vs returning
                    </h2>
                    <p className="text-[11px] text-text-muted">
                      Orders by week · {returningSharePct}% from returning
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 text-[10px] font-semibold text-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-surface-inverse" />
                      Returning
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-accent" />
                      New
                    </span>
                  </div>
                </div>

                {weeklyOrders.length === 0 ? (
                  <p className="text-[12px] text-text-muted py-8 text-center">
                    No weekly customer breakdown yet.
                  </p>
                ) : (
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={weeklyOrders}
                        margin={{ top: 10, right: 0, left: 0, bottom: 0 }}
                      >
                        <XAxis
                          dataKey="week"
                          tick={{ fontSize: 11, fill: "#55647a" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const d = payload[0].payload as CustomersAnalyticsPayload["weeklyOrders"][number];
                            return (
                              <BruviChartTooltipCard
                                title={`${d.week} (${d.totalK})`}
                                items={[
                                  {
                                    label: "Returning",
                                    value: `${d.returningK}`,
                                    dotColor: "#0f2340",
                                  },
                                  {
                                    label: "New",
                                    value: `${d.newK}`,
                                    dotColor: "#a9d8f3",
                                  },
                                ]}
                              />
                            );
                          }}
                        />
                        <Bar dataKey="newK" stackId="a" fill="#a9d8f3" />
                        <Bar
                          dataKey="returningK"
                          stackId="a"
                          fill="#0f2340"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>

              {/* Order Frequency Histogram */}
              <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-sans text-[15px] font-extrabold text-text">
                      Order frequency
                    </h2>
                    <p className="text-[11px] text-text-muted">
                      Orders per active · {regularsSharePct}% are regulars
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 text-[10px] font-semibold text-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-surface-inverse" />
                      Regulars 4+
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-accent" />
                      Occasional
                    </span>
                  </div>
                </div>

                {frequencyBins.length === 0 ? (
                  <p className="text-[12px] text-text-muted py-8 text-center">
                    No frequency bins yet.
                  </p>
                ) : (
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={frequencyBins}
                        margin={{ top: 10, right: 0, left: 0, bottom: 0 }}
                      >
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: "#55647a" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const d = payload[0].payload as CustomersAnalyticsPayload["frequencyBins"][number];
                            return (
                              <BruviChartTooltipCard
                                items={[
                                  {
                                    label: `${d.label} orders`,
                                    value: `${d.pct}%`,
                                  },
                                ]}
                              />
                            );
                          }}
                        />
                        <Bar dataKey="pct" radius={[4, 4, 0, 0]}>
                          {frequencyBins.map((bin) => (
                            <Cell
                              key={bin.label}
                              fill={bin.isRegular ? "#0f2340" : "#a9d8f3"}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>
            </div>

            {/* LTV by Acquisition Channel */}
            <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-3.5">
              <div>
                <h2 className="font-sans text-[16px] font-extrabold text-text">
                  LTV by acquisition channel
                </h2>
                <p className="text-[12px] text-text-muted">
                  Net revenue per customer by first-order channel
                </p>
              </div>

              {ltvByChannel.length === 0 ? (
                <ModuleEmptyState
                  icon="users"
                  title="No channel LTV data yet"
                  description="Customer acquisition channels appear once orders complete."
                />
              ) : (
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-[480px] border-collapse">
                    <thead>
                      <tr className="border-b border-border text-left text-[11px] font-bold uppercase tracking-wider text-text-muted">
                        <th className="py-2 pr-2">Channel</th>
                        <th className="py-2 px-2">LTV</th>
                        <th className="py-2 px-2 text-right">CAC</th>
                        <th className="py-2 pl-2 text-right">LTV:CAC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {ltvByChannel.map((ch) => (
                        <tr key={ch.channel}>
                          <td className="py-3 pr-2 text-[13px] font-bold text-text whitespace-nowrap">
                            {ch.channel}
                          </td>
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-3">
                              <div className="h-2 w-32 rounded-full bg-background-subtle overflow-hidden hidden sm:block">
                                <div
                                  className={cn(
                                    "h-full rounded-full",
                                    ch.tone === "primary"
                                      ? "bg-primary"
                                      : "bg-category-coffee",
                                  )}
                                  style={{ width: `${ch.barPct}%` }}
                                />
                              </div>
                              <span className="text-[13px] font-extrabold text-text tnum">
                                ₹{ch.ltvInr.toLocaleString("en-IN")}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-right text-[12px] text-text-secondary tnum">
                            {ch.cacInr === null ? "—" : `₹${ch.cacInr}`}
                          </td>
                          <td className="py-3 pl-2 text-right text-[13px] font-extrabold text-success tnum">
                            {ch.ratioLabel}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>

          {/* Right: 3x3 RFM Segments Matrix */}
          <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                RFM segments
              </h2>
              <p className="text-[12px] text-text-muted">
                {(data?.kpis.totalCustomers ?? 0).toLocaleString("en-IN")} active
                customers · frequency × recency
              </p>
            </div>

            {rfmSegments.length === 0 ? (
              <ModuleEmptyState
                icon="users"
                title="No RFM segments yet"
                description="Segments populate once customers complete orders."
              />
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2.5">
                  {rfmSegments.map((cell) => {
                    const selected = cell.id === selectedRfm?.id;
                    return (
                      <button
                        key={cell.id}
                        type="button"
                        onClick={() => setSelectedRfmId(cell.id)}
                        className={cn(
                          "rounded-[12px] p-3 text-left transition-all cursor-pointer flex flex-col gap-1",
                          cell.tone === "success" && "bg-success-surface",
                          cell.tone === "warning" && "bg-warning-surface",
                          cell.tone === "info" && "bg-info-surface",
                          cell.tone === "muted" && "bg-background-subtle",
                          cell.tone === "error" && "bg-error-surface",
                          selected && "ring-2 ring-warning shadow-sm",
                        )}
                      >
                        <span className="text-[11px] font-bold text-text truncate">
                          {cell.title}
                        </span>
                        <span
                          className={cn(
                            "text-[18px] font-display font-extrabold tnum",
                            cell.tone === "success" && "text-success",
                            cell.tone === "warning" && "text-warning",
                            cell.tone === "info" && "text-info",
                            cell.tone === "muted" && "text-text",
                            cell.tone === "error" && "text-error",
                          )}
                        >
                          {cell.pct}%
                        </span>
                        <span className="text-[10px] text-text-muted tnum">
                          {cell.customers.toLocaleString("en-IN")}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedRfm && (
                  <div className="rounded-[12px] bg-warning-surface border border-warning/25 p-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-extrabold text-text">
                        {selectedRfm.detailHeadline}
                      </span>
                      <span className="text-[12px] text-text-muted tnum">
                        {selectedRfm.detailSpendLabel}
                      </span>
                    </div>
                    <p className="text-[12px] text-text-secondary leading-relaxed">
                      {selectedRfm.detailDescription}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        size="compact"
                        onClick={() => {
                          setNotice(
                            `Win-back campaign queued for ${selectedRfm.title} (${selectedRfm.customers.toLocaleString("en-IN")} customers)`,
                          );
                          setTimeout(() => setNotice(null), 2400);
                        }}
                      >
                        Send win-back offer
                      </Button>
                      <Button asChild variant="workspace" size="compact">
                        <Link href="/customers">View list</Link>
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </Card>
        </div>
        </>
      )}
    </div>
  );
}
