"use client";

import * as React from "react";
import Link from "next/link";
import {
  Area,
  Bar,
  BarChart,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BruviIcon } from "@/components/icons";
import { BruviChartTooltipCard } from "@/components/charts/bruvi-chart-primitives";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import {
  MOCK_ANALYTICS_DAILY_ECONOMICS,
  MOCK_FAILURES_BY_DAY,
} from "@/lib/delivery/mock-data";
import { cn } from "@/lib/utils/cn";

const ZONE_RANKING = [
  { store: "Indiranagar", meta: "BLR-IND · 5 km · 3 zones · 8 riders", delivered: 48, onTime: "96.2%", onTimeTone: "success", avgTime: "21 min", fee: "₹29", cost: "₹37", margin: "–₹8" },
  { store: "MG Road", meta: "BLR-MGR · 4 km · 2 zones · 5 riders", delivered: 18, onTime: "92.8%", onTimeTone: "success", avgTime: "24 min", fee: "₹30", cost: "₹40", margin: "–₹10" },
  { store: "HSR Layout", meta: "BLR-HSR · 5 km · 3 zones · 6 riders", delivered: 31, onTime: "94.1%", onTimeTone: "success", avgTime: "23 min", fee: "₹28", cost: "₹39", margin: "–₹11" },
  { store: "Jayanagar", meta: "BLR-JAY · 5 km · 3 zones · 5 riders", delivered: 22, onTime: "93.5%", onTimeTone: "success", avgTime: "25 min", fee: "₹27", cost: "₹41", margin: "–₹14" },
  { store: "Whitefield", meta: "BLR-WFD · 5 km · 3 zones · 6 riders · slowest today", delivered: 23, onTime: "88.4%", onTimeTone: "error", avgTime: "31 min", fee: "₹28", cost: "₹54", margin: "–₹26" },
  { store: "Koramangala", meta: "BLR-KOR · BRUVI delivery off — store closed till 12 pm", delivered: null, onTime: "–", onTimeTone: "muted", avgTime: "–", fee: "–", cost: "–", margin: "–" },
];

