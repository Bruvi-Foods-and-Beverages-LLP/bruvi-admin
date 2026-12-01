"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Line,
  LineChart,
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
import { useDeliveryIncidentsVM } from "@/hooks/use-delivery-viewmodel";
import { MOCK_FAILURES_BY_DAY } from "@/lib/delivery/mock-data";
import { cn } from "@/lib/utils/cn";

export function FailedDeliveriesView() {
  const router = useRouter();
  const { failedDeliveries } = useDeliveryIncidentsVM();
  const [reasonFilter, setReasonFilter] = React.useState<
    "all" | "Customer unreachable" | "Wrong address" | "Damaged"
  >("all");
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const filtered = failedDeliveries.filter(
    (f) => reasonFilter === "all" || f.reason === reasonFilter,
  );

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="OPERATIONS · BRUVI DELIVERY"
        title="Failed deliveries"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => showToast("Exported failed deliveries CSV")}
              className="px-4"
            >
              Export
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => router.push("/finance/refunds")}
              className="px-4"
            >
              Open refunds
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="incidents" />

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
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Failed today</p>
          <p className="mt-1.5 text-display-s text-text tnum">3</p>
          <p className="mt-1 text-caption text-text-muted tnum">
            Of 145 attempted since 6:30 am
          </p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Failure rate</p>
          <p className="mt-1.5 text-display-s text-text tnum">2.1%</p>
          <p className="mt-1 text-caption text-success tnum">
            ▼ 0.8 pts vs last Friday
          </p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Refunded</p>
          <p className="mt-1.5 text-display-s text-text tnum">₹1,842</p>
          <p className="mt-1 text-caption text-text-muted">
            All three refunded in full, fees included
          </p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Leading reason</p>
          <p className="mt-1.5 text-display-s text-text tnum">2 of 3</p>
          <p className="mt-1 text-caption text-text-muted">
            Customer unreachable at the door
          </p>
        </div>
      </div>

      {/* Failures a day (Recharts LineChart) */}
      <Card className="flex flex-col gap-4 rounded-[16px] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-title text-text">Failures a day</h2>
            <p className="mt-0.5 text-caption text-text-secondary">
              Last seven days · average 4.6 · Wednesday’s 7 was the Whitefield
              rain hour
            </p>
          </div>
          <div className="flex items-center gap-4 text-caption text-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Failures
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-border-strong" />
              Seven-day average
            </span>
          </div>
        </div>

        <div className="h-[150px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={MOCK_FAILURES_BY_DAY}
              margin={{ top: 10, right: 16, bottom: 4, left: -24 }}
            >
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#55647a", fontSize: 11 }}
              />
              <YAxis domain={[0, 8]} hide />
              <ReferenceLine y={4.6} stroke="#bcc6d3" strokeDasharray="4 4" />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload as {
                    day: string;
                    count: number;
                  };
                  return (
                    <BruviChartTooltipCard
                      title={d.day}
                      items={[{ label: "Failures", value: String(d.count) }]}
                    />
                  );
                }}
              />
              <Line
                type="linear"
                dataKey="count"
                stroke="#1c3a66"
                strokeWidth={2}
                dot={{ r: 3.5, fill: "#1c3a66", strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Today's failures table */}
      <Card className="overflow-hidden rounded-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <h2 className="text-title text-text">Today’s failures</h2>
            <p className="mt-0.5 text-caption text-text-secondary">
              BRUVI own fleet · partner failures are raised with Swiggy and
              Zomato instead
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "All · 3" },
                { id: "Customer unreachable", label: "Customer unreachable · 2" },
                { id: "Wrong address", label: "Wrong address · 1" },
                { id: "Damaged", label: "Damaged · 0" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setReasonFilter(pill.id)}
                className={cn(
                  "h-9 cursor-pointer rounded-full border px-3.5 text-caption-bold transition-colors tnum",
                  reasonFilter === pill.id
                    ? "border-primary bg-primary text-text-inverse"
                    : "border-border-input bg-surface text-text-secondary hover:bg-background-subtle",
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="border-y border-border bg-background-subtle/70 text-left">
                <th className="px-5 py-2.5 text-overline uppercase text-text-muted">
                  ORDER
                </th>
                <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                  STORE · RIDER
                </th>
                <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                  WHY IT FAILED
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  REFUNDED
                </th>
                <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted">
                  NEXT STEP
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-background-subtle/40">
                  <td className="px-5 py-3.5">
                    <p className="text-label-semi text-text tnum">
                      {row.orderId}
                    </p>
                    <p className="text-caption text-text-muted tnum">
                      {row.time}
                    </p>
                  </td>
                  <td className="px-3 py-3.5">
                    <p className="text-label-semi text-text">{row.store}</p>
                    <p className="text-caption text-text-secondary tnum">
                      {row.rider} · {row.riderRating} ★
                    </p>
                  </td>
                  <td className="px-3 py-3.5">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                        row.reason === "Customer unreachable"
                          ? "bg-error-surface text-error"
                          : "bg-warning-surface text-warning",
                      )}
                    >
                      {row.reason}
                    </span>
                    <p className="mt-1 text-caption text-text-secondary">
                      {row.detail}
                    </p>
                  </td>
                  <td className="px-3 py-3.5 text-right">
                    <p className="text-label-semi text-text tnum">
                      ₹{row.refundAmount}.00
                    </p>
                    <p className="text-caption text-text-muted tnum">
                      {row.refundRef}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        showToast(`Triggered: ${row.nextStep.replace(" →", "")}`)
                      }
                      className="cursor-pointer text-label-semi text-primary hover:underline"
                    >
                      {row.nextStep}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Insight Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-info/20 bg-info-surface px-5 py-4">
        <div>
          <p className="text-label-semi text-text">
            Two of today’s three failures ended at a locked door, not on the
            road.
          </p>
          <p className="mt-0.5 text-caption text-text-secondary">
            Riders waited 8 and 7 minutes before giving up. A reach-the-customer
            prompt 2 minutes before arrival is the change worth testing.
          </p>
        </div>
        <Button
          type="button"
          variant="workspace"
          size="compact"
          onClick={() => router.push("/delivery/analytics")}
          className="px-4"
        >
          Open delivery analytics
        </Button>
      </div>
    </div>
  );
}
