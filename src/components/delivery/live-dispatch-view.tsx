"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  MessageSquare,
  Phone,
  Search,
} from "lucide-react";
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

export function LiveDispatchView() {
  const router = useRouter();
  const { orders, assignRider } = useDeliveryOrdersVM();
  const [search, setSearch] = React.useState("");
  const [storeFilter, setStoreFilter] = React.useState("All");
  const [stageFilter, setStageFilter] = React.useState("All");
  const [atRiskOnly, setAtRiskOnly] = React.useState(false);
  const [autoAssignPaused, setAutoAssignPaused] = React.useState(false);
  const [assigningOrder, setAssigningOrder] =
    React.useState<DeliveryOrder | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const filtered = React.useMemo(() => {
    return orders.filter((o) => {
      if (atRiskOnly && !o.atRisk) return false;
      if (storeFilter !== "All" && o.store !== storeFilter) return false;
      if (stageFilter !== "All" && o.stage !== stageFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${o.id} ${o.store} ${o.rider ?? ""} ${o.customerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, atRiskOnly, storeFilter, stageFilter, search]);

  const waitingOrder = orders.find((o) => !o.rider) ?? null;
  const atRiskCount = orders.filter((o) => o.atRisk).length;

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="BRUVI DELIVERY · OWN FLEET · LIVE 9:41 AM"
        title="Live dispatch"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => {
                setAutoAssignPaused((v) => !v);
                showToast(
                  !autoAssignPaused
                    ? "Auto-assign paused across all stores"
                    : "Auto-assign resumed",
                );
              }}
              className="px-4"
            >
              {autoAssignPaused ? "Resume auto-assign" : "Pause auto-assign"}
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() =>
                showToast("Broadcast sent to all idle BRUVI riders nearby")
              }
              className="px-4"
            >
              Broadcast to rider pool
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="live" />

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

      {/* At-risk Alert Banner */}
      {atRiskCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-warning/30 bg-warning-surface px-5 py-3.5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <p className="text-label-semi text-text tnum">
                {atRiskCount} of {orders.length} deliveries are at risk
              </p>
              <p className="text-caption text-text-secondary">
                A-029 has been looking for a rider for 3 min and escalates to
                ops at 4. A-016 is running 12 min late at Whitefield.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => setAssigningOrder(waitingOrder ?? orders[0])}
            className="px-4"
          >
            Handle both
          </Button>
        </div>
      )}

      {/* Filter Bar + Active Dispatch Table */}
      <Card className="overflow-hidden rounded-[16px]">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border px-5 py-3.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order no., rider, customer, phone"
              className="h-9 w-full rounded-[12px] border border-border-input bg-surface pr-3 pl-9 text-body-s text-text placeholder:text-text-muted outline-none focus:border-primary"
            />
          </div>

          <select
            value={storeFilter}
            onChange={(e) => setStoreFilter(e.target.value)}
            className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
          >
            <option value="All">Store: All 12</option>
            <option value="MG Road">MG Road</option>
            <option value="Whitefield">Whitefield</option>
            <option value="Indiranagar">Indiranagar</option>
            <option value="HSR Layout">HSR Layout</option>
            <option value="Jayanagar">Jayanagar</option>
          </select>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
          >
            <option value="All">Stage: All</option>
            <option value="Finding a rider">Finding a rider</option>
            <option value="Running late">Running late</option>
            <option value="At the door">At the door</option>
            <option value="On the way">On the way</option>
            <option value="Picked up">Picked up</option>
          </select>

          <button
            type="button"
            onClick={() => setAtRiskOnly((v) => !v)}
            className={cn(
              "h-9 cursor-pointer rounded-[12px] border px-3 text-caption-bold transition-colors tnum",
              atRiskOnly
                ? "border-primary bg-primary text-text-inverse"
                : "border-primary/30 bg-surface-brand text-primary",
            )}
          >
            At risk only · {atRiskCount}
          </button>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStoreFilter("All");
              setStageFilter("All");
              setAtRiskOnly(false);
            }}
            className="cursor-pointer px-2 text-caption-bold text-text-secondary hover:text-text"
          >
            Clear
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-background-subtle/70 text-left">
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
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  DISTANCE
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  ETA
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  AGE
                </th>
                <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted">
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((order) => (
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
                    {order.rider ?? "No rider yet"}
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
                  <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                    {order.distanceLabel}
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    {order.etaLabel}
                  </td>
                  <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                    {order.ageLabel}
                  </td>
                  <td
                    className="px-5 py-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAssigningOrder(order)}
                        title="Assign / Reassign rider"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-surface text-text-secondary hover:bg-background-subtle"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            `Calling ${order.rider ?? order.customerName}`,
                          )
                        }
                        title="Call"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-surface text-text-secondary hover:bg-background-subtle"
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          showToast(`Sent message on ${order.id}`)
                        }
                        title="Message"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-surface text-text-secondary hover:bg-background-subtle"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bottom 2-Column Section: 720px Map + 400px Waiting for a rider */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Map: Where the riders are */}
        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text">Where the riders are</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Bengaluru · 5 stores delivering · positions 9:41 am
              </p>
            </div>
            <Link
              href="/delivery/zones"
              className="text-label-semi text-primary hover:underline"
            >
              Open full map →
            </Link>
          </div>

          {/* Stylized Bengaluru Map Canvas */}
          <div className="relative h-[300px] w-full overflow-hidden rounded-[12px] border border-border bg-surface-warm/60">
            <svg
              viewBox="0 0 600 300"
              className="absolute inset-0 h-full w-full"
              preserveAspectRatio="none"
            >
              <path
                d="M0 110 Q 220 70, 600 130"
                fill="none"
                stroke="#ffffff"
                strokeWidth="12"
              />
              <path
                d="M0 210 Q 300 175, 600 160"
                fill="none"
                stroke="#ffffff"
                strokeWidth="10"
              />
              <path
                d="M170 0 L 145 300"
                fill="none"
                stroke="#ffffff"
                strokeWidth="9"
              />
              <path
                d="M390 0 L 420 300"
                fill="none"
                stroke="#ffffff"
                strokeWidth="11"
              />
            </svg>

            {orders.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => router.push(`/delivery/orders/${order.id}`)}
                style={{ left: `${order.mapX}%`, top: `${order.mapY}%` }}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer whitespace-nowrap rounded-[12px] px-2.5 py-1 text-caption-bold shadow-card transition-transform hover:scale-105 tnum",
                  order.atRisk
                    ? "bg-warning text-text-inverse"
                    : "border border-border bg-surface text-text",
                )}
              >
                <span
                  className={cn(
                    "mr-1.5 inline-block h-2 w-2 rounded-full",
                    order.atRisk
                      ? "bg-surface"
                      : order.stage === "At the door"
                        ? "bg-success"
                        : "bg-primary",
                  )}
                />
                {order.id} ·{" "}
                {order.atRisk
                  ? order.rider
                    ? "12 min late"
                    : `waiting at ${order.store}`
                  : order.stage === "At the door"
                    ? "at the door"
                    : order.rider}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-caption text-text-secondary">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary" />
                On the way
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-success" />
                At the door
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-warning" />
                At risk
              </span>
            </div>
            <span className="text-text-muted">
              6 riders on a drop · 1 delivery still waiting for a rider · BRUVI
              fleet only
            </span>
          </div>
        </Card>

        {/* Waiting for a rider */}
        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-title text-text">Waiting for a rider</h2>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-warning-surface text-caption-bold text-warning tnum">
              {waitingOrder ? 1 : 0}
            </span>
          </div>

          {waitingOrder ? (
            <>
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-heading-s text-text tnum">
                    {waitingOrder.id}
                  </span>
                  <span className="text-caption text-text-secondary tnum">
                    {waitingOrder.store} · ₹{waitingOrder.fee} ·{" "}
                    {waitingOrder.routeKm}
                  </span>
                </div>
                <p className="mt-2 text-body-s text-text-secondary">
                  A drink was spilled at the counter while this order was being
                  packed. It was remade and re-queued at 9:38, so it has been
                  hunting for a rider for 3 minutes. No rider is idle within 1.5
                  km of {waitingOrder.store}.
                </p>
              </div>

              <div className="rounded-[12px] bg-warning-surface p-3.5">
                <div className="flex items-center justify-between text-caption-bold text-warning tnum">
                  <span>Escalates to ops in</span>
                  <span>1:00</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-warning/20">
                  <div className="h-full w-[75%] rounded-full bg-warning" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="default"
                  size="compact"
                  onClick={() => setAssigningOrder(waitingOrder)}
                >
                  Assign a rider
                </Button>
                <Button
                  type="button"
                  variant="workspace"
                  size="compact"
                  onClick={() =>
                    showToast(`Broadcasted ${waitingOrder.id} to wider pool`)
                  }
                >
                  Broadcast
                </Button>
              </div>

              <p className="text-caption text-text-muted">
                Or switch {waitingOrder.store} to pickup-only until a rider
                frees up — the customer is told before they pay.
              </p>

              <div className="space-y-2.5 border-t border-border pt-3">
                <p className="text-caption-bold text-text">
                  Nearest riders to {waitingOrder.store}
                </p>
                {[
                  { name: "Sunil P.", meta: "idle 8 min", dist: "1.9 km", canAssign: true },
                  { name: "Priya N.", meta: "idle 2 min", dist: "4.3 km", canAssign: true },
                  { name: "Zoya R.", meta: "on break till 10:00", dist: "5.8 km", canAssign: false },
                ].map((nr) => (
                  <div
                    key={nr.name}
                    className="flex items-center justify-between gap-2 text-caption"
                  >
                    <span className="text-text">
                      <strong className="text-label-semi">{nr.name}</strong> ·{" "}
                      <span className="text-text-secondary">{nr.meta}</span>
                    </span>
                    <div className="flex items-center gap-3 tnum">
                      <span className="text-text-muted">{nr.dist}</span>
                      {nr.canAssign ? (
                        <button
                          type="button"
                          onClick={() => {
                            assignRider(waitingOrder.id, nr.name);
                            showToast(`Assigned ${nr.name} to ${waitingOrder.id}`);
                          }}
                          className="cursor-pointer text-caption-bold text-primary hover:underline"
                        >
                          Assign
                        </button>
                      ) : (
                        <span className="text-text-muted">On break</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-body-s text-success">
              All active deliveries have a rider assigned.
            </p>
          )}
        </Card>
      </div>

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