export function DeliveryAnalyticsView() {
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="BRUVI DELIVERY · 19 SEP – 2 OCT 2026 · OWN FLEET ONLY"
        title="Delivery analytics"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => showToast("Exported delivery economics CSV")}
              className="px-4"
            >
              Export CSV
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => showToast("Weekly delivery report scheduled")}
              className="px-4"
            >
              Schedule report
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="analytics" />

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="cursor-pointer text-text-inverse-muted hover:text-text-inverse"
          >
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[16px] bg-surface-inverse p-4 text-text-inverse shadow-card">
          <p className="text-caption text-text-inverse-secondary">
            Margin per delivery
          </p>
          <p className="mt-1.5 text-display-s text-text-inverse tnum">–₹13</p>
          <p className="mt-2 text-caption text-text-inverse-muted tnum">
            ₹28 collected less ₹41 to serve · –₹1,846 across 142 drops today
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">On time</p>
          <p className="mt-1.5 text-display-s text-text tnum">93.6%</p>
          <p className="mt-2 text-caption text-success tnum">
            ▲ 1.6 pts clear of the 92% target
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">
            Average delivery time
          </p>
          <p className="mt-1.5 text-display-s text-text tnum">24 min</p>
          <p className="mt-2 text-caption text-success tnum">
            ▼ 1 min vs the week before
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Delivered today</p>
          <p className="mt-1.5 text-display-s text-text tnum">142</p>
          <p className="mt-2 text-caption text-text-muted tnum">
            6:30 – 9:41 am · 7 still out · 3 failed
          </p>
        </div>
      </div>

      {/* Cost to serve vs Fee collected Chart (Recharts ComposedChart) */}
      <Card className="flex flex-col gap-4 rounded-[16px] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-title text-text">
              What a delivery earns against what it costs
            </h2>
            <p className="mt-0.5 text-caption text-text-secondary">
              ₹ per BRUVI-delivered order, daily · the shaded band is the gap we
              pay
            </p>
          </div>
          <div className="flex items-center gap-4 text-caption text-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-category-coffee" />
              Cost to serve
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-primary" />
              Fee collected
            </span>
          </div>
        </div>

        <div className="relative h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={MOCK_ANALYTICS_DAILY_ECONOMICS}
              margin={{ top: 10, right: 16, bottom: 4, left: -16 }}
            >
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#55647a", fontSize: 11 }}
                interval={2}
              />
              <YAxis
                domain={[20, 50]}
                ticks={[20, 30, 40, 50]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#55647a", fontSize: 11 }}
                tickFormatter={(v) => `₹${v}`}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload as {
                    day: string;
                    cost: number;
                    fee: number;
                  };
                  return (
                    <BruviChartTooltipCard
                      title={d.day}
                      items={[
                        { label: "Cost to serve", value: `₹${d.cost}`, dotColor: "#6b4430" },
                        { label: "Fee collected", value: `₹${d.fee}`, dotColor: "#1c3a66" },
                        { label: "Gap", value: `–₹${d.cost - d.fee}` },
                      ]}
                    />
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="cost"
                fill="#eadfcb"
                fillOpacity={0.55}
                stroke="none"
              />
              <Area
                type="monotone"
                dataKey="fee"
                fill="#ffffff"
                fillOpacity={1}
                stroke="none"
              />
              <Line
                type="monotone"
                dataKey="cost"
                stroke="#6b4430"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="fee"
                stroke="#1c3a66"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-4">
          <div>
            <p className="text-caption text-text-muted">
              Delivery revenue today
            </p>
            <p className="mt-1 text-heading-s text-text tnum">₹79,500</p>
            <p className="text-caption text-text-muted">
              Basket value on delivered orders
            </p>
          </div>
          <div>
            <p className="text-caption text-text-muted">
              Delivery fees collected
            </p>
            <p className="mt-1 text-heading-s text-text tnum">₹3,976</p>
            <p className="text-caption text-text-muted tnum">
              142 drops × ₹28 average
            </p>
          </div>
          <div>
            <p className="text-caption text-text-muted">Cost to serve</p>
            <p className="mt-1 text-heading-s text-text tnum">₹5,822</p>
            <p className="text-caption text-text-muted">
              Rider pay, incentives, fuel, insurance
            </p>
          </div>
          <div>
            <p className="text-caption text-text-muted">Net on delivery</p>
            <p className="mt-1 text-heading-s text-error tnum">–₹1,846</p>
            <p className="text-caption text-text-muted">
              Carried by the basket margin
            </p>
          </div>
        </div>
      </Card>

      {/* Middle 2-Column Section: Where the gap comes from + Failed today */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          <div>
            <h2 className="text-title text-text">Where the gap comes from</h2>
            <p className="mt-0.5 text-caption text-text-secondary">
              By distance band · fee collected against cost to serve, today
            </p>
          </div>

          <div className="divide-y divide-border">
            {[
              { band: "0 – 2 km", meta: "54% · 77 drops · ₹39 list", collected: 24, serve: 34, gap: "–₹10" },
              { band: "2 – 3.5 km", meta: "31% · 44 drops · ₹49 list", collected: 31, serve: 45, gap: "–₹14" },
              { band: "3.5 – 5 km", meta: "15% · 21 drops · ₹59 list", collected: 38, serve: 59, gap: "–₹21" },
            ].map((row) => (
              <div
                key={row.band}
                className="grid grid-cols-[150px_minmax(0,1fr)_52px] items-center gap-4 py-3.5"
              >
                <div>
                  <p className="text-label-semi text-text tnum">{row.band}</p>
                  <p className="text-caption text-text-muted tnum">
                    {row.meta}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${Math.round((row.collected / 65) * 100)}%` }}
                    />
                    <span className="text-caption text-text-secondary tnum">
                      ₹{row.collected} collected
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className="h-2 rounded-full bg-category-coffee"
                      style={{ width: `${Math.round((row.serve / 65) * 100)}%` }}
                    />
                    <span className="text-caption text-text-secondary tnum">
                      ₹{row.serve} to serve
                    </span>
                  </div>
                </div>

                <span className="text-right text-label-semi text-error tnum">
                  {row.gap}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-caption text-text-secondary">
            <span className="max-w-[540px]">
              Collected sits below the list fee in every band because free
              delivery above ₹699 and promo codes waive it on roughly a third of
              baskets. Cost climbs faster than the fee steps up, so the long
              band loses twice as much as the short one.
            </span>
            <Link
              href="/delivery/zones"
              className="shrink-0 text-label-semi text-primary hover:underline"
            >
              Edit fee bands →
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          <div>
            <h2 className="text-title text-text">Failed today</h2>
            <p className="mt-0.5 text-caption text-text-secondary tnum">
              3 of 145 attempted · ₹1,842 refunded
            </p>
          </div>

          <div className="space-y-3 text-caption">
            <div className="flex items-center justify-between gap-3">
              <span className="text-label-semi text-text">
                Customer unreachable
              </span>
              <div className="flex items-center gap-2">
                <div className="h-2 w-24 rounded-full bg-category-coffee" />
                <span className="text-label-semi text-text tnum">2</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-label-semi text-text">Wrong address</span>
              <div className="flex items-center gap-2">
                <div className="h-2 w-12 rounded-full bg-category-coffee" />
                <span className="text-label-semi text-text tnum">1</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 text-text-muted">
              <span>Rider could not reach the door</span>
              <span className="tnum">0</span>
            </div>
          </div>

          <div className="border-t border-border pt-3">
            <p className="text-overline uppercase text-text-muted">
              FAILURES PER DAY · LAST 7
            </p>
            <div className="mt-2 h-[72px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={MOCK_FAILURES_BY_DAY}
                  margin={{ top: 4, right: 0, bottom: 0, left: 0 }}
                >
                  <XAxis
                    dataKey="short"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#55647a", fontSize: 11 }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {MOCK_FAILURES_BY_DAY.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.isToday ? "#f3e8df" : "#6b4430"}
                        stroke={entry.isToday ? "#6b4430" : "none"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex items-end justify-between gap-3 text-caption text-text-secondary">
            <span>
              Today is part-day, to 9:41 am. Unreachable customers are the
              running pattern — all three sit in 3.5–5 km.
            </span>
            <Link
              href="/delivery/failed"
              className="shrink-0 text-label-semi text-primary hover:underline"
            >
              Open →
            </Link>
          </div>
        </Card>
      </div>

      {/* Best and worst zones today */}
      <Card className="overflow-hidden rounded-[16px]">
        <div className="flex items-start justify-between gap-3 px-5 py-4">
          <div>
            <h2 className="text-title text-text">Best and worst zones today</h2>
            <p className="mt-0.5 text-caption text-text-secondary">
              Ranked by margin per delivery · 6:30 – 9:41 am · BRUVI own fleet
            </p>
          </div>
          <Link
            href="/delivery/zones"
            className="text-label-semi text-primary hover:underline"
          >
            Open delivery zones →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="border-y border-border bg-background-subtle/70 text-left">
                <th className="px-5 py-2.5 text-overline uppercase text-text-muted">
                  STORE
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  DELIVERED
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  ON TIME
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  AVG TIME
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  FEE
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  COST
                </th>
                <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted">
                  PER DELIVERY
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ZONE_RANKING.map((row) => (
                <tr key={row.store} className="hover:bg-background-subtle/40">
                  <td className="px-5 py-3">
                    <span className="text-label-semi text-text">
                      {row.store}
                    </span>
                    <span className="ml-2 text-caption text-text-muted">
                      {row.meta}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    {row.delivered ?? "–"}
                  </td>
                  <td
                    className={cn(
                      "px-3 py-3 text-right text-label-semi tnum",
                      row.onTimeTone === "success" && "text-success",
                      row.onTimeTone === "error" && "text-error",
                      row.onTimeTone === "muted" && "text-text-muted",
                    )}
                  >
                    {row.onTime}
                  </td>
                  <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                    {row.avgTime}
                  </td>
                  <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                    {row.fee}
                  </td>
                  <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                    {row.cost}
                  </td>
                  <td className="px-5 py-3 text-right text-label-semi text-error tnum">
                    {row.margin}
                  </td>
                </tr>
              ))}
              <tr className="bg-background-subtle/50">
                <td className="px-5 py-3.5">
                  <span className="text-label-semi text-text">Network</span>
                  <span className="ml-2 text-caption text-text-muted">
                    5 stores delivering · 6 enabled · 12 in the estate
                  </span>
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  142
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  93.6%
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  24 min
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  ₹28
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  ₹41
                </td>
                <td className="px-5 py-3.5 text-right text-heading-s text-error tnum">
                  –₹13
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
