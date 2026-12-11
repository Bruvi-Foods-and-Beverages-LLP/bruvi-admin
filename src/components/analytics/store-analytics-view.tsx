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
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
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
  formatInrCompactFromLakh,
  useAnalytics,
  type AnalyticsRange,
  type StoresAnalyticsPayload,
} from "@/lib/analytics/use-analytics";
import { cn } from "@/lib/utils/cn";

const HOURS_LABELS = [
  "7a", "8a", "9a", "10a", "11a", "12p", "1p", "2p",
  "3p", "4p", "5p", "6p", "7p", "8p", "9p", "10p",
];

export function StoreAnalyticsView() {
  const [days, setDays] = React.useState<AnalyticsRange>(30);
  const [selectedId, setSelectedId] = React.useState<string>("");
  const [sortBy, setSortBy] = React.useState<"netSales" | "rating" | "delta">(
    "netSales",
  );
  const [notice, setNotice] = React.useState<string | null>(null);

  const query = useAnalytics<StoresAnalyticsPayload>("stores", { days });
  const stores = React.useMemo(() => query.data?.stores ?? [], [query.data?.stores]);

  const sortedStores = React.useMemo(() => {
    const copy = [...stores];
    if (sortBy === "rating") copy.sort((a, b) => b.rating - a.rating);
    else if (sortBy === "delta") copy.sort((a, b) => b.deltaAugPct - a.deltaAugPct);
    else copy.sort((a, b) => b.netSalesLakh - a.netSalesLakh);
    return copy;
  }, [stores, sortBy]);

  const selected =
    sortedStores.find((s) => s.id === selectedId) ?? sortedStores[0] ?? null;

  const maxSales = Math.max(
    ...sortedStores.map((s) => s.netSalesLakh),
    0.01,
  );

  const hourlySeries = selected?.hourlySales ?? [];
  const peakVal = hourlySeries.length > 0 ? Math.max(...hourlySeries) : 0;
  const peakIdx = peakVal > 0 ? hourlySeries.indexOf(peakVal) : -1;
  const peakLabel =
    peakIdx >= 0 && HOURS_LABELS[peakIdx]
      ? `Peak ${HOURS_LABELS[peakIdx]}`
      : "Avg day";
  const hourlyData = hourlySeries.map((val, idx) => ({
    hour: HOURS_LABELS[idx] ?? `${idx + 7}`,
    val,
    isPeak: idx === peakIdx || (peakIdx >= 0 && Math.abs(idx - peakIdx) <= 1 && val > 0),
  }));

  const handleExport = () => {
    if (sortedStores.length === 0) return;
    downloadAnalyticsCsv(`store-analytics-${days}d.csv`, [
      ["Rank", "Code", "Store", "City", "Net Sales (Lakh)", "Orders", "AOV (INR)", "Make Time", "Rating", "Delta %"],
      ...sortedStores.map((s) => [
        s.rank,
        s.code,
        s.name,
        s.city,
        s.netSalesLakh,
        s.orders,
        s.aovInr,
        s.makeTime,
        s.rating,
        s.deltaAugPct,
      ]),
    ]);
    setNotice(`Exported ${sortedStores.length}-store ranking CSV`);
    setTimeout(() => setNotice(null), 2400);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <AnalyticsModuleHeader
        overline={`ANALYTICS · LAST ${days} DAYS VS PRIOR PERIOD`}
        title="Store analytics"
        actions={
          <>
            <AnalyticsRangeSelect value={days} onChange={setDays} />
            <Button
              variant="workspace"
              size="compact"
              disabled={sortedStores.length === 0}
              onClick={handleExport}
            >
              Export CSV
            </Button>
          </>
        }
      />

      <AnalyticsTabBar active="stores" />

      {notice && (
        <div className="rounded-[12px] border border-info/30 bg-info-surface px-4 py-2.5 text-[13px] font-bold text-info">
          {notice}
        </div>
      )}

      {query.isLoading ? (
        <ModuleQueryBody label="Loading store analytics..." />
      ) : query.isError ? (
        <ModuleQueryBody
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : sortedStores.length === 0 ? (
        <Card className="rounded-[16px] shadow-none">
          <ModuleEmptyState
            icon="store"
            title="No store analytics yet"
            description="Store rankings, hourly demand, and product mix appear once stores complete orders."
          />
        </Card>
      ) : selected ? (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_376px] gap-6 items-start">
            {/* Left: Ranked Leaderboard */}
            <Card className="rounded-[16px] shadow-none overflow-hidden">
              <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <h2 className="font-sans text-[18px] font-extrabold leading-[26px] text-text">
                    All stores ranked by net sales
                  </h2>
                  <p className="text-[12px] font-medium leading-[16px] text-text-secondary mt-0.5">
                    Last {days}d · bar = net sales vs best store · Δ vs prior period
                  </p>
                </div>
                <Select
                  aria-label="Sort stores"
                  selectSize="compact"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as "netSales" | "rating" | "delta")
                  }
                  className="w-[164px] border-transparent bg-transparent text-[14px] font-bold text-primary"
                >
                  <option value="netSales">Sort: Net sales</option>
                  <option value="rating">Sort: Rating</option>
                  <option value="delta">Sort: Δ Prior</option>
                </Select>
              </div>

              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse">
                  <thead>
                    <tr className="h-9 border-y border-border bg-background-subtle text-left text-[12px] font-bold uppercase tracking-[0.04em] leading-[16px] text-text-secondary whitespace-nowrap">
                      <th className="py-2 pl-5 pr-2 whitespace-nowrap">#</th>
                      <th className="py-2 px-2 whitespace-nowrap">Store</th>
                      <th className="py-2 px-2 whitespace-nowrap">Net sales</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">Orders</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">AOV</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">Make</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">Rating</th>
                      <th className="py-2 pl-2 pr-5 text-right whitespace-nowrap">Δ Prior</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {sortedStores.map((st) => {
                      const active = st.id === selected.id;
                      const barPct = Math.round((st.netSalesLakh / maxSales) * 100);
                      return (
                        <tr
                          key={st.id}
                          onClick={() => setSelectedId(st.id)}
                          className={cn(
                            "cursor-pointer transition-colors whitespace-nowrap",
                            active
                              ? "bg-surface-brand/70"
                              : "hover:bg-background-subtle/60",
                          )}
                        >
                          <td className="py-3 pl-5 pr-2 font-display text-[14px] font-extrabold leading-[20px] text-text-muted tnum whitespace-nowrap">
                            {st.rank}
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            <span className="text-[14px] font-bold leading-[20px] text-text">
                              {st.name}
                            </span>
                            <span className="ml-1.5 text-[12px] font-medium leading-[16px] text-text-muted">
                              {st.city}
                            </span>
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-[84px] rounded-full bg-background-subtle overflow-hidden shrink-0 hidden sm:block">
                                <div
                                  className="h-full bg-primary rounded-full"
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>
                              <span className="font-display text-[14px] font-extrabold leading-[20px] text-text tnum whitespace-nowrap">
                                {formatInrCompactFromLakh(st.netSalesLakh)}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-right text-[14px] font-semibold leading-[20px] text-text tnum whitespace-nowrap">
                            {st.orders.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 px-2 text-right text-[14px] font-semibold leading-[20px] text-text tnum whitespace-nowrap">
                            ₹{st.aovInr}
                          </td>
                          <td
                            className={cn(
                              "py-3 px-2 text-right text-[14px] font-semibold leading-[20px] tnum whitespace-nowrap",
                              st.makeTimeAlert ? "text-error" : "text-text",
                            )}
                          >
                            {st.makeTime}
                          </td>
                          <td className="py-3 px-2 text-right text-[14px] font-semibold leading-[20px] tnum whitespace-nowrap">
                            <span
                              className={
                                st.rating < 4.3 ? "text-warning" : "text-text"
                              }
                            >
                              ★ {st.rating.toFixed(1)}
                            </span>
                          </td>
                          <td
                            className={cn(
                              "py-3 pl-2 pr-5 text-right text-[14px] font-bold leading-[20px] tnum whitespace-nowrap",
                              st.deltaAugPct >= 0 ? "text-success" : "text-error",
                            )}
                          >
                            {st.deltaAugPct >= 0 ? "▲" : "▼"}{" "}
                            {Math.abs(st.deltaAugPct).toFixed(1)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Right: Selected Store Inspector */}
            <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-text-muted truncate">
                    {selected.code} · {selected.tierLabel} · {selected.manager}
                  </p>
                  <h2 className="font-display font-black text-[28px] leading-[32px] tracking-[-0.03em] text-text mt-1 truncate">
                    {selected.name}
                  </h2>
                </div>
                <span className="inline-flex items-center rounded-[12px] bg-success-surface text-success px-2.5 py-1 text-[12px] font-bold tnum shrink-0">
                  #{selected.rank} of {sortedStores.length}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[12px] bg-background-subtle p-3.5 flex flex-col gap-1">
                  <span className="block text-[12px] font-medium text-text-muted">
                    Net sales
                  </span>
                  <span className="block text-[18px] leading-[24px] font-display font-extrabold text-text tnum">
                    {formatInrCompactFromLakh(selected.netSalesLakh)}
                  </span>
                  <span
                    className={cn(
                      "text-[12px] font-bold tnum",
                      selected.deltaAugPct >= 0 ? "text-success" : "text-error",
                    )}
                  >
                    {selected.deltaAugPct >= 0 ? "▲" : "▼"}{" "}
                    {Math.abs(selected.deltaAugPct).toFixed(1)}% vs prior
                  </span>
                </div>

                <div className="rounded-[12px] bg-background-subtle p-3.5 flex flex-col gap-1">
                  <span className="block text-[12px] font-medium text-text-muted">
                    Orders
                  </span>
                  <span className="block text-[18px] leading-[24px] font-display font-extrabold text-text tnum">
                    {selected.orders.toLocaleString("en-IN")}
                  </span>
                  <span
                    className={cn(
                      "text-[12px] font-bold tnum",
                      selected.ordersDeltaPct >= 0 ? "text-success" : "text-error",
                    )}
                  >
                    {selected.ordersDeltaPct >= 0 ? "▲" : "▼"}{" "}
                    {Math.abs(selected.ordersDeltaPct)}%
                  </span>
                </div>

                <div className="rounded-[12px] bg-background-subtle p-3.5 flex flex-col gap-1">
                  <span className="block text-[12px] font-medium text-text-muted">
                    AOV
                  </span>
                  <span className="block text-[18px] leading-[24px] font-display font-extrabold text-text tnum">
                    ₹{selected.aovInr}
                  </span>
                  <span
                    className={cn(
                      "text-[12px] font-bold tnum",
                      selected.aovDeltaPct >= 0 ? "text-success" : "text-error",
                    )}
                  >
                    {selected.aovDeltaPct >= 0 ? "▲" : "▼"}{" "}
                    {Math.abs(selected.aovDeltaPct)}%
                  </span>
                </div>

                <div className="rounded-[12px] bg-background-subtle p-3.5 flex flex-col gap-1">
                  <span className="block text-[12px] font-medium text-text-muted">
                    Make time
                  </span>
                  <span className="block text-[18px] leading-[24px] font-display font-extrabold text-text tnum">
                    {selected.makeTime}
                  </span>
                  <span className="text-[12px] font-bold text-warning tnum">
                    Target {selected.makeTimeTarget}
                  </span>
                </div>
              </div>

              {/* Hourly Sales Bar Chart */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[14px] font-extrabold text-text">
                    Sales by hour · avg day
                  </span>
                  <span className="font-medium text-text-muted">{peakLabel}</span>
                </div>

                {hourlyData.some((d) => d.val > 0) ? (
                  <div className="h-28 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={hourlyData}
                        margin={{ top: 4, right: 6, left: 6, bottom: 0 }}
                      >
                        <XAxis
                          dataKey="hour"
                          interval={0}
                          ticks={["7a", "10a", "1p", "4p", "7p", "10p"]}
                          tick={{ fontSize: 11, fill: "#55647a" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const d = payload[0].payload as (typeof hourlyData)[number];
                            return (
                              <BruviChartTooltipCard
                                items={[{ label: d.hour, value: `${d.val} orders` }]}
                              />
                            );
                          }}
                        />
                        <Bar dataKey="val" radius={[4, 4, 0, 0]}>
                          {hourlyData.map((entry) => (
                            <Cell
                              key={entry.hour}
                              fill={entry.isPeak ? "#0f2340" : "#a9d8f3"}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-[12px] text-text-muted py-4 text-center">
                    No hourly order volume in this range.
                  </p>
                )}
              </div>

              {/* Top Products */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[14px] font-extrabold text-text">
                    Top products
                  </span>
                  <span className="font-medium text-text-muted">Share of drinks</span>
                </div>
                {selected.topProducts.length === 0 ? (
                  <p className="text-[12px] text-text-muted py-2">
                    No product sales recorded for this store.
                  </p>
                ) : (
                  selected.topProducts.map((p) => (
                    <div
                      key={p.name}
                      className="flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            "h-9 w-9 rounded-[8px] flex items-center justify-center shrink-0 overflow-hidden",
                            p.tone === "coffee"
                              ? "bg-category-coffee-surface text-category-coffee"
                              : "bg-category-matcha-surface text-category-matcha",
                          )}
                        >
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <BruviIcon
                              name={p.tone === "coffee" ? "coffee" : "leaf"}
                              size={16}
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-text truncate">
                            {p.name}
                          </p>
                          <p className="text-[12px] font-medium text-text-muted tnum">
                            {p.sold.toLocaleString("en-IN")} sold
                          </p>
                        </div>
                      </div>
                      <span className="text-[14px] font-extrabold text-text tnum">
                        {p.sharePct}%
                      </span>
                    </div>
                  ))
                )}
              </div>

              <Button
                asChild
                variant="workspace"
                size="compact"
                className="h-10 rounded-[12px] text-[14px] font-bold"
              >
                <Link href="/stores">Open {selected.name} report</Link>
              </Button>
            </Card>
          </div>
      ) : null}
    </div>
  );
}
