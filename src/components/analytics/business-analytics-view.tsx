"use client";

import * as React from "react";
import Link from "next/link";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AnalyticsModuleHeader,
  AnalyticsRangeSelect,
  AnalyticsTabBar,
} from "@/components/analytics/analytics-header-and-tabs";
import {
  BruviChartTooltipCard,
  StackedPercentageBar,
} from "@/components/charts/bruvi-chart-primitives";
import {
  ModuleEmptyState,
  ModuleQueryBody,
} from "@/components/feedback/module-state";
import {
  downloadAnalyticsCsv,
  formatInrCompact,
  formatInrCompactFromLakh,
  useAnalytics,
  type AnalyticsRange,
  type BusinessAnalyticsPayload,
} from "@/lib/analytics/use-analytics";
import { cn } from "@/lib/utils/cn";

function DeltaBadge({ pct, dark = false }: { pct: number | null; dark?: boolean }) {
  if (pct == null || !Number.isFinite(pct)) return null;
  const positive = pct >= 0;
  if (dark) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-extrabold tnum",
          positive ? "text-success-on-dark" : "text-danger",
        )}
      >
        {positive ? "▲" : "▼"} {Math.abs(pct).toFixed(1)}%
      </span>
    );
  }
  return (
    <span
      className={cn(
        "text-[12px] font-semibold tnum",
        positive ? "text-success" : "text-danger",
      )}
    >
      {positive ? "▲" : "▼"} {Math.abs(pct).toFixed(1)}%
    </span>
  );
}

