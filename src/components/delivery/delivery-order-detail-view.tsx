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
import { useDeliveryOrdersVM } from "@/hooks/use-delivery-viewmodel";
import { cn } from "@/lib/utils/cn";

const TIMELINE_EVENTS = [
  { time: "9:18:04", title: "Order placed in app · delivery", sub: "Nikhil T. · BRUVI app v3.2 · 2 items · Brigade Trinity, 1.2 km" },
  { time: "9:18:06", title: "Payment authorised · UPI", sub: "Razorpay · ₹649.95 · UPI ref 4290 7712 0188" },
  { time: "9:18:33", title: "Auto-accepted by Indiranagar", sub: "Promised 9:46 am · 5 min prep + 24 min average ride" },
  { time: "9:18:34", title: "Ticket sent to Bar 2 KDS", sub: "KDS-IND-BAR2 · 4th in queue · 2 drinks" },
  { time: "9:31:12", title: "Started by Arjun S.", sub: "Barista · Bar 2 · waited 12:38 in the 9:30 rush" },
  { time: "9:33:05", title: "Rider auto-assigned · Farhan S.", sub: "Idle 0.6 km from the store · accepted in 11 s" },
  { time: "9:36:20", title: "Ready on KDS", sub: "Make time 5:08 · bagged and sealed for delivery" },
  { time: "9:38:30", title: "Picked up by Farhan S.", sub: "Handover code 7421 sent to the customer · 1.2 km route" },
  { time: "9:41 now", title: "On the way · 0.8 km left", sub: "ETA 9:46 am · 5 min to go · on time", isCurrent: true },
];

