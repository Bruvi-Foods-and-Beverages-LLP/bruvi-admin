"use client";

import * as React from "react";
import Link from "next/link";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AnalyticsModuleHeader,
  AnalyticsRangeSelect,
  AnalyticsTabBar,
} from "@/components/analytics/analytics-header-and-tabs";
import {
  BruviSparkline,
  StackedPercentageBar,
} from "@/components/charts/bruvi-chart-primitives";
import {
  ModuleEmptyState,
  ModuleQueryBody,
} from "@/components/feedback/module-state";
import {
  downloadAnalyticsCsv,
  useAnalytics,
  type AnalyticsRange,
  type ProductsAnalyticsPayload,
} from "@/lib/analytics/use-analytics";
import { cn } from "@/lib/utils/cn";

export function ProductAnalyticsView() {
  const [days, setDays] = React.useState<AnalyticsRange>(30);
  const [notice, setNotice] = React.useState<string | null>(null);

  const query = useAnalytics<ProductsAnalyticsPayload>("products", { days });
  const data = query.data;

  const drinkMix = data?.drinkMix ?? [];
  const addons = data?.addons ?? [];
  const topTrends = data?.topTrends ?? [];
  const totalUnits = drinkMix.reduce((sum, t) => sum + (t.units ?? 0), 0);
  const heroTile = drinkMix[0] ?? null;

  const handleExport = () => {
    if (!data) return;
    downloadAnalyticsCsv(`product-analytics-${days}d.csv`, [
      ["Section", "Name", "Metric 1", "Metric 2", "Metric 3"],
      ...drinkMix.map((d) => [
        "Drink Mix",
        d.name,
        `${d.sharePct}%`,
        `${d.units} units`,
        d.category,
      ]),
      ...addons.map((a) => [
        "Add-on",
        a.name,
        `${a.attachPct}%`,
        a.revenueLabel,
        a.note,
      ]),
      ...topTrends.map((t) => [
        "Top Trend",
        t.name,
        `${t.sold} sold`,
        `${t.deltaPct}%`,
        t.weeklyPoints.join("/"),
      ]),
    ]);
    setNotice(`Exported ${days}-day Product Analytics CSV`);
    setTimeout(() => setNotice(null), 2400);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <AnalyticsModuleHeader
        overline={`ANALYTICS · LAST ${days} DAYS VS PRIOR PERIOD`}
        title="Product analytics"
        actions={
          <>
            <AnalyticsRangeSelect value={days} onChange={setDays} />
            <Button
              variant="workspace"
              size="compact"
              disabled={!data || (drinkMix.length === 0 && topTrends.length === 0)}
              onClick={handleExport}
            >
              Export CSV
            </Button>
            <Button asChild size="compact">
              <Link href="/catalog">Manage catalog</Link>
            </Button>
          </>
        }
      />

      <AnalyticsTabBar active="products" />

      {notice && (
        <div className="rounded-[12px] border border-info/30 bg-info-surface px-4 py-2.5 text-[13px] font-bold text-info">
          {notice}
        </div>
      )}

      {query.isLoading ? (
        <ModuleQueryBody label="Loading product analytics..." />
      ) : query.isError ? (
        <ModuleQueryBody
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : drinkMix.length === 0 && addons.length === 0 && topTrends.length === 0 ? (
        <Card className="rounded-[16px] shadow-none">
          <ModuleEmptyState
            icon="coffee"
            title="No product analytics yet"
            description="Category mix, add-on attach rates, and top drink trends appear once orders settle."
          />
        </Card>
      ) : (
        <>
        {/* Top Row: Drink Mix Bento + Add-on Attach Rate */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-5 items-stretch">
          <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-sans text-[16px] font-extrabold text-text">
                  Drink mix
                </h2>
                <p className="text-[12px] text-text-muted">
                  Share of {totalUnits.toLocaleString("en-IN")} drinks sold in last{" "}
                  {days}d
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-category-coffee" />
                  Vietnamese
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-category-matcha" />
                  Matcha
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-matcha-500" />
                  LAB
                </span>
              </div>
            </div>

            {!heroTile ? (
              <ModuleEmptyState
                icon="coffee"
                title="No drink mix data"
                description="Sold items will populate category tiles here."
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {/* Hero Tile */}
                <div className="col-span-2 row-span-2 rounded-[16px] bg-surface-inverse text-white p-4 flex flex-col justify-between min-h-[172px]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[14px] font-extrabold">
                        {heroTile.name}
                      </p>
                      <p className="text-[11px] text-text-inverse-muted mt-0.5">
                        {heroTile.subtitle}
                      </p>
                    </div>
                    <div className="h-9 w-9 rounded-[8px] bg-white/10 flex items-center justify-center shrink-0">
                      <BruviIcon name="coffee" size={18} />
                    </div>
                  </div>
                  <span className="text-price-l font-display font-extrabold tnum">
                    {heroTile.sharePct}%
                  </span>
                </div>

                {/* Secondary Tiles */}
                {drinkMix.slice(1).map((tile) => (
                  <div
                    key={tile.id}
                    className={cn(
                      "rounded-[16px] p-3.5 flex flex-col justify-between min-h-[82px]",
                      tile.category === "Vietnamese" && "bg-surface-warm",
                      tile.category === "Matcha" && "bg-category-matcha-surface",
                      tile.category === "LAB" && "bg-category-matcha-surface",
                      tile.category === "Other" && "bg-background-subtle",
                    )}
                  >
                    <p className="text-[12px] font-bold text-text leading-snug">
                      {tile.name}
                    </p>
                    <span
                      className={cn(
                        "text-[18px] font-display font-extrabold tnum mt-2",
                        tile.category === "Vietnamese" && "text-category-coffee",
                        (tile.category === "Matcha" || tile.category === "LAB") &&
                          "text-category-matcha",
                        tile.category === "Other" && "text-text",
                      )}
                    >
                      {tile.sharePct}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Add-on attach rate
              </h2>
              <p className="text-[12px] text-text-muted">
                % of drinks with the add-on · add-on revenue
              </p>
            </div>

            {addons.length === 0 ? (
              <ModuleEmptyState
                icon="coffee"
                title="No add-ons attached"
                description="Modifier and add-on attachment rates appear here."
              />
            ) : (
              <div className="flex flex-col gap-4">
                {addons.map((row) => (
                  <div key={row.name} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-bold text-text truncate">
                        {row.name}
                      </span>
                      <div className="flex items-center gap-3 shrink-0 tnum">
                        <span className="text-[12px] text-text-muted">
                          {row.revenueLabel}
                        </span>
                        <span className="font-extrabold text-text w-9 text-right">
                          {row.attachPct}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-background-subtle overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${Math.min(100, row.attachPct * 2.2)}%` }}
                      />
                    </div>
                    <span
                      className={cn(
                        "text-[11px]",
                        row.noteTone === "warning" && "text-warning font-semibold",
                        row.noteTone === "error" && "text-error font-semibold",
                        row.noteTone === "muted" && "text-text-muted",
                      )}
                    >
                      {row.note}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Bottom Row: Modifier Choices + Top 5 Trend */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-5 items-start">
          <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Modifier choices
              </h2>
              <p className="text-[12px] text-text-muted">
                Share of drinks by option · last {days}d
              </p>
            </div>

            {addons.length === 0 ? (
              <ModuleEmptyState
                icon="coffee"
                title="No modifier breakdown yet"
                description="Modifier attach shares will render once customized drinks are sold."
              />
            ) : (
              <div className="flex flex-col gap-3">
                {addons.map((row, idx) => {
                  const attach = Math.min(100, Math.max(0, row.attachPct));
                  const barColors = [
                    "bg-primary",
                    "bg-accent",
                    "bg-category-coffee",
                    "bg-category-matcha",
                  ];
                  return (
                    <div
                      key={row.name}
                      className="grid grid-cols-[110px_1fr_92px] items-center gap-3 text-[12px]"
                    >
                      <span className="font-semibold text-text-secondary truncate">
                        {row.name}
                      </span>
                      <StackedPercentageBar
                        heightClass="h-6"
                        segments={[
                          {
                            label: attach >= 18 ? `${attach}%` : "",
                            pct: attach,
                            colorClass: barColors[idx % barColors.length],
                          },
                          {
                            label: "",
                            pct: Math.max(0, 100 - attach),
                            colorClass: "bg-background-subtle",
                          },
                        ]}
                      />
                      <span className="text-[11px] text-text-muted text-right truncate tnum">
                        {row.revenueLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {addons[0] && (
              <p className="pt-2 border-t border-border text-[12px] text-text-muted">
                Top modifier: {addons[0].name} at {addons[0].attachPct}% attach rate (
                {addons[0].revenueLabel}).
              </p>
            )}
          </Card>

          <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Top 5 trend
              </h2>
              <p className="text-[12px] text-text-muted">
                Units sold in last {days}d · weekly trend · Δ vs prior
              </p>
            </div>

            {topTrends.length === 0 ? (
              <ModuleEmptyState
                icon="coffee"
                title="No trending products yet"
                description="Weekly unit sparklines will appear once items sell."
              />
            ) : (
              <div className="flex flex-col divide-y divide-border">
                {topTrends.map((item) => (
                  <div
                    key={item.name}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-8 w-8 rounded-[8px] bg-surface-warm text-category-coffee flex items-center justify-center shrink-0">
                        <BruviIcon name="coffee" size={15} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-text truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-text-muted tnum">
                          {item.sold.toLocaleString("en-IN")} sold
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <BruviSparkline
                        points={
                          item.weeklyPoints.length >= 2
                            ? item.weeklyPoints
                            : [0, item.sold]
                        }
                        positive={item.deltaPct >= 0}
                      />
                      <span
                        className={cn(
                          "text-[12px] font-extrabold tnum w-11 text-right",
                          item.deltaPct >= 0 ? "text-success" : "text-error",
                        )}
                      >
                        {item.deltaPct >= 0 ? "▲" : "▼"}{" "}
                        {Math.abs(item.deltaPct)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
        </>
      )}
    </div>
  );
}
