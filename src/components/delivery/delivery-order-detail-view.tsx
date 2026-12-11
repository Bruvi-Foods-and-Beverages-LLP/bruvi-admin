"use client";

import * as React from "react";
import Link from "next/link";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { DeliveryModuleHeader, DeliveryTabBar } from "@/components/delivery/delivery-header-and-tabs";
import { AssignRiderDrawer } from "@/components/delivery/assign-rider-drawer";
import { cn } from "@/lib/utils/cn";
import {
  CHANNEL_LABEL,
  clockIst,
  dateIst,
  isNotFound,
  isUuid,
  rupees,
  shortStore,
  useDeliveryDetail,
  type DeliveryDetail,
} from "@/lib/delivery/fleet-api";
import {
  FleetMap,
  LegendDot,
  TONE_HEX,
  type FleetMapPin,
  type FleetMapRoute,
  type FleetMapStore,
  type FleetMapTone,
} from "@/components/delivery/fleet-map";

const ACTIVE = new Set(["SEARCHING", "ASSIGNED", "AT_STORE", "PICKED_UP", "AT_DROP"]);

const STATUS_LABEL: Record<string, string> = {
  DELIVERED: "Delivered",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  RETURNED: "Returned",
};

function badgeTone(d: DeliveryDetail) {
  if (d.status === "DELIVERED") return "bg-success-surface text-success";
  if (d.status === "FAILED" || d.status === "RETURNED" || d.status === "CANCELLED") return "bg-error-surface text-error";
  if (d.atRisk) return "bg-warning-surface text-warning";
  return "bg-info-surface text-info";
}

function timeWithSeconds(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function DeliveryOrderDetailView({ orderId }: { orderId: string }) {
  const valid = isUuid(orderId);
  const detail = useDeliveryDetail(orderId, valid);
  const d = detail.data;
  const notFound = !valid || isNotFound(detail.error);
  const [assigning, setAssigning] = React.useState(false);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const exportLog = () => {
    if (!d) return;
    const csv = [
      ["Time (IST)", "Event", "Detail", "By"],
      ...d.timeline.map((e) => [new Date(e.at).toISOString(), e.title, e.detail ?? "", e.actorType]),
    ]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${d.ref}-timeline.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const active = d ? ACTIVE.has(d.status) : false;
  const ownFleet = d?.channel === "OWN_FLEET";

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Live", href: "/delivery/live" },
          { label: d?.ref ?? (notFound ? "Not found" : "…") },
        ]}
        title={d?.ref ?? (notFound ? "Delivery not found" : "Delivery")}
        badge={
          d ? (
            <span className={cn("inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold", badgeTone(d))}>
              {d.stage ?? STATUS_LABEL[d.status] ?? d.status}
            </span>
          ) : undefined
        }
        subtitle={
          d
            ? [
                CHANNEL_LABEL[d.channel],
                shortStore(d.store),
                d.customerName,
                `placed ${clockIst(d.placedAt)}`,
                rupees(d.orderValuePaise),
              ]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
        actions={
          d ? (
            <>
              {d.orderId && (
                <Button asChild variant="workspace" size="compact" className="px-4">
                  <Link href={`/orders/${d.orderId}`}>Open order</Link>
                </Button>
              )}
              {ownFleet && active && (
                <Button type="button" variant="workspace" size="compact" onClick={() => setAssigning(true)} className="px-4">
                  {d.riderId ? "Reassign rider" : "Assign rider"}
                </Button>
              )}
              <Button asChild variant="default" size="compact" className="px-4">
                <Link href="/delivery/live">Open on Live dispatch</Link>
              </Button>
            </>
          ) : undefined
        }
      />

      <DeliveryTabBar active="live" />

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer text-text-inverse-muted hover:text-text-inverse">
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      {notFound ? (
        <Card className="rounded-[16px]">
          <ModuleEmptyState
            icon="delivery"
            title="Delivery not found"
            description="This delivery doesn't exist or isn't in a store you manage. Pick one from Live dispatch."
            actionLabel="Back to Live dispatch"
            actionHref="/delivery/live"
          />
        </Card>
      ) : !d ? (
        <ModuleQueryBody error={detail.error} retry={() => detail.refetch()} label="Loading delivery…" />
      ) : (
        <DetailBody d={d} onExport={exportLog} />
      )}

      <AssignRiderDrawer
        delivery={assigning && d ? d : null}
        onClose={() => setAssigning(false)}
        onAssigned={(msg) => {
          setAssigning(false);
          showToast(msg);
        }}
      />
    </div>
  );
}