export function DeliveryOrderDetailView({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { orders } = useDeliveryOrdersVM();
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const order =
    orders.find((o) => o.id.toLowerCase() === orderId.toLowerCase()) ??
    orders[3] ??
    orders[0];

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Live", href: "/delivery/live" },
          { label: order.id },
        ]}
        title={order.id}
        badge={
          <span className="inline-flex items-center rounded-[12px] bg-info-surface px-2.5 py-0.5 text-caption-bold text-info">
            {order.stage}
          </span>
        }
        subtitle={`BRUVI delivery · ${order.store} · ${order.customerName} · placed 9:18 am · ₹649.95`}
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => showToast(`Messaging ${order.customerName}`)}
              className="px-4"
            >
              Message customer
            </Button>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() =>
                showToast(`Calling ${order.rider ?? "assigned rider"}`)
              }
              className="px-4"
            >
              Call {order.rider ?? "rider"}
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => router.push("/delivery/live")}
              className="px-4"
            >
              Open on Live dispatch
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

      {/* 2-Column Body (720px + 16px + 400px) */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Left Column */}
        <div className="flex flex-col gap-4">
          {/* Rider Trail */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">Rider trail</h2>
                <p className="mt-0.5 text-caption text-text-secondary">
                  {order.rider ?? "Farhan S."} · updated 9:41 am · ping every 15 s
                </p>
              </div>
              <Link
                href="/delivery/live"
                className="text-label-semi text-primary hover:underline"
              >
                Follow live →
              </Link>
            </div>

            <div className="relative h-[220px] w-full overflow-hidden rounded-[12px] border border-border bg-surface-warm/60">
              <svg
                viewBox="0 0 600 220"
                className="absolute inset-0 h-full w-full"
                preserveAspectRatio="none"
              >
                <path
                  d="M70 175 L 260 120 L 380 85 L 510 55"
                  fill="none"
                  stroke="#1c3a66"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />
              </svg>
              <span className="absolute top-[74%] left-[12%] rounded-[12px] border border-border bg-surface px-2.5 py-1 text-caption-bold text-text shadow-card">
                ● {order.store}
              </span>
              <span className="absolute top-[36%] left-[60%] -translate-x-1/2 rounded-[12px] bg-primary px-3 py-1 text-caption-bold text-text-inverse shadow-card tnum">
                ● {order.rider ?? "Farhan S."} · 0.8 km left
              </span>
              <span className="absolute top-[18%] right-[6%] rounded-[12px] border border-border bg-surface px-2.5 py-1 text-caption-bold text-text shadow-card">
                ● Brigade Trinity
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-border pt-3 sm:grid-cols-4">
              <div>
                <p className="text-caption text-text-muted">Stage</p>
                <p className="mt-0.5 text-label-semi text-text">{order.stage}</p>
              </div>
              <div>
                <p className="text-caption text-text-muted">Route</p>
                <p className="mt-0.5 text-label-semi text-text tnum">
                  0.8 of {order.routeKm} left
                </p>
              </div>
              <div>
                <p className="text-caption text-text-muted">ETA</p>
                <p className="mt-0.5 text-label-semi text-success tnum">
                  {order.etaLabel} · on time
                </p>
              </div>
              <div>
                <p className="text-caption text-text-muted">Handover code</p>
                <p className="mt-0.5 text-heading-s text-text tnum">
                  {order.handoverCode}
                </p>
              </div>
            </div>
          </Card>

          {/* Timeline · 9 events */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">Timeline · 9 events</h2>
                <p className="mt-0.5 text-caption text-text-muted">
                  Store clock · IST
                </p>
              </div>
              <button
                type="button"
                onClick={() => showToast(`Exported timeline log for ${order.id}`)}
                className="cursor-pointer text-label-semi text-primary hover:underline"
              >
                Export log
              </button>
            </div>

            <div className="space-y-4">
              {TIMELINE_EVENTS.map((ev) => (
                <div key={ev.time} className="flex items-start gap-4">
                  <span
                    className={cn(
                      "w-16 shrink-0 text-caption tnum",
                      ev.isCurrent
                        ? "text-label-semi text-text"
                        : "text-text-muted",
                    )}
                  >
                    {ev.time}
                  </span>
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      ev.isCurrent ? "bg-primary" : "bg-border-strong",
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-label-semi text-text">{ev.title}</p>
                    <p className="mt-0.5 text-caption text-text-secondary">
                      {ev.sub}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-border pt-3 text-caption">
              <p className="text-overline uppercase text-text-muted">UP NEXT</p>
              <div className="flex items-start gap-4 text-text-secondary">
                <span className="w-16 shrink-0 tnum">~9:46</span>
                <span>
                  At the door · {order.customerName} reads code{" "}
                  {order.handoverCode} back to the rider
                </span>
              </div>
              <div className="flex items-start gap-4 text-text-secondary">
                <span className="w-16 shrink-0">–</span>
                <span>
                  Delivered · the app offers a tip, which goes to{" "}
                  {order.rider ?? "Farhan S."} whole
                </span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column (400px) */}
        <div className="flex flex-col gap-4">
          {/* Promise Card */}
          <div className="rounded-[16px] bg-surface-inverse p-5 text-text-inverse shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-overline uppercase text-text-inverse-secondary">
                PROMISE
              </span>
              <span className="inline-flex items-center rounded-[12px] bg-surface-inverse-raised px-2.5 py-0.5 text-caption-bold text-success-on-dark tnum">
                5 min to spare
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-display-s text-text-inverse tnum">9:46</span>
              <span className="text-caption text-text-inverse-secondary tnum">
                promised at 9:18 · 28 min door to door
              </span>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-2 text-caption">
              {["Accepted", "Made", "On the way", "Delivered"].map((step, i) => (
                <div key={step} className="space-y-1.5">
                  <div
                    className={cn(
                      "h-1.5 w-full rounded-full",
                      i <= 2 ? "bg-accent" : "bg-surface-inverse-raised",
                    )}
                  />
                  <p
                    className={cn(
                      i === 2
                        ? "text-label-semi text-text-inverse"
                        : "text-text-inverse-muted",
                    )}
                  >
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Rider Card */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-brand text-label-semi text-primary">
                  FS
                </span>
                <div>
                  <p className="text-label-semi text-text">
                    {order.rider ?? "Farhan S."}
                  </p>
                  <p className="text-caption text-text-secondary">
                    {order.store} · KA-03-JF-2214 · since 7:00 am
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center rounded-[12px] bg-info-surface px-2.5 py-0.5 text-caption-bold text-info">
                On a drop
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 border-t border-border pt-3">
              <div>
                <p className="text-caption text-text-muted">Rating</p>
                <p className="mt-0.5 text-label-semi text-text tnum">4.8 ★</p>
              </div>
              <div>
                <p className="text-caption text-text-muted">Drops today</p>
                <p className="mt-0.5 text-label-semi text-text tnum">6</p>
              </div>
              <div>
                <p className="text-caption text-text-muted">This drop pays</p>
                <p className="mt-0.5 text-label-semi text-text tnum">₹22</p>
              </div>
            </div>
          </Card>

          {/* Customer & Address Card */}
          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <div className="flex items-center justify-between">
              <p className="text-label-semi text-text">{order.customerName}</p>
              <span className="text-caption text-text-muted tnum">
                14 orders · since Jun 2025
              </span>
            </div>
            <p className="text-body-s text-text-secondary tnum">
              {order.customerPhoneMasked}
            </p>
            <div>
              <p className="text-caption text-text-muted">
                Drop address · {order.routeKm} from the store
              </p>
              <p className="mt-0.5 text-label-semi text-text">
                {order.address}
              </p>
            </div>
            {order.noteToRider && (
              <div className="rounded-[12px] bg-warning-surface p-3 text-caption text-text">
                Note to rider: “{order.noteToRider}”
              </div>
            )}
          </Card>

          {/* Money Card */}
          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">Money</h2>
            <div className="space-y-2 text-body-s">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Subtotal · 2 drinks</span>
                <span className="text-label-semi text-text tnum">₹580.00</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">
                  Delivery fee · Zone A · 1.2 km
                </span>
                <span className="text-label-semi text-text tnum">
                  ₹{order.fee}.00
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">
                  GST 5% on ₹619 · fee included (CGST 2.5% + SGST 2.5%)
                </span>
                <span className="text-label-semi text-text tnum">₹30.95</span>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-label-semi text-text">Total paid · UPI</span>
              <span className="text-heading-s text-text tnum">₹649.95</span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-warm p-3">
              <div>
                <p className="text-caption-bold text-category-coffee">
                  Tip · offered after delivery
                </p>
                <p className="text-caption text-text-secondary">
                  Passes to {order.rider ?? "Farhan S."} whole · BRUVI takes
                  nothing
                </p>
              </div>
              <span className="shrink-0 text-caption-bold text-category-coffee">
                Not yet charged
              </span>
            </div>
            <p className="text-caption text-text-muted tnum">
              ₹119 more would have made delivery free. The ₹39 fee covers ₹41 of
              rider cost on this drop.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
