"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import { AssignRiderDrawer } from "@/components/delivery/assign-rider-drawer";
import { useDeliveryOrdersVM } from "@/hooks/use-delivery-viewmodel";
import { cn } from "@/lib/utils/cn";
import type { DeliveryOrder } from "@/types/delivery";

export function DeliveryDashboardView() {
  const router = useRouter();
  const { orders, assignRider } = useDeliveryOrdersVM();
  const [assigningOrder, setAssigningOrder] =
    React.useState<DeliveryOrder | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const atRiskCount = orders.filter((o) => o.atRisk).length;

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="BRUVI DELIVERY · OWN FLEET · LIVE 9:41 AM"
        title="Delivery today"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => showToast("Exported today's delivery summary CSV")}
              className="px-4"
            >
              Export
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => router.push("/delivery/live")}
              className="px-4"
            >
              Open live dispatch
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="overview" />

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

      {/* 5 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-[16px] bg-surface-inverse p-4 text-text-inverse shadow-card">
          <p className="text-caption text-text-inverse-secondary">
            BRUVI deliveries completed
          </p>
          <p className="mt-1.5 text-display-s text-text-inverse tnum">142</p>
          <span className="mt-2 inline-flex items-center rounded-[12px] bg-surface-inverse-raised px-2 py-0.5 text-caption-bold text-success-on-dark tnum">
            ▲ 93.6% on time · target 92%
          </span>
          <p className="mt-2 text-caption text-text-inverse-muted tnum">
            Own fleet · 6:30 – 9:41 am
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Out for delivery</p>
          <p className="mt-1.5 text-display-s text-text tnum">
            {orders.length}
          </p>
          <p className="mt-2 text-caption text-warning tnum">
            {atRiskCount} at risk · needs a decision
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Avg delivery time</p>
          <p className="mt-1.5 text-display-s text-text tnum">24 min</p>
          <p className="mt-2 text-caption text-text-muted">
            Order placed to handover
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Riders online</p>
          <p className="mt-1.5 text-display-s text-text tnum">18 of 34</p>
          <p className="mt-2 text-caption text-text-muted tnum">
            16 off shift this morning
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Delivery revenue</p>
          <p className="mt-1.5 text-display-s text-text tnum">₹79,500</p>
          <p className="mt-2 text-caption text-text-muted">
            All channels · own + partner
          </p>
        </div>
      </div>

      {/* Unit Economics Card */}
      <Card className="rounded-[16px] p-5">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[260px_minmax(0,1fr)_220px]">
          <div>
            <p className="text-caption text-text-secondary">
              Unit economics · BRUVI own fleet
            </p>
            <p className="mt-1 text-display-s text-error tnum">–₹13</p>
            <p className="mt-1.5 text-caption text-text-secondary">
              per delivery. We collect ₹28 in fees and spend ₹41 to get the
              order to the door. Partner delivery is billed separately by Swiggy
              and Zomato.
            </p>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-[140px_minmax(0,1fr)_40px] items-center gap-3">
              <span className="text-caption text-text-secondary">
                Fee collected · avg
              </span>
              <div className="h-4 w-full overflow-hidden rounded-[6px] bg-background-subtle">
                <div className="h-full w-[68%] rounded-[6px] bg-accent" />
              </div>
              <span className="text-right text-label-semi text-text tnum">
                ₹28
              </span>
            </div>

            <div className="grid grid-cols-[140px_minmax(0,1fr)_40px] items-center gap-3">
              <span className="text-caption text-text-secondary">
                Cost to deliver · avg
              </span>
              <div className="h-4 w-full overflow-hidden rounded-[6px] bg-background-subtle">
                <div className="h-full w-full rounded-[6px] bg-error" />
              </div>
              <span className="text-right text-label-semi text-text tnum">
                ₹41
              </span>
            </div>

            <p className="text-caption text-text-muted">
              Cost = rider base ₹22 + distance ₹6/km beyond 2 km + incentives.
              Tips are passed through whole and are not counted either side.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2.5 lg:items-end">
            <Link
              href="/delivery/zones"
              className="text-label-semi text-primary hover:underline"
            >
              Review fee bands →
            </Link>
            <Link
              href="/delivery/analytics"
              className="text-label-semi text-primary hover:underline"
            >
              Open delivery analytics →
            </Link>
            <Link
              href="/delivery/analytics"
              className="text-label-semi text-primary hover:underline"
            >
              Compare partner channels →
            </Link>
          </div>
        </div>
      </Card>

      {/* Main 2-Column Body: 720px + 16px + 400px */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Left: Out for delivery now */}
        <Card className="overflow-hidden rounded-[16px]">
          <div className="flex items-start justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="text-title text-text">Out for delivery now</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                7 BRUVI riders on the road · Koramangala closed till 12 pm
              </p>
            </div>
            <Link
              href="/delivery/live"
              className="shrink-0 text-label-semi text-primary hover:underline"
            >
              Open live dispatch →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse">
              <thead>
                <tr className="border-y border-border bg-background-subtle/70 text-left">
                  <th className="px-5 py-2.5 text-overline uppercase text-text-muted">
                    ORDER
                  </th>
                  <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                    STORE
                  </th>
                  <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                    RIDER
                  </th>
                  <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                    STAGE
                  </th>
                  <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted">
                    ETA
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => router.push(`/delivery/orders/${order.id}`)}
                    className={cn(
                      "cursor-pointer transition-colors",
                      order.atRisk
                        ? "bg-warning-surface/65 hover:bg-warning-surface"
                        : "hover:bg-background-subtle/50",
                    )}
                  >
                    <td className="px-5 py-3 text-label-semi text-text tnum">
                      {order.id}
                    </td>
                    <td className="px-3 py-3 text-body-s text-text-secondary">
                      {order.store}
                    </td>
                    <td className="px-3 py-3 text-body-s text-text-secondary">
                      {order.rider ?? "—"}
                    </td>
                    <td className="px-3 py-3">
                      {order.atRisk ? (
                        <div>
                          <p className="text-label-semi text-text">
                            {order.stageMeta}
                          </p>
                          {order.riskReason && (
                            <p className="text-caption text-warning">
                              {order.riskReason}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                            order.stage === "At the door"
                              ? "bg-success-surface text-success"
                              : "bg-info-surface text-info",
                          )}
                        >
                          {order.stageMeta}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right text-label-semi text-text tnum">
                      {order.etaLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
            <span className="text-caption text-text-muted">
              All 7 BRUVI deliveries · at-risk first · auto-refresh every 10 s
            </span>
            <Link
              href="/delivery/live"
              className="text-caption-bold text-primary hover:underline tnum"
            >
              See today’s 142 completed →
            </Link>
          </div>
        </Card>

        {/* Right Column (400px) */}
        <div className="flex flex-col gap-4">
          {/* Who delivered today */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Who delivered today</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Share of delivered orders · BRUVI fleet vs partner channels
              </p>
            </div>

            <div className="flex h-2.5 w-full overflow-hidden rounded-[6px] gap-0.5">
              <div className="h-full w-[61%] bg-primary" />
              <div className="h-full w-[24%] bg-category-coffee" />
              <div className="h-full w-[15%] bg-category-matcha" />
            </div>

            <div className="space-y-2.5 text-body-s">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-text">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                  BRUVI delivery · own fleet
                </span>
                <span className="text-label-semi text-text tnum">61%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-text">
                  <span className="h-2.5 w-2.5 rounded-full bg-category-coffee" />
                  Partner delivery · Swiggy
                </span>
                <span className="text-label-semi text-text tnum">24%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-text">
                  <span className="h-2.5 w-2.5 rounded-full bg-category-matcha" />
                  Partner delivery · Zomato
                </span>
                <span className="text-label-semi text-text tnum">15%</span>
              </div>
            </div>

            <p className="text-caption text-text-muted">
              Partner channels are configured in Settings → Integrations, not
              here.
            </p>
          </Card>

          {/* Needs attention */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-title text-text">Needs attention</h2>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-error-surface text-caption-bold text-error tnum">
                5
              </span>
            </div>

            <div className="divide-y divide-border">
              {[
                {
                  dot: "bg-error",
                  title: "A-029 has no rider",
                  sub: "MG Road · 3 min searching · escalates at 4",
                  cta: "Assign rider",
                  onClick: () =>
                    setAssigningOrder(
                      orders.find((o) => o.id === "A-029") ?? orders[0],
                    ),
                },
                {
                  dot: "bg-warning",
                  title: "A-016 running 12 min late",
                  sub: "Whitefield · Anita D. · complaint open",
                  cta: "Call rider",
                  onClick: () => showToast("Calling Anita D. (+91 • • • • • 28471)"),
                },
                {
                  dot: "bg-error",
                  title: "3 deliveries failed today",
                  sub: "2 unreachable · 1 wrong address · ₹1,842 refunded",
                  cta: "Review failures",
                  onClick: () => router.push("/delivery/failed"),
                },
                {
                  dot: "bg-error",
                  title: "2 rider incidents open",
                  sub: "Late delivery A-016 · spilled drink A-029",
                  cta: "Open incidents",
                  onClick: () => router.push("/delivery/incidents"),
                },
                {
                  dot: "bg-text-muted",
                  title: "Koramangala delivery off",
                  sub: "Store closed till 12 pm · resumes with the store",
                  cta: "View store",
                  onClick: () => router.push("/delivery/zones"),
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        item.dot,
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-label-semi text-text">{item.title}</p>
                      <p className="text-caption text-text-secondary">
                        {item.sub}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={item.onClick}
                    className="shrink-0 cursor-pointer text-caption-bold text-primary hover:underline"
                  >
                    {item.cta}
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* A161.1 Assign Rider Drawer */}
      <AssignRiderDrawer
        order={assigningOrder}
        onClose={() => setAssigningOrder(null)}
        onAssign={(orderId, riderName) => {
          assignRider(orderId, riderName);
          setAssigningOrder(null);
          showToast(`Assigned ${riderName} to ${orderId}`);
        }}
      />
    </div>
  );
}