export function BusinessAnalyticsView() {
  const [days, setDays] = React.useState<AnalyticsRange>(30);
  const [notice, setNotice] = React.useState<string | null>(null);

  const query = useAnalytics<BusinessAnalyticsPayload>("business", { days });
  const data = query.data;

  const dailySales = React.useMemo(() => data?.dailySales ?? [], [data?.dailySales]);
  const channelMix = React.useMemo(
    () =>
      (data?.channelMix ?? [])
        .filter(
          (m) =>
            m.appPct + m.counterPct + m.kioskPct + m.qrDeliveryPct > 0,
        )
        .slice(-4),
    [data?.channelMix],
  );
  const topStores = React.useMemo(() => data?.topStores ?? [], [data?.topStores]);

  const latestMix = channelMix.length > 0 ? channelMix[channelMix.length - 1] : null;
  const appSharePct = data?.kpis.appSharePct ?? latestMix?.appPct ?? 0;
  const prevAppSharePct = data?.kpis.prevAppSharePct ?? null;
  const appSharePts = data?.kpis.appShareDeltaPts ?? null;

  const chartStats = React.useMemo(() => {
    if (dailySales.length === 0) {
      return {
        weekdayAvg: 0,
        weekendAvg: 0,
        bestDayLabel: "—",
        daysAbovePrev: 0,
        yMax: 4,
        weekendSpans: [] as Array<{ x1: number; x2: number }>,
        xTicks: [] as number[],
      };
    }
    const weekdays = dailySales.filter((d) => !d.isWeekend);
    const weekends = dailySales.filter((d) => d.isWeekend);
    const weekdayAvg =
      weekdays.length > 0
        ? weekdays.reduce((s, d) => s + d.sepLakh, 0) / weekdays.length
        : 0;
    const weekendAvg =
      weekends.length > 0
        ? weekends.reduce((s, d) => s + d.sepLakh, 0) / weekends.length
        : 0;
    const best = dailySales.reduce(
      (acc, cur) => (cur.sepLakh > acc.sepLakh ? cur : acc),
      dailySales[0],
    );
    const daysAbovePrev = dailySales.filter((d) => d.sepLakh > d.augLakh).length;
    const rawMax = Math.max(
      ...dailySales.flatMap((d) => [d.sepLakh, d.augLakh]),
      0.5,
    );
    const yMax = Math.max(1, Math.ceil(rawMax * 1.15));

    const weekendSpans: Array<{ x1: number; x2: number }> = [];
    let spanStart: number | null = null;
    for (let i = 0; i < dailySales.length; i++) {
      const pt = dailySales[i];
      if (pt.isWeekend && spanStart === null) {
        spanStart = pt.day;
      } else if (!pt.isWeekend && spanStart !== null) {
        weekendSpans.push({ x1: spanStart, x2: dailySales[i - 1].day });
        spanStart = null;
      }
    }
    if (spanStart !== null) {
      weekendSpans.push({
        x1: spanStart,
        x2: dailySales[dailySales.length - 1].day,
      });
    }

    const step = Math.max(1, Math.floor(dailySales.length / 4));
    const xTicks = dailySales
      .filter((_, idx) => idx === 0 || idx === dailySales.length - 1 || idx % step === 0)
      .map((d) => d.day);

    return {
      weekdayAvg,
      weekendAvg,
      bestDayLabel: best.label,
      daysAbovePrev,
      yMax,
      weekendSpans,
      xTicks,
    };
  }, [dailySales]);

  const weekendLiftPct =
    chartStats.weekdayAvg > 0
      ? Math.round(
          ((chartStats.weekendAvg - chartStats.weekdayAvg) /
            chartStats.weekdayAvg) *
            100,
        )
      : 0;

  const hasSalesData =
    (data?.kpis.orders ?? 0) > 0 ||
    dailySales.some((d) => d.sepLakh > 0 || d.augLakh > 0);

  const handleExport = () => {
    if (!data) return;
    downloadAnalyticsCsv(`business-analytics-${days}d.csv`, [
      ["Day", "Label", "Current (Lakh)", "Previous (Lakh)", "Orders", "Weekend"],
      ...dailySales.map((d) => [
        d.day,
        d.label,
        d.sepLakh,
        d.augLakh,
        d.orders,
        d.isWeekend ? "Yes" : "No",
      ]),
    ]);
    setNotice(`Exported ${days}-day Business Analytics CSV`);
    setTimeout(() => setNotice(null), 2400);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <AnalyticsModuleHeader
        overline={`ANALYTICS · LAST ${days} DAYS VS PRIOR PERIOD`}
        title="Business analytics"
        actions={
          <>
            <AnalyticsRangeSelect value={days} onChange={setDays} />
            <Button
              variant="workspace"
              size="compact"
              disabled={!data || dailySales.length === 0}
              onClick={handleExport}
            >
              Export CSV
            </Button>
          </>
        }
      />

      <AnalyticsTabBar active="business" />

      {notice && (
        <div className="rounded-[12px] border border-info/30 bg-info-surface px-4 py-2.5 text-[13px] font-bold text-info">
          {notice}
        </div>
      )}

      {query.isLoading ? (
        <ModuleQueryBody label="Loading business analytics..." />
      ) : query.isError ? (
        <ModuleQueryBody
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : (
        <>
        {/* 4-Card KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="rounded-[16px] shadow-none bg-surface-inverse border-surface-inverse text-text-inverse p-5 flex flex-col justify-between gap-2">
            <span className="text-[13px] font-medium text-text-inverse-secondary">
              Net sales · {days}d
            </span>
            <div className="flex items-baseline gap-2.5">
              <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-white">
                {formatInrCompact(data?.kpis.netSalesInr ?? 0)}
              </span>
              <DeltaBadge pct={data?.kpis.netSalesDeltaPct ?? null} dark />
            </div>
            <span className="text-[12px] text-text-inverse-muted tnum">
              Discounts {formatInrCompact(data?.kpis.discountsInr ?? 0)} · Refunds{" "}
              {formatInrCompact(data?.kpis.refundsInr ?? 0)}
            </span>
          </Card>

          <Card className="rounded-[16px] shadow-none p-5 flex flex-col justify-between gap-2">
            <span className="text-[13px] font-medium text-text-muted">Orders</span>
            <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
              {(data?.kpis.orders ?? 0).toLocaleString("en-IN")}
            </span>
            <div className="flex items-center gap-1.5 text-[12px] tnum">
              <DeltaBadge pct={data?.kpis.ordersDeltaPct ?? null} />
              <span className="text-text-muted font-medium">
                across {data?.kpis.activeStores ?? 0} active stores
              </span>
            </div>
          </Card>

          <Card className="rounded-[16px] shadow-none p-5 flex flex-col justify-between gap-2">
            <span className="text-[13px] font-medium text-text-muted">
              Avg order value
            </span>
            <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
              ₹{Math.round(data?.kpis.aovInr ?? 0).toLocaleString("en-IN")}
            </span>
            <div className="flex items-center gap-1.5 text-[12px] tnum">
              <DeltaBadge pct={data?.kpis.aovDeltaPct ?? null} />
              <span className="text-text-muted font-medium">
                {data?.kpis.prevAovInr
                  ? `Prior ₹${Math.round(data.kpis.prevAovInr).toLocaleString("en-IN")}`
                  : "Net revenue per completed order"}
              </span>
            </div>
          </Card>

          <Card className="rounded-[16px] shadow-none p-5 flex flex-col justify-between gap-2">
            <span className="text-[13px] font-medium text-text-muted">
              App share of orders
            </span>
            <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
              {appSharePct.toFixed(1).replace(/\.0$/, "")}%
            </span>
            <span className="text-[12px] font-semibold text-text-muted tnum">
              {appSharePts != null ? (
                <>
                  <span
                    className={
                      appSharePts >= 0 ? "text-success" : "text-danger"
                    }
                  >
                    {appSharePts >= 0 ? "▲" : "▼"} {Math.abs(appSharePts).toFixed(1).replace(/\.0$/, "")} pts
                  </span>{" "}
                  ·{" "}
                </>
              ) : null}
              {prevAppSharePct != null
                ? `Prior ${prevAppSharePct.toFixed(1).replace(/\.0$/, "")}%`
                : `Last ${days}d app orders`}
            </span>
          </Card>
        </div>

        {/* Main 2-Column Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-5 items-start">
          {/* Left: Daily Net Sales Dual Line Chart */}
          <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-sans text-[16px] font-extrabold text-text">
                  Daily net sales
                </h2>
                <p className="text-[12px] text-text-muted">
                  ₹ lakh per day · {data?.kpis.activeStores ?? 0} stores · weekends shaded
                </p>
              </div>
              <div className="flex items-center gap-4 text-[12px] font-semibold text-text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-3.5 bg-surface-inverse inline-block" />
                  Current {days}d
                </span>
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <span className="h-0.5 w-3.5 border-t-2 border-dashed border-text-muted inline-block" />
                  Prior {days}d
                </span>
              </div>
            </div>

            {!hasSalesData ? (
              <ModuleEmptyState
                icon="store"
                title="No daily sales recorded"
                description="Completed orders in the selected window will appear on this trend chart."
              />
            ) : (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={dailySales}
                    margin={{ top: 14, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid
                      stroke="#dce2ea"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    {chartStats.weekendSpans.map((span) => (
                      <ReferenceArea
                        key={`${span.x1}-${span.x2}`}
                        x1={span.x1}
                        x2={span.x2}
                        fill="#f5f7fa"
                        fillOpacity={0.95}
                      />
                    ))}
                    <XAxis
                      dataKey="day"
                      ticks={chartStats.xTicks}
                      tickFormatter={(v) => {
                        const match = dailySales.find((d) => d.day === v);
                        return match ? match.label : String(v);
                      }}
                      tick={{ fontSize: 11, fill: "#55647a" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, chartStats.yMax]}
                      tickFormatter={(v) => `₹${v} L`}
                      tick={{ fontSize: 11, fill: "#55647a" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0].payload as BusinessAnalyticsPayload["dailySales"][number];
                        return (
                          <BruviChartTooltipCard
                            title={`${row.label} · ${row.isWeekend ? "Weekend" : "Weekday"}`}
                            items={[
                              {
                                label: "Current",
                                value: `₹${row.sepLakh.toFixed(2)} L`,
                                dotColor: "#0f2340",
                              },
                              {
                                label: "Prior",
                                value: `₹${row.augLakh.toFixed(2)} L`,
                                dotColor: "#7f8ca0",
                              },
                            ]}
                          />
                        );
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="augLakh"
                      stroke="#7f8ca0"
                      strokeWidth={1.75}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="sepLakh"
                      stroke="#0f2340"
                      strokeWidth={2.25}
                      dot={false}
                      activeDot={{
                        r: 5,
                        fill: "#ffffff",
                        stroke: "#0f2340",
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="pt-3 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
              <div>
                <span className="block text-text-muted">Weekday avg</span>
                <span className="text-[15px] font-extrabold text-text tnum">
                  ₹{chartStats.weekdayAvg.toFixed(2)} L
                </span>
              </div>
              <div>
                <span className="block text-text-muted">Weekend avg</span>
                <span className="text-[15px] font-extrabold text-text tnum">
                  ₹{chartStats.weekendAvg.toFixed(2)} L
                </span>
              </div>
              <div>
                <span className="block text-text-muted">Best day</span>
                <span className="text-[15px] font-extrabold text-text tnum">
                  {chartStats.bestDayLabel}
                </span>
              </div>
              <div>
                <span className="block text-text-muted">Days above prior</span>
                <span className="text-[15px] font-extrabold text-success tnum">
                  {chartStats.daysAbovePrev} of {dailySales.length}
                </span>
              </div>
            </div>
          </Card>

          {/* Right: Channel Mix + Insights */}
          <div className="flex flex-col gap-5">
            <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-3">
              <div>
                <h2 className="font-sans text-[18px] font-extrabold leading-[26px] text-text">
                  Channel mix
                </h2>
                <p className="text-[12px] font-medium leading-[16px] text-text-secondary">
                  Share of orders by month
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-[12px] font-medium text-text-secondary">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  App
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  Counter
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-category-coffee" />
                  Kiosk
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-category-matcha" />
                  QR + delivery
                </span>
              </div>

              {channelMix.length === 0 ? (
                <ModuleEmptyState
                  icon="parcel"
                  title="No channel mix yet"
                  description="Order channel shares appear as orders settle."
                />
              ) : (
                <div className="flex flex-col gap-2">
                  {channelMix.map((m, idx) => {
                    const isLatest = idx === channelMix.length - 1;
                    return (
                      <div
                        key={m.month}
                        className="grid grid-cols-[32px_1fr_40px] items-center gap-3 text-[12px] leading-[16px]"
                      >
                        <span
                          className={cn(
                            "truncate",
                            isLatest
                              ? "font-extrabold text-text"
                              : "font-medium text-text-secondary",
                          )}
                        >
                          {m.month}
                        </span>
                        <StackedPercentageBar
                          heightClass="h-5"
                          segments={[
                            { label: "", pct: m.appPct, colorClass: "bg-primary" },
                            { label: "", pct: m.counterPct, colorClass: "bg-accent" },
                            {
                              label: "",
                              pct: m.kioskPct,
                              colorClass: "bg-category-coffee",
                            },
                            {
                              label: "",
                              pct: m.qrDeliveryPct,
                              colorClass: "bg-category-matcha",
                            },
                          ]}
                        />
                        <span
                          className={cn(
                            "text-right tnum",
                            isLatest
                              ? "font-extrabold text-text"
                              : "font-medium text-text-secondary",
                          )}
                        >
                          {m.appPct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-[16px] font-extrabold text-text">
                  Insights
                </h2>
                <Link
                  href="/analytics/stores"
                  className="text-[12px] font-bold text-primary hover:underline"
                >
                  All {topStores.length || data?.kpis.activeStores || 0} →
                </Link>
              </div>

              <div className="rounded-[12px] bg-success-surface p-3.5 flex items-start gap-3">
                <span className="text-[16px] font-display font-extrabold text-success tnum shrink-0">
                  {weekendLiftPct >= 0 ? `+${weekendLiftPct}%` : `${weekendLiftPct}%`}
                </span>
                <div>
                  <p className="text-[13px] font-extrabold text-text">
                    Weekend vs weekday sales
                  </p>
                  <p className="text-[11px] text-text-secondary leading-relaxed mt-0.5">
                    Weekend avg ₹{chartStats.weekendAvg.toFixed(2)} L vs weekday avg ₹
                    {chartStats.weekdayAvg.toFixed(2)} L across{" "}
                    {data?.kpis.activeStores ?? 0} stores.
                  </p>
                </div>
              </div>

              {topStores[0] ? (
                <div className="rounded-[12px] bg-category-matcha-surface p-3.5 flex items-start gap-3">
                  <span className="text-[16px] font-display font-extrabold text-category-matcha tnum shrink-0">
                    #1
                  </span>
                  <div>
                    <p className="text-[13px] font-extrabold text-text">
                      {topStores[0].name} leads network revenue
                    </p>
                    <p className="text-[11px] text-text-secondary leading-relaxed mt-0.5">
                      ₹{topStores[0].netSalesLakh >= 1 ? `${topStores[0].netSalesLakh.toFixed(2)} L` : formatInrCompactFromLakh(topStores[0].netSalesLakh).replace(/^₹/, "")} across{" "}
                      {topStores[0].orders.toLocaleString("en-IN")} orders in the last{" "}
                      {days} days.
                    </p>
                  </div>
                </div>
              ) : (
                <ModuleEmptyState
                  icon="store"
                  title="No store leader insights yet"
                  description="Store performance highlights appear once orders complete."
                />
              )}
            </Card>
          </div>
        </div>
        </>
      )}
    </div>
  );
}
