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
  type ProfitabilityAnalyticsPayload,
} from "@/lib/analytics/use-analytics";
import { cn } from "@/lib/utils/cn";

export function StoreProfitabilityView() {
  const [days, setDays] = React.useState<AnalyticsRange>(30);
  const [selectedStoreId, setSelectedStoreId] = React.useState<string>("");
  const [displayMode, setDisplayMode] = React.useState<"pct" | "inr">("pct");
  const [notice, setNotice] = React.useState<string | null>(null);

  const query = useAnalytics<ProfitabilityAnalyticsPayload>("profitability", {
    days,
  });
  const stores = React.useMemo(
    () => query.data?.stores ?? [],
    [query.data?.stores],
  );

  const selectedStore =
    stores.find((s) => s.id === selectedStoreId) ?? stores[0] ?? null;

  const networkTotals = React.useMemo(() => {
    const rev = stores.reduce((s, r) => s + r.revenueLakh, 0);
    const ebitda = stores.reduce((s, r) => s + r.ebitdaLakh, 0);
    if (rev <= 0) {
      return { rev: 0, cogsPct: 0, labourPct: 0, rentPct: 0, otherPct: 0, ebitda: 0, ebitdaPct: 0 };
    }
    const wAvg = (pick: (r: (typeof stores)[number]) => number) =>
      Math.round(
        stores.reduce((s, r) => s + (r.revenueLakh * pick(r)) / 100, 0) /
          rev *
          100,
      );
    return {
      rev,
      cogsPct: wAvg((r) => r.cogsPct),
      labourPct: wAvg((r) => r.labourPct),
      rentPct: wAvg((r) => r.rentPct),
      otherPct: wAvg((r) => r.otherPct),
      ebitda,
      ebitdaPct: Math.round((ebitda / rev) * 1000) / 10,
    };
  }, [stores]);

  const waterfallData = React.useMemo(() => {
    if (!selectedStore) return [];
    const rev = selectedStore.revenueLakh;
    const cogs = Number(((rev * selectedStore.cogsPct) / 100).toFixed(2));
    const labour = Number(((rev * selectedStore.labourPct) / 100).toFixed(2));
    const rent = Number(((rev * selectedStore.rentPct) / 100).toFixed(2));
    const other = Number(((rev * selectedStore.otherPct) / 100).toFixed(2));
    const ebitda = selectedStore.ebitdaLakh;

    const afterCogs = Math.max(0, rev - cogs);
    const afterLabour = Math.max(0, afterCogs - labour);
    const afterRent = Math.max(0, afterLabour - rent);

    return [
      { step: "Sales", base: 0, value: rev, label: `₹${rev.toFixed(2)} L`, color: "#0f2340" },
      { step: "COGS", base: afterCogs, value: cogs, label: `−₹${cogs.toFixed(2)} L`, color: "#6b4430" },
      { step: "Labour", base: afterLabour, value: labour, label: `−₹${labour.toFixed(2)} L`, color: "#6b4430" },
      { step: "Rent", base: afterRent, value: rent, label: `−₹${rent.toFixed(2)} L`, color: "#6b4430" },
      { step: "Other", base: Math.max(0, ebitda), value: other, label: `−₹${other.toFixed(2)} L`, color: "#6b4430" },
      { step: "EBITDA", base: 0, value: Math.max(0, ebitda), label: `₹${ebitda.toFixed(2)} L`, color: "#1f7a4d" },
    ];
  }, [selectedStore]);

  const underperformers = React.useMemo(
    () => stores.filter((s) => s.ebitdaPct < 12),
    [stores],
  );

  const fmtCell = (pct: number, revLakh: number) =>
    displayMode === "pct"
      ? `${pct}%`
      : `₹${((revLakh * pct) / 100).toFixed(2)} L`;

  const handleExport = () => {
    if (stores.length === 0) return;
    downloadAnalyticsCsv(`store-profitability-${days}d.csv`, [
      ["Store", "Revenue (Lakh)", "COGS %", "Labour %", "Rent %", "Other %", "EBITDA (Lakh)", "EBITDA %"],
      ...stores.map((r) => [
        r.storeName,
        r.revenueLakh,
        r.cogsPct,
        r.labourPct,
        r.rentPct,
        r.otherPct,
        r.ebitdaLakh,
        r.ebitdaPct,
      ]),
    ]);
    setNotice(`Exported ${stores.length}-store Profitability CSV`);
    setTimeout(() => setNotice(null), 2400);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <AnalyticsModuleHeader
        overline={`ANALYTICS · LAST ${days} DAYS P&L-LITE · PROVISIONAL`}
        title="Store profitability"
        actions={
          <>
            <AnalyticsRangeSelect value={days} onChange={setDays} />
            <Button
              variant="workspace"
              size="compact"
              disabled={stores.length === 0}
              onClick={handleExport}
            >
              Export CSV
            </Button>
            <Button asChild size="compact">
              <Link href="/finance/settlements">Share with finance</Link>
            </Button>
          </>
        }
      />

      <AnalyticsTabBar active="profitability" />

      {notice && (
        <div className="rounded-[12px] border border-info/30 bg-info-surface px-4 py-2.5 text-[13px] font-bold text-info">
          {notice}
        </div>
      )}

      {query.isLoading ? (
        <ModuleQueryBody label="Loading store profitability..." />
      ) : query.isError ? (
        <ModuleQueryBody
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : stores.length === 0 ? (
        <Card className="rounded-[16px] shadow-none">
          <ModuleEmptyState
            icon="store"
            title="No store profitability data yet"
            description="Store P&L-lite breakdowns and EBITDA waterfalls appear once orders settle."
          />
        </Card>
      ) : selectedStore ? (
          <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-5 items-start">
            {/* Left: P&L-Lite by Store */}
            <Card className="rounded-[16px] shadow-none overflow-hidden">
              <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-sans text-[16px] font-extrabold text-text">
                    P&amp;L-lite by store
                  </h2>
                  <p className="text-[12px] text-text-muted">
                    Last {days}d · costs as % of store net revenue · sorted by EBITDA %
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDisplayMode((m) => (m === "pct" ? "inr" : "pct"))
                  }
                  className="text-[12px] font-bold text-primary hover:underline cursor-pointer self-start sm:self-auto"
                >
                  Show {displayMode === "pct" ? "₹" : "%"}
                </button>
              </div>

              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-background-subtle/50 text-left text-[11px] font-bold uppercase tracking-wider text-text-muted">
                      <th className="py-2.5 pl-5 pr-2">Store</th>
                      <th className="py-2.5 px-2 text-right">Revenue</th>
                      <th className="py-2.5 px-2 text-right">COGS</th>
                      <th className="py-2.5 px-2 text-right">Labour</th>
                      <th className="py-2.5 px-2 text-right">Rent</th>
                      <th className="py-2.5 px-2 text-right">Other</th>
                      <th className="py-2.5 px-2 text-right">EBITDA</th>
                      <th className="py-2.5 pl-2 pr-5 text-right">EBITDA %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {stores.map((row) => {
                      const active = row.id === selectedStore.id;
                      const barColor =
                        row.ebitdaPct >= 12
                          ? "bg-primary"
                          : row.ebitdaPct >= 10
                            ? "bg-warning"
                            : "bg-error";
                      return (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedStoreId(row.id)}
                          className={cn(
                            "cursor-pointer transition-colors",
                            active
                              ? "bg-surface-brand/70"
                              : "hover:bg-background-subtle/60",
                          )}
                        >
                          <td className="py-2.5 pl-5 pr-2 text-[13px] font-bold text-text whitespace-nowrap">
                            {row.storeName}
                          </td>
                          <td className="py-2.5 px-2 text-right text-[13px] font-bold text-text tnum">
                            ₹{row.revenueLakh.toFixed(2)} L
                          </td>
                          <td className="py-2.5 px-2 text-right text-[12px] text-text-secondary tnum">
                            {fmtCell(row.cogsPct, row.revenueLakh)}
                          </td>
                          <td
                            className={cn(
                              "py-2.5 px-2 text-right text-[12px] font-semibold tnum",
                              row.labourPct >= 28
                                ? "text-warning"
                                : "text-text-secondary",
                            )}
                          >
                            {fmtCell(row.labourPct, row.revenueLakh)}
                          </td>
                          <td
                            className={cn(
                              "py-2.5 px-2 text-right text-[12px] font-semibold tnum",
                              row.rentPct >= 24
                                ? "text-warning"
                                : "text-text-secondary",
                            )}
                          >
                            {fmtCell(row.rentPct, row.revenueLakh)}
                          </td>
                          <td className="py-2.5 px-2 text-right text-[12px] text-text-secondary tnum">
                            {fmtCell(row.otherPct, row.revenueLakh)}
                          </td>
                          <td className="py-2.5 px-2 text-right text-[13px] font-extrabold text-text tnum">
                            ₹{row.ebitdaLakh.toFixed(2)} L
                          </td>
                          <td className="py-2.5 pl-2 pr-5">
                            <div className="flex items-center justify-end gap-2">
                              <div className="h-2 w-16 rounded-full bg-background-subtle overflow-hidden hidden sm:block">
                                <div
                                  className={cn("h-full rounded-full", barColor)}
                                  style={{
                                    width: `${Math.min(100, Math.max(0, row.ebitdaPct * 4))}%`,
                                  }}
                                />
                              </div>
                              <span
                                className={cn(
                                  "text-[12px] font-extrabold tnum w-10 text-right",
                                  row.ebitdaPct >= 14
                                    ? "text-success"
                                    : row.ebitdaPct >= 12
                                      ? "text-text"
                                      : row.ebitdaPct >= 10
                                        ? "text-warning"
                                        : "text-error",
                                )}
                              >
                                {row.ebitdaPct}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-border bg-background-subtle/50 font-extrabold text-[13px] text-text tnum">
                      <td className="py-3 pl-5 pr-2">Network</td>
                      <td className="py-3 px-2 text-right">
                        ₹{networkTotals.rev.toFixed(2)} L
                      </td>
                      <td className="py-3 px-2 text-right">
                        {networkTotals.cogsPct}%
                      </td>
                      <td className="py-3 px-2 text-right">
                        {networkTotals.labourPct}%
                      </td>
                      <td className="py-3 px-2 text-right">
                        {networkTotals.rentPct}%
                      </td>
                      <td className="py-3 px-2 text-right">
                        {networkTotals.otherPct}%
                      </td>
                      <td className="py-3 px-2 text-right">
                        ₹{networkTotals.ebitda.toFixed(2)} L
                      </td>
                      <td className="py-3 pl-2 pr-5 text-right">
                        {networkTotals.ebitdaPct}%
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Card>

            {/* Right: Waterfall Chart + Underperformers */}
            <div className="flex flex-col gap-5">
              <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-sans text-[16px] font-extrabold text-text">
                      {selectedStore.storeName} · {days}d
                    </h2>
                    <p className="text-[12px] text-text-muted">
                      Revenue to EBITDA, ₹ lakh
                    </p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tnum",
                      selectedStore.ebitdaPct >= 12
                        ? "bg-success-surface text-success"
                        : "bg-warning-surface text-warning",
                    )}
                  >
                    EBITDA {selectedStore.ebitdaPct}%
                  </span>
                </div>

                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={waterfallData}
                      margin={{ top: 12, right: 0, left: 0, bottom: 0 }}
                    >
                      <XAxis
                        dataKey="step"
                        tick={{ fontSize: 11, fill: "#55647a" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0].payload as (typeof waterfallData)[number];
                          return (
                            <BruviChartTooltipCard
                              items={[{ label: d.step, value: d.label }]}
                            />
                          );
                        }}
                      />
                      <Bar dataKey="base" stackId="wf" fill="transparent" />
                      <Bar dataKey="value" stackId="wf" radius={[4, 4, 4, 4]}>
                        {waterfallData.map((entry) => (
                          <Cell key={entry.step} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-3.5">
                <div>
                  <h2 className="font-sans text-[16px] font-extrabold text-text">
                    Underperformers
                  </h2>
                  <p className="text-[12px] text-text-muted">
                    Below 12% EBITDA target · suggested actions
                  </p>
                </div>

                {underperformers.length === 0 ? (
                  <ModuleEmptyState
                    icon="store"
                    title="All stores above 12% EBITDA"
                    description="Every active store is meeting the target margin in this window."
                  />
                ) : (
                  <div className="flex flex-col divide-y divide-border">
                    {underperformers.map((u) => (
                      <div
                        key={u.id}
                        className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[13px] font-extrabold text-text">
                            {u.storeName}
                          </span>
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold tnum",
                              u.ebitdaPct < 10
                                ? "bg-error-surface text-error"
                                : "bg-warning-surface text-warning",
                            )}
                          >
                            {u.ebitdaPct}% EBITDA
                          </span>
                        </div>
                        <p className="text-[11px] text-text-muted">
                          COGS {u.cogsPct}% · Labour {u.labourPct}% · Rent {u.rentPct}% on ₹
                          {u.revenueLakh.toFixed(2)} L revenue.
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
      ) : null}
    </div>
  );
}
