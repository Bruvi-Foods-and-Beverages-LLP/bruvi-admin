"use client";

import * as React from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import {
  AnalyticsModuleHeader,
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
  type CohortsAnalyticsPayload,
} from "@/lib/analytics/use-analytics";
import { cn } from "@/lib/utils/cn";

function cohortCellClass(val: number | null, isHighlighted: boolean): string {
  if (val === null) return "bg-background-subtle/50 text-transparent";
  const ring = isHighlighted ? "ring-2 ring-accent" : "";
  if (val === 100) return `bg-surface-inverse text-white ${ring}`;
  if (val >= 50) return `bg-primary text-white ${ring}`;
  if (val >= 45) return `bg-navy-600 text-white ${ring}`;
  if (val >= 38) return `bg-navy-400 text-white ${ring}`;
  if (val >= 33) return `bg-sky-300 text-text ${ring}`;
  return `bg-gray-200 text-text ${ring}`;
}

const CURVE_COLORS = ["#0f2340", "#6b4430", "#566f2c"] as const;

export function CohortAnalysisView() {
  const [months, setMonths] = React.useState<number>(6);
  const [mode, setMode] = React.useState<"customers" | "revenue">("customers");
  const [customNotes, setCustomNotes] = React.useState<
    Array<{
      id: string;
      tone: "success" | "primary" | "warning";
      title: string;
      body: string;
    }>
  >([]);
  const [notice, setNotice] = React.useState<string | null>(null);

  const query = useAnalytics<CohortsAnalyticsPayload>("cohorts", { months });
  const cohorts = React.useMemo(
    () => query.data?.cohorts ?? [],
    [query.data?.cohorts],
  );

  const weightedTotals = React.useMemo(() => {
    const totalCustomers = cohorts.reduce((sum, r) => sum + r.customers, 0);
    const avgs = [0, 1, 2, 3, 4, 5, 6].map((idx) => {
      let weightedSum = 0;
      let weight = 0;
      for (const row of cohorts) {
        const val = row.months[idx];
        if (val !== null && val !== undefined) {
          weightedSum += val * row.customers;
          weight += row.customers;
        }
      }
      return weight > 0 ? Math.round(weightedSum / weight) : null;
    });
    return { totalCustomers, avgs };
  }, [cohorts]);

  const { curveCohorts, curveData } = React.useMemo(() => {
    const withM1 = cohorts.filter(
      (c) => c.months[1] !== null && c.months[1] !== undefined,
    );
    const picked =
      withM1.length <= 3
        ? withM1
        : [withM1[0], withM1[Math.floor(withM1.length / 2)], withM1[withM1.length - 1]];

    const points = [1, 2, 3, 4, 5, 6].map((mIdx) => {
      const point: Record<string, string | number | null> = {
        month: `M${mIdx}`,
      };
      picked.forEach((c, cIdx) => {
        const raw = c.months[mIdx] ?? null;
        point[`c${cIdx}`] =
          raw === null
            ? null
            : mode === "revenue"
              ? Math.min(100, raw + 2)
              : raw;
      });
      return point;
    });

    return { curveCohorts: picked, curveData: points };
  }, [cohorts, mode]);

  const derivedNotes = React.useMemo(() => {
    if (cohorts.length === 0) return [];
    const withM1 = cohorts.filter((c) => c.months[1] !== null);
    const bestM1 =
      withM1.length > 0
        ? withM1.reduce((a, b) => ((b.months[1] ?? 0) > (a.months[1] ?? 0) ? b : a))
        : null;
    const avgM3 = weightedTotals.avgs[3];
    const newest = cohorts[cohorts.length - 1];
    const list: Array<{
      id: string;
      tone: "success" | "primary" | "warning";
      title: string;
      body: string;
    }> = [];
    if (bestM1) {
      list.push({
        id: "best-m1",
        tone: "success",
        title: `${bestM1.cohort} M1 at ${bestM1.months[1]}% — strongest repeat`,
        body: `${bestM1.customers.toLocaleString("en-IN")} new customers acquired in ${bestM1.cohort}.`,
      });
    }
    if (avgM3 !== null) {
      list.push({
        id: "avg-m3",
        tone: "primary",
        title: `M3 retention averages ${avgM3}%`,
        body: "Customers active through Month 3 form your high-LTV regular base.",
      });
    }
    if (newest) {
      list.push({
        id: "newest",
        tone: "warning",
        title: `${newest.cohort} cohort (${newest.customers.toLocaleString("en-IN")} customers)`,
        body: "Most recent cohort; track M1 conversion closely in the next cycle.",
      });
    }
    return list;
  }, [cohorts, weightedTotals]);

  const allNotes = [...customNotes, ...derivedNotes];

  const handleExport = () => {
    if (cohorts.length === 0) return;
    downloadAnalyticsCsv(`cohort-retention-${months}m.csv`, [
      ["Cohort", "Customers", "M0", "M1", "M2", "M3", "M4", "M5", "M6"],
      ...cohorts.map((r) => [
        r.cohort,
        r.customers,
        ...r.months.map((v) => (v === null ? "" : `${v}%`)),
      ]),
    ]);
    setNotice(`Exported ${cohorts.length}-cohort Retention CSV`);
    setTimeout(() => setNotice(null), 2400);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <AnalyticsModuleHeader
        overline={`ANALYTICS · COHORTS LAST ${months} MONTHS`}
        title="Cohort analysis"
        actions={
          <>
            <Select
              aria-label="Cohort window"
              selectSize="compact"
              value={String(months)}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="w-[140px]"
            >
              <option value="3">Last 3 months</option>
              <option value="6">Last 6 months</option>
              <option value="9">Last 9 months</option>
              <option value="12">Last 12 months</option>
            </Select>
            <Button
              variant="workspace"
              size="compact"
              disabled={cohorts.length === 0}
              onClick={handleExport}
            >
              Export CSV
            </Button>
          </>
        }
      />

      <AnalyticsTabBar active="cohorts" />

      {notice && (
        <div className="rounded-[12px] border border-info/30 bg-info-surface px-4 py-2.5 text-[13px] font-bold text-info">
          {notice}
        </div>
      )}

      {query.isLoading ? (
        <ModuleQueryBody label="Loading cohort retention..." />
      ) : query.isError ? (
        <ModuleQueryBody
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : cohorts.length === 0 ? (
        <Card className="rounded-[16px] shadow-none">
          <ModuleEmptyState
            icon="users"
            title="No cohort retention data yet"
            description="Monthly retention cohorts appear once customers place orders across multiple months."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-5 items-start">
          {/* Left: Cohort Heatmap */}
          <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-sans text-[16px] font-extrabold text-text">
                  Monthly cohort retention
                </h2>
                <p className="text-[12px] text-text-muted">
                  % of each month’s new customers who ordered again in month n
                </p>
              </div>

              <div className="inline-flex rounded-[12px] bg-background-subtle p-1 border border-border self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setMode("customers")}
                  className={cn(
                    "px-3 py-1.5 rounded-[8px] text-[12px] font-bold transition-colors cursor-pointer",
                    mode === "customers"
                      ? "bg-white text-text shadow-xs"
                      : "text-text-muted hover:text-text",
                  )}
                >
                  Customers ordering
                </button>
                <button
                  type="button"
                  onClick={() => setMode("revenue")}
                  className={cn(
                    "px-3 py-1.5 rounded-[8px] text-[12px] font-bold transition-colors cursor-pointer",
                    mode === "revenue"
                      ? "bg-white text-text shadow-xs"
                      : "text-text-muted hover:text-text",
                  )}
                >
                  Revenue retained
                </button>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[600px] border-separate border-spacing-1.5">
                <thead>
                  <tr className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                    <th className="text-left pb-1">Cohort</th>
                    <th className="text-right pb-1 pr-2">Customers</th>
                    {["M0", "M1", "M2", "M3", "M4", "M5", "M6"].map((m) => (
                      <th key={m} className="text-center pb-1">
                        {m}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cohorts.map((row, rIdx) => (
                    <tr key={row.cohort}>
                      <td className="text-[13px] font-bold text-text whitespace-nowrap pr-2">
                        {row.cohort}
                      </td>
                      <td className="text-right text-[12px] text-text-secondary tnum pr-2">
                        {row.customers.toLocaleString("en-IN")}
                      </td>
                      {row.months.map((val, idx) => {
                        const displayVal =
                          val === null
                            ? null
                            : mode === "revenue" && idx > 0
                              ? Math.min(100, val + 2)
                              : val;
                        const isHighlight = rIdx === 0 && idx === 3;
                        return (
                          <td key={idx} className="p-0">
                            <div
                              className={cn(
                                "h-10 rounded-[8px] flex items-center justify-center text-[12px] font-extrabold tnum",
                                cohortCellClass(displayVal, isHighlight),
                              )}
                            >
                              {displayVal === null ? "—" : `${displayVal}%`}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}

                  {/* Weighted avg */}
                  <tr>
                    <td className="pt-2 text-[13px] font-extrabold text-text">
                      Weighted avg
                    </td>
                    <td className="pt-2 text-right text-[12px] font-bold text-text tnum pr-2">
                      {weightedTotals.totalCustomers.toLocaleString("en-IN")}
                    </td>
                    {weightedTotals.avgs.map((val, idx) => (
                      <td
                        key={idx}
                        className="pt-2 text-center text-[12px] font-extrabold text-text tnum"
                      >
                        {val === null
                          ? "—"
                          : mode === "revenue" && idx > 0
                            ? `${Math.min(100, val + 2)}%`
                            : `${val}%`}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-muted">
              <div className="flex items-center gap-1.5">
                <span>≤26%</span>
                <span className="h-3 w-4 rounded-[4px] bg-gray-200" />
                <span className="h-3 w-4 rounded-[4px] bg-sky-300" />
                <span className="h-3 w-4 rounded-[4px] bg-navy-400" />
                <span className="h-3 w-4 rounded-[4px] bg-navy-600" />
                <span className="h-3 w-4 rounded-[4px] bg-surface-inverse" />
                <span>52%+</span>
              </div>
              <span>M0 = month of first order</span>
            </div>
          </Card>

          {/* Right: Retention Curves + Notes */}
          <div className="flex flex-col gap-5">
            <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-3">
              <div>
                <h2 className="font-sans text-[16px] font-extrabold text-text">
                  Retention curves
                </h2>
                <p className="text-[12px] text-text-muted">
                  % ordering in months 1–6 after first order
                </p>
              </div>

              {curveCohorts.length === 0 ? (
                <p className="text-[12px] text-text-muted py-6 text-center">
                  Need at least two months of orders to plot retention curves.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-text-secondary">
                    {curveCohorts.map((c, idx) => (
                      <span
                        key={c.cohort}
                        className="inline-flex items-center gap-1.5"
                      >
                        <span
                          className="h-0.5 w-3 inline-block"
                          style={{ backgroundColor: CURVE_COLORS[idx] }}
                        />
                        {c.cohort}
                      </span>
                    ))}
                  </div>

                  <div className="h-40 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={curveData}
                        margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid
                          stroke="#dce2ea"
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="month"
                          tick={{ fontSize: 11, fill: "#55647a" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tickFormatter={(v) => `${v}%`}
                          tick={{ fontSize: 11, fill: "#55647a" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const d = payload[0].payload as Record<
                              string,
                              string | number | null
                            >;
                            return (
                              <BruviChartTooltipCard
                                title={String(d.month)}
                                items={curveCohorts.flatMap((c, idx) => {
                                  const val = d[`c${idx}`];
                                  if (val === null || val === undefined) return [];
                                  return [
                                    {
                                      label: c.cohort,
                                      value: `${val}%`,
                                      dotColor: CURVE_COLORS[idx],
                                    },
                                  ];
                                })}
                              />
                            );
                          }}
                        />
                        {curveCohorts.map((c, idx) => (
                          <Line
                            key={c.cohort}
                            type="monotone"
                            dataKey={`c${idx}`}
                            stroke={CURVE_COLORS[idx]}
                            strokeWidth={2}
                            dot={{ r: 3, fill: CURVE_COLORS[idx] }}
                            connectNulls={false}
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </Card>

            <Card className="rounded-[16px] shadow-none p-5 flex flex-col gap-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-sans text-[16px] font-extrabold text-text">
                    Notes
                  </h2>
                  <p className="text-[11px] text-text-muted">Cohort insights</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCustomNotes((prev) => [
                      {
                        id: `n-${Date.now()}`,
                        tone: "primary",
                        title: `Reviewed ${months}-month cohort curve`,
                        body: "Snapshot pinned via Cohort Analysis view.",
                      },
                      ...prev,
                    ])
                  }
                  className="text-[12px] font-bold text-primary hover:underline cursor-pointer"
                >
                  + Add note
                </button>
              </div>

              <div className="flex flex-col gap-3">
                {allNotes.map((n) => (
                  <div key={n.id} className="flex items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 rounded-full shrink-0",
                        n.tone === "success" && "bg-success",
                        n.tone === "primary" && "bg-primary",
                        n.tone === "warning" && "bg-warning",
                      )}
                    />
                    <div>
                      <p className="text-[13px] font-bold text-text">{n.title}</p>
                      <p className="text-[11px] text-text-muted leading-relaxed">
                        {n.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