function DetailBody({ d, onExport }: { d: DeliveryDetail; onExport: () => void }) {
  const ownFleet = d.channel === "OWN_FLEET";
  const active = ACTIVE.has(d.status);
  const p = d.promise;
  const spare = p.minutesToSpare;
  const currentStep = p.steps.findIndex((s) => !s.done);

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex flex-col gap-4">
        {/* Rider trail */}
        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text">{ownFleet ? "Rider trail" : "Partner delivery"}</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                {[d.riderName ?? (d.status === "SEARCHING" ? "No rider yet" : null), active ? "auto-refresh every 10 s" : dateIst(d.placedAt)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            {active && (
              <Link href="/delivery/live" className="text-label-semi text-primary hover:underline">
                Follow live →
              </Link>
            )}
          </div>

          <TrailMap d={d} active={active} />

          <div className="grid grid-cols-2 gap-4 border-t border-border pt-3 sm:grid-cols-4">
            <div>
              <p className="text-caption text-text-muted">Stage</p>
              <p className="mt-0.5 text-label-semi text-text">{d.stage ?? STATUS_LABEL[d.status] ?? d.status}</p>
            </div>
            <div>
              <p className="text-caption text-text-muted">Route</p>
              <p className="mt-0.5 text-label-semi text-text tnum">
                {d.distanceKm === null
                  ? "—"
                  : d.remainingKm !== null && active
                    ? `${d.remainingKm} of ${d.distanceKm} km left`
                    : `${d.distanceKm} km`}
              </p>
            </div>
            <div>
              <p className="text-caption text-text-muted">{d.deliveredAt ? "Delivered" : "ETA"}</p>
              <p className={cn("mt-0.5 text-label-semi tnum", d.late ? "text-warning" : "text-success")}>
                {d.deliveredAt
                  ? clockIst(d.deliveredAt)
                  : d.etaAt || p.expectedAt
                    ? `${clockIst(d.etaAt ?? p.expectedAt)} · ${d.late ? `${d.minutesLate} min late` : "on time"}`
                    : "—"}
              </p>
            </div>
            <div>
              <p className="text-caption text-text-muted">Handover code</p>
              <p className="mt-0.5 text-heading-s text-text tnum">{d.handoverCode ?? "—"}</p>
            </div>
          </div>
        </Card>

        {/* Timeline */}
        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text tnum">Timeline · {d.timeline.length} events</h2>
              <p className="mt-0.5 text-caption text-text-muted">Store clock · IST</p>
            </div>
            <button
              type="button"
              onClick={onExport}
              disabled={d.timeline.length === 0}
              className="cursor-pointer text-label-semi text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              Export log
            </button>
          </div>

          {d.timeline.length === 0 ? (
            <ModuleEmptyState compact icon="time" title="No events yet" description="Events appear as the order moves through dispatch." />
          ) : (
            <div className="space-y-4">
              {d.timeline.map((ev, i) => {
                const isCurrent = active && i === d.timeline.length - 1;
                return (
                  <div key={ev.id} className="flex items-start gap-4">
                    <span className={cn("w-16 shrink-0 text-caption tnum", isCurrent ? "text-label-semi text-text" : "text-text-muted")}>
                      {timeWithSeconds(ev.at)}
                    </span>
                    <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", isCurrent ? "bg-primary" : "bg-border-strong")} />
                    <div className="min-w-0">
                      <p className="text-label-semi text-text">{ev.title}</p>
                      {ev.detail && <p className="mt-0.5 text-caption text-text-secondary">{ev.detail}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {active && (
            <div className="space-y-2 border-t border-border pt-3 text-caption">
              <p className="text-overline uppercase text-text-muted">UP NEXT</p>
              {p.steps
                .filter((s) => !s.done)
                .map((s, i) => (
                  <div key={s.key} className="flex items-start gap-4 text-text-secondary">
                    <span className="w-16 shrink-0 tnum">{i === 0 && (d.etaAt ?? p.expectedAt) ? `~${clockIst(d.etaAt ?? p.expectedAt)}` : "–"}</span>
                    <span>
                      {s.label}
                      {s.key === "delivered" && d.handoverCode ? ` · customer reads code ${d.handoverCode} back to the rider` : ""}
                    </span>
                  </div>
                ))}
            </div>
          )}

          {d.incidents.length > 0 && (
            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-overline uppercase text-text-muted">INCIDENTS</p>
              {d.incidents.map((inc) => (
                <Link
                  key={inc.id}
                  href={`/delivery/incidents/${inc.id}`}
                  className="flex items-center justify-between gap-3 text-caption hover:underline"
                >
                  <span className="text-text">
                    <strong className="text-label-semi">{inc.code}</strong> · {inc.title}
                  </span>
                  <span className={cn("text-caption-bold", inc.status === "OPEN" ? "text-error" : "text-text-muted")}>
                    {inc.status === "OPEN" ? "Open" : "Resolved"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        {/* Promise */}
        <div className="rounded-[16px] bg-surface-inverse p-5 text-text-inverse shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-overline uppercase text-text-inverse-secondary">PROMISE</span>
            {spare !== null && (
              <span
                className={cn(
                  "inline-flex items-center rounded-[12px] bg-surface-inverse-raised px-2.5 py-0.5 text-caption-bold tnum",
                  spare >= 0 ? "text-success-on-dark" : "text-warning",
                )}
              >
                {spare >= 0 ? `${spare} min to spare` : `${Math.abs(spare)} min late`}
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
            <span className="text-display-s text-text-inverse tnum">{p.promisedAt ? clockIst(p.promisedAt) : "—"}</span>
            <span className="text-caption text-text-inverse-secondary tnum">
              placed at {clockIst(d.placedAt)}
              {p.doorToDoorMinutes !== null ? ` · ${p.doorToDoorMinutes} min door to door` : ""}
            </span>
          </div>
          <div className="mt-4 grid gap-2 text-caption" style={{ gridTemplateColumns: `repeat(${Math.max(p.steps.length, 1)}, minmax(0, 1fr))` }}>
            {p.steps.map((step, i) => (
              <div key={step.key} className="space-y-1.5">
                <div className={cn("h-1.5 w-full rounded-full", step.done ? "bg-accent" : "bg-surface-inverse-raised")} />
                <p className={cn(i === currentStep ? "text-label-semi text-text-inverse" : "text-text-inverse-muted")}>{step.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Rider */}
        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          {d.rider ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-brand text-label-semi text-primary">
                    {d.rider.initials}
                  </span>
                  <div>
                    {d.rider.id ? (
                      <Link href={`/delivery/riders/${d.rider.id}`} className="text-label-semi text-text hover:underline">
                        {d.rider.name}
                      </Link>
                    ) : (
                      <p className="text-label-semi text-text">{d.rider.name}</p>
                    )}
                    <p className="text-caption text-text-secondary">
                      {[
                        d.rider.partner ? "Partner rider" : shortStore(d.store),
                        d.rider.vehicleLabel,
                        d.rider.shiftSince ? `since ${clockIst(d.rider.shiftSince)}` : null,
                        d.rider.phoneMasked,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>
                {d.rider.statusLabel && (
                  <span className="inline-flex shrink-0 items-center rounded-[12px] bg-info-surface px-2.5 py-0.5 text-caption-bold text-info">
                    {d.rider.statusLabel}
                  </span>
                )}
              </div>

              {!d.rider.partner && (
                <div className="grid grid-cols-3 gap-3 border-t border-border pt-3">
                  <div>
                    <p className="text-caption text-text-muted">Rating</p>
                    <p className="mt-0.5 text-label-semi text-text tnum">{d.rider.rating ? `${d.rider.rating} ★` : "—"}</p>
                  </div>
                  <div>
                    <p className="text-caption text-text-muted">Drops today</p>
                    <p className="mt-0.5 text-label-semi text-text tnum">{d.rider.dropsToday ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-caption text-text-muted">This drop pays</p>
                    <p className="mt-0.5 text-label-semi text-text tnum">{rupees(d.money.riderPayPaise)}</p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <ModuleEmptyState
              compact
              icon="users"
              title="No rider yet"
              description={ownFleet ? "Assign a rider from the header or Live dispatch." : "The partner hasn't shared a rider yet."}
            />
          )}
        </Card>

        {/* Customer & address */}
        <Card className="flex flex-col gap-3 rounded-[16px] p-5">
          <p className="text-label-semi text-text">{d.customerName ?? "Customer"}</p>
          {d.customerPhoneMasked && <p className="text-body-s text-text-secondary tnum">{d.customerPhoneMasked}</p>}
          <div>
            <p className="text-caption text-text-muted">
              Drop address{d.distanceKm !== null ? ` · ${d.distanceKm} km from the store` : ""}
              {d.zone ? ` · ${d.zone.name}` : ""}
            </p>
            <p className="mt-0.5 text-label-semi text-text">{d.address ?? "—"}</p>
          </div>
          {d.noteToRider && (
            <div className="rounded-[12px] bg-warning-surface p-3 text-caption text-text">Note to rider: “{d.noteToRider}”</div>
          )}
          {d.failureReason && (
            <div className="rounded-[12px] bg-error-surface p-3 text-caption text-text">
              <strong className="text-caption-bold text-error">{d.failureReason}</strong>
              {d.failureDetail ? ` · ${d.failureDetail}` : ""}
            </div>
          )}
        </Card>

        {/* Money */}
        <Card className="flex flex-col gap-3 rounded-[16px] p-5">
          <h2 className="text-title text-text">Money</h2>
          <div className="space-y-2 text-body-s">
            <div className="flex items-center justify-between">
              <span className="text-text-secondary">Order value</span>
              <span className="text-label-semi text-text tnum">{rupees(d.money.orderValuePaise)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-secondary">
                Delivery fee{d.zone ? ` · ${d.zone.name}` : ""}
                {d.distanceKm !== null ? ` · ${d.distanceKm} km` : ""}
              </span>
              <span className="text-label-semi text-text tnum">{rupees(d.money.feePaise)}</span>
            </div>
            {ownFleet && (
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Rider pay for this drop</span>
                <span className="text-label-semi text-text tnum">{rupees(d.money.riderPayPaise)}</span>
              </div>
            )}
            {!ownFleet && (
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Partner commission</span>
                <span className="text-label-semi text-error tnum">–{rupees(d.money.partnerCommissionPaise)}</span>
              </div>
            )}
            {d.money.refundPaise > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Refunded</span>
                <span className="text-label-semi text-error tnum">–{rupees(d.money.refundPaise)}</span>
              </div>
            )}
          </div>
          {ownFleet && (
            <div className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-warm p-3">
              <div>
                <p className="text-caption-bold text-category-coffee">Tip · offered after delivery</p>
                <p className="text-caption text-text-secondary">
                  Passes to {d.riderName ?? "the rider"} whole · BRUVI takes nothing
                </p>
              </div>
              <span className="shrink-0 text-caption-bold text-category-coffee tnum">
                {d.money.tipPaise > 0 ? rupees(d.money.tipPaise) : d.status === "DELIVERED" ? "No tip" : "Not yet charged"}
              </span>
            </div>
          )}
          {ownFleet && (
            <p className="text-caption text-text-muted tnum">
              {d.money.toFreeDeliveryPaise !== null && d.money.toFreeDeliveryPaise > 0
                ? `${rupees(d.money.toFreeDeliveryPaise)} more would have made delivery free. `
                : ""}
              The {rupees(d.money.feePaise)} fee covers {rupees(d.money.riderPayPaise)} of rider cost on this drop.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}

function TrailMap({ d, active }: { d: DeliveryDetail; active: boolean }) {
  const g = d.geo;
  const { stores, pins, routes } = React.useMemo(() => {
    if (!g) return { stores: [] as FleetMapStore[], pins: [] as FleetMapPin[], routes: [] as FleetMapRoute[] };
    const tone: FleetMapTone = d.atRisk ? "warning" : d.status === "DELIVERED" ? "success" : d.status === "FAILED" || d.status === "RETURNED" ? "error" : "brand";
    const mapPins: FleetMapPin[] = [
      { id: "drop", kind: "drop", lat: g.drop.lat, lng: g.drop.lng, tone: d.status === "DELIVERED" ? "success" : tone, title: `Drop · ${d.address ?? d.customerName ?? ""}` },
    ];
    if (g.rider && active) {
      mapPins.push({ id: "rider", kind: "rider", lat: g.rider.lat, lng: g.rider.lng, tone, title: `${d.riderName ?? "Rider"} · ${d.stageMeta ?? d.stage ?? ""}` });
    }
    const mapRoutes: FleetMapRoute[] = [{ id: "route", path: [g.store, g.drop], tone: "muted", dashed: true }];
    if (g.rider && active && d.status !== "AT_DROP") mapRoutes.push({ id: "left", path: [g.rider, g.drop], tone, dashed: false });
    return {
      stores: [{ id: d.outletId, name: d.store, lat: g.store.lat, lng: g.store.lng }],
      pins: mapPins,
      routes: mapRoutes,
    };
  }, [g, d, active]);

  if (!g) {
    return (
      <div className="flex h-[220px] w-full items-center justify-center rounded-[12px] border border-border bg-background-subtle">
        <ModuleEmptyState compact icon="map" title="No map for this delivery" description="The store has no map pin yet. Set it on the Store page." />
      </div>
    );
  }
  const approx = g.drop.approx || !!g.rider?.approx;
  return (
    <div className="flex flex-col gap-1.5">
      <FleetMap
        stores={stores}
        pins={pins}
        routes={routes}
        fitKey={d.id}
        height={240}
        legend={
          <>
            <LegendDot color="#0F2340" label={shortStore(d.store)} />
            {active && g.rider && <LegendDot color={TONE_HEX.brand} label={d.riderName ?? "Rider"} />}
            <LegendDot color={d.status === "DELIVERED" ? TONE_HEX.success : TONE_HEX.brand} label="Drop" />
          </>
        }
      />
      {approx && (
        <p className="text-caption text-text-muted">
          {g.drop.approx ? "The order has no drop pin, so the drop is placed at its distance from the store. " : ""}
          {g.rider?.approx && active ? "No live GPS from the rider yet; the dot follows the delivery stage." : ""}
        </p>
      )}
    </div>
  );
}
