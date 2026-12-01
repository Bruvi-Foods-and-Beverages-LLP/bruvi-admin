"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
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
import { useDeliveryRidersVM } from "@/hooks/use-delivery-viewmodel";
import { cn } from "@/lib/utils/cn";

const TODAY_DELIVERIES = [
  { id: "A-033", handedOver: "ETA 9:52", outcome: "On the way now · 1.6 km to go", tone: "info" as const, distance: "3.1 km", fee: "₹49", tip: "–" },
  { id: "A-027", handedOver: "8:58 am", outcome: "On time · 4 min early", tone: "success" as const, distance: "1.4 km", fee: "₹39", tip: "₹30" },
  { id: "A-019", handedOver: "8:16 am", outcome: "On time", tone: "success" as const, distance: "4.2 km", fee: "₹59", tip: "–" },
  { id: "A-012", handedOver: "7:41 am", outcome: "3 min late · lift out of service", tone: "warning" as const, distance: "1.9 km", fee: "₹39", tip: "₹20" },
  { id: "A-006", handedOver: "7:02 am", outcome: "On time · first drop of the day", tone: "success" as const, distance: "2.6 km", fee: "₹49", tip: "₹20" },
];

export function RiderDetailView({ riderId }: { riderId: string }) {
  const router = useRouter();
  const { riders } = useDeliveryRidersVM();
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const rider =
    riders.find((r) => r.id === riderId) ??
    riders.find((r) => r.id === "rdr-imran") ??
    riders[0];

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Riders", href: "/delivery/riders" },
          { label: rider.name },
        ]}
        title={rider.name}
        badge={
          <span className="inline-flex items-center rounded-[12px] bg-info-surface px-2.5 py-0.5 text-caption-bold text-info tnum">
            {rider.statusLabel}
          </span>
        }
        subtitle={`BRUVI delivery · own fleet · ${rider.store} · joined ${rider.joinedDate} · all-day shift today`}
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => showToast(`Opened chat with ${rider.name}`)}
              className="px-4"
            >
              Message rider
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => showToast(`Editing ${rider.name} profile`)}
              className="px-4"
            >
              Edit rider
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="riders" />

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

      {/* 2-Column Body (720px + 16px + 400px) */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Left Column */}
        <div className="flex flex-col gap-4">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-[16px] bg-surface-inverse p-4 text-text-inverse shadow-card">
              <p className="text-caption text-text-inverse-secondary">Rating</p>
              <p className="mt-1.5 text-display-s text-text-inverse tnum">
                {rider.rating.toFixed(1)} ★
              </p>
              <p className="mt-2 text-caption text-text-inverse-muted tnum">
                over {rider.totalDeliveries} deliveries
              </p>
            </div>

            <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
              <p className="text-caption text-text-secondary">On time</p>
              <p className="mt-1.5 text-display-s text-text tnum">
                {rider.onTimePct}%
              </p>
              <p className="mt-2 text-caption text-success tnum">
                ▲ 2.4 pts above the 93.6% fleet
              </p>
            </div>

            <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
              <p className="text-caption text-text-secondary">Drops today</p>
              <p className="mt-1.5 text-display-s text-text tnum">
                {rider.dropsToday}
              </p>
              <p className="mt-2 text-caption text-text-muted tnum">
                4 delivered · 1 on the way
              </p>
            </div>

            <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
              <p className="text-caption text-text-secondary">This week</p>
              <p className="mt-1.5 text-display-s text-text tnum">
                {rider.dropsThisWeek}
              </p>
              <p className="mt-2 text-caption text-text-muted">
                drops · Mon to today
              </p>
            </div>
          </div>

          {/* On-time rate · last 8 weeks (Recharts) */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">
                  On-time rate · last 8 weeks
                </h2>
                <p className="mt-0.5 text-caption text-text-secondary">
                  Share of {rider.name.split(" ")[0]}’s drops handed over before
                  the promised time
                </p>
              </div>
              <div className="flex items-center gap-4 text-caption text-text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  {rider.name}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-border-strong" />
                  92% target
                </span>
              </div>
            </div>

            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={rider.weeklyOnTime}
                  margin={{ top: 12, right: 8, bottom: 4, left: -24 }}
                >
                  <XAxis
                    dataKey="week"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#55647a", fontSize: 11 }}
                  />
                  <YAxis
                    domain={[80, 100]}
                    hide
                  />
                  <ReferenceLine
                    y={92}
                    stroke="#bcc6d3"
                    strokeDasharray="4 4"
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(15, 35, 64, 0.04)" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as {
                        week: string;
                        pct: number;
                      };
                      return (
                        <BruviChartTooltipCard
                          title={d.week}
                          items={[{ label: "On-time", value: `${d.pct}%` }]}
                        />
                      );
                    }}
                  />
                  <Bar dataKey="pct" radius={[4, 4, 0, 0]} maxBarSize={44}>
                    {rider.weeklyOnTime.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          idx === rider.weeklyOnTime.length - 1
                            ? "#0f2340"
                            : "#1c3a66"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Today's deliveries */}
          <Card className="overflow-hidden rounded-[16px]">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-title text-text">Today’s deliveries</h2>
              <Link
                href="/delivery/live"
                className="text-label-semi text-primary hover:underline tnum"
              >
                All {rider.totalDeliveries} deliveries →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[580px] border-collapse">
                <thead>
                  <tr className="border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-5 py-2.5 text-overline uppercase text-text-muted">
                      ORDER
                    </th>
                    <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                      HANDED OVER
                    </th>
                    <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                      OUTCOME
                    </th>
                    <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                      DISTANCE
                    </th>
                    <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                      FEE
                    </th>
                    <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted">
                      TIP
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {TODAY_DELIVERIES.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => router.push(`/delivery/orders/${row.id}`)}
                      className={cn(
                        "cursor-pointer transition-colors",
                        row.tone === "info"
                          ? "bg-surface-brand/50 hover:bg-surface-brand"
                          : "hover:bg-background-subtle/50",
                      )}
                    >
                      <td className="px-5 py-3 text-label-semi text-text tnum">
                        {row.id}
                      </td>
                      <td className="px-3 py-3 text-body-s text-text-secondary tnum">
                        {row.handedOver}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                            row.tone === "info" &&
                              "bg-info-surface text-info",
                            row.tone === "success" &&
                              "bg-success-surface text-success",
                            row.tone === "warning" &&
                              "bg-warning-surface text-warning",
                          )}
                        >
                          {row.outcome}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                        {row.distance}
                      </td>
                      <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                        {row.fee}
                      </td>
                      <td className="px-5 py-3 text-right text-label-semi text-category-coffee tnum">
                        {row.tip}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right Column (400px) */}
        <div className="flex flex-col gap-4">
          {/* Profile Summary */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-brand text-label-semi text-primary">
                {rider.initials}
              </span>
              <div>
                <p className="text-label-semi text-text">{rider.name}</p>
                <p className="text-caption text-text-secondary tnum">
                  Rider · {rider.code} · {rider.store}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-border pt-3 text-body-s">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Phone</span>
                <span className="text-label-semi text-text tnum">
                  {rider.phoneMasked}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Joined</span>
                <span className="text-label-semi text-text tnum">
                  {rider.joinedDate}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Shift today</span>
                <span className="text-label-semi text-text">
                  {rider.shiftToday}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Vehicle</span>
                <span className="text-label-semi text-text tnum">
                  {rider.vehicleLabel}
                </span>
              </div>
            </div>
          </Card>

          {/* Documents */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-title text-text">Documents</h2>
              <span className="inline-flex items-center rounded-[12px] bg-warning-surface px-2.5 py-0.5 text-caption-bold text-warning">
                1 expires soon
              </span>
            </div>

            <div className="space-y-3">
              {rider.documents.map((doc) => (
                <div
                  key={doc.id}
                  className={cn(
                    "flex items-start justify-between gap-3 rounded-[12px] p-3",
                    doc.status === "Expires soon"
                      ? "bg-warning-surface"
                      : "bg-background-subtle/50",
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {doc.status === "Expires soon" ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    )}
                    <div>
                      <p className="text-label-semi text-text">{doc.title}</p>
                      <p
                        className={cn(
                          "text-caption",
                          doc.status === "Expires soon"
                            ? "text-warning"
                            : "text-text-secondary",
                        )}
                      >
                        {doc.subtitle}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      showToast(
                        doc.status === "Expires soon"
                          ? `Sent renewal reminder to ${rider.name}`
                          : `Viewing ${doc.title}`,
                      )
                    }
                    className="shrink-0 cursor-pointer text-caption-bold text-primary hover:underline"
                  >
                    {doc.status === "Expires soon" ? "Ask for renewal" : "View"}
                  </button>
                </div>
              ))}
            </div>

            <p className="text-caption text-text-muted">
              A rider is taken off auto-assign the day a document expires.{" "}
              {rider.name.split(" ")[0]} will stop receiving orders on 29 Nov
              unless a new policy is uploaded.
            </p>
          </Card>

          {/* This week's earnings */}
          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">This week’s earnings</h2>
              <p className="mt-0.5 text-caption text-text-secondary tnum">
                {rider.dropsThisWeek} drops · Mon 28 Sep to today · paid Mon 5
                Oct
              </p>
            </div>

            <div className="space-y-2 text-body-s">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary tnum">
                  Base · {rider.dropsThisWeek} × ₹22
                </span>
                <span className="text-label-semi text-text tnum">
                  ₹{rider.earnings.base.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">
                  Distance · ₹6/km beyond 2 km
                </span>
                <span className="text-label-semi text-text tnum">
                  ₹{rider.earnings.distance.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">
                  Incentives · rain surge ×1.5
                </span>
                <span className="text-label-semi text-text tnum">
                  ₹{rider.earnings.incentives.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-[12px] bg-surface-warm px-3.5 py-2.5">
              <span className="text-caption-bold text-category-coffee">
                Tips · passed through whole
              </span>
              <span className="text-label-semi text-category-coffee tnum">
                ₹{rider.earnings.tips.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-label-semi text-text">Due Monday</span>
              <span className="text-heading-s text-text tnum">
                ₹{rider.earnings.total.toLocaleString("en-IN")}
              </span>
            </div>

            <Link
              href="/delivery/payouts"
              className="text-label-semi text-primary hover:underline"
            >
              Open the weekly payout run →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
