"use client";

import * as React from "react";
import Link from "next/link";
import {
  CartesianGrid,
  Cell,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { BruviIcon } from "@/components/icons";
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
  type ContributionAnalyticsPayload,
} from "@/lib/analytics/use-analytics";
import { MenuEngineeringClass } from "@/types/analytics";
import { cn } from "@/lib/utils/cn";

function ClassBadge({ cls }: { cls: MenuEngineeringClass }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold",
        cls === "Star" && "bg-success-surface text-success",
        cls === "Plowhorse" && "bg-info-surface text-info",
        cls === "Puzzle" && "bg-warning-surface text-warning",
        cls === "Dog" && "bg-error-surface text-error",
      )}
    >
      {cls}
    </span>
  );
}

const DOT_COLOR: Record<MenuEngineeringClass, string> = {
  Star: "#1f7a4d",
  Plowhorse: "#22629e",
  Puzzle: "#9a5b00",
  Dog: "#c0352b",
};

export function ProductContributionView() {
  const [days, setDays] = React.useState<AnalyticsRange>(30);
  const [notice, setNotice] = React.useState<string | null>(null);

  const query = useAnalytics<ContributionAnalyticsPayload>("contribution", {
    days,
  });
  const items = React.useMemo(
    () => query.data?.items ?? [],
    [query.data?.items],
  );

  const stats = React.useMemo(() => {
    if (items.length === 0) {
      return {
        avgMix: 10,
        avgMargin: 75,
        xMax: 25,
        yMin: 50,
        yMax: 90,
        totalCmLakh: 0,
        weightedMargin: 0,
        highlightItem: null as ContributionAnalyticsPayload["items"][number] | null,
      };
    }
    const avgMix =
      Math.round(
        (items.reduce((s, i) => s + i.mixSharePct, 0) / items.length) * 10,
      ) / 10;
    const totalRev = items.reduce((s, i) => s + i.priceInr * i.units, 0);
    const totalCmInr = items.reduce(
      (s, i) => s + (i.priceInr - i.foodCostInr) * i.units,
      0,
    );
    const weightedMargin =
      totalRev > 0 ? Math.round((totalCmInr / totalRev) * 1000) / 10 : 75;
    const xMax = Math.max(
      20,
      Math.ceil(Math.max(...items.map((i) => i.mixSharePct), 10) * 1.15),
    );
    const minM = Math.min(...items.map((i) => i.cmPct), weightedMargin - 10);
    const maxM = Math.max(...items.map((i) => i.cmPct), weightedMargin + 5);
    const yMin = Math.max(0, Math.floor((minM - 5) / 5) * 5);
    const yMax = Math.min(100, Math.ceil((maxM + 5) / 5) * 5);
    const totalCmLakh = items.reduce((s, i) => s + i.totalCmLakh, 0);
    const highlightItem =
      items.find((i) => i.classification === "Puzzle") ?? items[0];

    return {
      avgMix,
      avgMargin: weightedMargin,
      xMax,
      yMin,
      yMax,
      totalCmLakh,
      weightedMargin,
      highlightItem,
    };
  }, [items]);

  const scatterPoints = React.useMemo(
    () =>
      items.map((p) => ({
        name: p.shortName || p.name,
        mix: p.mixSharePct,
        margin: p.cmPct,
        classification: p.classification,
      })),
    [items],
  );

  const handleExport = () => {
    if (items.length === 0) return;
    downloadAnalyticsCsv(`product-contribution-${days}d.csv`, [
      ["Product", "Price (INR)", "Food Cost (INR)", "CM %", "Units", "Total CM (Lakh)", "Mix Share %", "Class"],
      ...items.map((r) => [
        r.name,
        r.priceInr,
        r.foodCostInr,
        r.cmPct,
        r.units,
        r.totalCmLakh,
        r.mixSharePct,
        r.classification,
      ]),
    ]);
    setNotice(`Exported ${items.length}-product Contribution CSV`);
    setTimeout(() => setNotice(null), 2400);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <AnalyticsModuleHeader
        overline={`ANALYTICS · LAST ${days} DAYS`}
        title="Product contribution"
        actions={
          <>
            <AnalyticsRangeSelect value={days} onChange={setDays} />
            <Button
              variant="workspace"
              size="compact"
              disabled={items.length === 0}
              onClick={handleExport}
            >
              Export CSV
            </Button>
            <Button asChild size="compact">
              <Link href="/recipes">Open menu engineering</Link>
            </Button>
          </>
        }
      />

      <AnalyticsTabBar active="contribution" />

      {notice && (
        <div className="rounded-[12px] border border-info/30 bg-info-surface px-4 py-2.5 text-[13px] font-bold text-info">
          {notice}
        </div>
      )}

      {query.isLoading ? (
        <ModuleQueryBody label="Loading product contribution..." />
      ) : query.isError ? (
        <ModuleQueryBody
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        <Card className="rounded-[16px] shadow-none">
          <ModuleEmptyState
            icon="coffee"
            title="No contribution data yet"
            description="Product margins, recipe costs, and menu engineering quadrants appear once orders settle."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-5 items-start">
          {/* Left: Contribution Table */}
          <Card className="rounded-[16px] shadow-none overflow-hidden">
            <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-sans text-[16px] font-extrabold text-text">
                  Contribution margin by product
                </h2>
                <p className="text-[12px] text-text-muted">
                  Last {days}d · unit price · recipe food cost
                </p>
              </div>
              <span className="text-[12px] font-bold text-primary">
                {items.length} products
              </span>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse">
                <thead>
                  <tr className="border-b border-border bg-background-subtle/50 text-left text-[11px] font-bold uppercase tracking-wider text-text-muted">
                    <th className="py-3 pl-5 pr-2">Product</th>
                    <th className="py-3 px-2 text-right">Price</th>
                    <th className="py-3 px-2 text-right">Food cost</th>
                    <th className="py-3 px-2 text-right">CM %</th>
                    <th className="py-3 px-2 text-right">Units</th>
                    <th className="py-3 px-2 text-right">Total CM</th>
                    <th className="py-3 pl-2 pr-5 text-right">Class</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-background-subtle/60 transition-colors"
                    >
                      <td className="py-3 pl-5 pr-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "h-8 w-8 rounded-[8px] flex items-center justify-center shrink-0",
                              row.tone === "coffee" &&
                                "bg-surface-warm text-category-coffee",
                              row.tone === "matcha" &&
                                "bg-category-matcha-surface text-category-matcha",
                              row.tone === "food" &&
                                "bg-warning-surface text-warning",
                            )}
                          >
                            <BruviIcon
                              name={
                                row.tone === "matcha"
                                  ? "leaf"
                                  : row.tone === "food"
                                    ? "pastry"
                                    : "coffee"
                              }
                              size={15}
                            />
                          </div>
                          <span className="text-[13px] font-bold text-text">
                            {row.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right text-[13px] font-semibold text-text tnum">
                        ₹{row.priceInr}
                      </td>
                      <td className="py-3 px-2 text-right text-[12px] text-text-secondary tnum">
                        ₹{row.foodCostInr.toFixed(2)}
                      </td>
                      <td
                        className={cn(
                          "py-3 px-2 text-right text-[13px] font-extrabold tnum",
                          row.cmPct >= stats.avgMargin
                            ? "text-success"
                            : row.cmPct >= 65
                              ? "text-text"
                              : "text-error",
                        )}
                      >
                        {row.cmPct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-2 text-right text-[12px] text-text-secondary tnum">
                        {row.units.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-2 text-right text-[13px] font-extrabold text-text tnum">
                        ₹{row.totalCmLakh.toFixed(2)} L
                      </td>
                      <td className="py-3 pl-2 pr-5 text-right">
                        <ClassBadge cls={row.classification} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3.5 border-t border-border flex flex-wrap items-center justify-between gap-2 text-[12px] bg-background-subtle/30">
              <span className="text-text-muted">
                Avg margin (revenue-weighted) · {stats.weightedMargin.toFixed(1)}%
              </span>
              <span className="tnum">
                <span className="text-text-muted mr-3">Total CM</span>
                <strong className="text-[14px] font-extrabold text-text">
                  ₹{stats.totalCmLakh.toFixed(2)} L
                </strong>
              </span>
            </div>
          </Card>

          {/* Right: 4-Quadrant Menu Engineering Scatter */}
          <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Menu engineering
              </h2>
              <p className="text-[12px] text-text-muted">
                Popularity (mix share) × contribution margin
              </p>
            </div>

            <div className="relative h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 12, right: 12, bottom: 16, left: -16 }}>
                  <CartesianGrid stroke="#dce2ea" strokeDasharray="3 3" />
                  {/* 4 Quadrants */}
                  <ReferenceArea
                    x1={0}
                    x2={stats.avgMix}
                    y1={stats.avgMargin}
                    y2={stats.yMax}
                    fill="#fdf0d8"
                    fillOpacity={0.45}
                  />
                  <ReferenceArea
                    x1={stats.avgMix}
                    x2={stats.xMax}
                    y1={stats.avgMargin}
                    y2={stats.yMax}
                    fill="#e3f4ea"
                    fillOpacity={0.55}
                  />
                  <ReferenceArea
                    x1={0}
                    x2={stats.avgMix}
                    y1={stats.yMin}
                    y2={stats.avgMargin}
                    fill="#fce8e6"
                    fillOpacity={0.45}
                  />
                  <ReferenceArea
                    x1={stats.avgMix}
                    x2={stats.xMax}
                    y1={stats.yMin}
                    y2={stats.avgMargin}
                    fill="#e4f0fa"
                    fillOpacity={0.45}
                  />
                  <ReferenceLine
                    x={stats.avgMix}
                    stroke="#7f8ca0"
                    strokeDasharray="4 4"
                  />
                  <ReferenceLine
                    y={stats.avgMargin}
                    stroke="#7f8ca0"
                    strokeDasharray="4 4"
                  />
                  <XAxis
                    type="number"
                    dataKey="mix"
                    domain={[0, stats.xMax]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 10, fill: "#55647a" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="number"
                    dataKey="margin"
                    domain={[stats.yMin, stats.yMax]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 10, fill: "#55647a" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <ZAxis range={[64, 64]} />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as (typeof scatterPoints)[number];
                      return (
                        <BruviChartTooltipCard
                          title={`${d.name} (${d.classification})`}
                          items={[
                            { label: "Mix share", value: `${d.mix}%` },
                            { label: "CM %", value: `${d.margin}%` },
                          ]}
                        />
                      );
                    }}
                  />
                  <Scatter data={scatterPoints}>
                    {scatterPoints.map((pt) => (
                      <Cell
                        key={pt.name}
                        fill={DOT_COLOR[pt.classification]}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>

            <p className="text-[11px] text-text-muted leading-relaxed">
              Dashed lines at {stats.avgMix}% avg mix and{" "}
              {stats.avgMargin.toFixed(1)}% weighted CM.
            </p>

            {stats.highlightItem && (
              <div className="rounded-[12px] bg-warning-surface p-3.5 flex flex-col gap-1">
                <p className="text-[13px] font-extrabold text-text">
                  {stats.highlightItem.name} is a{" "}
                  {stats.highlightItem.classification}
                </p>
                <p className="text-[12px] text-text-secondary leading-relaxed">
                  {stats.highlightItem.cmPct.toFixed(1)}% margin at{" "}
                  {stats.highlightItem.mixSharePct.toFixed(1)}% mix share across{" "}
                  {stats.highlightItem.units.toLocaleString("en-IN")} units.
                </p>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
