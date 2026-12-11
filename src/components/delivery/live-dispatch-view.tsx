"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeftRight, Eye, Search } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { DeliveryModuleHeader, DeliveryTabBar, liveOverline } from "@/components/delivery/delivery-header-and-tabs";
import { AssignRiderDrawer } from "@/components/delivery/assign-rider-drawer";
import { cn } from "@/lib/utils/cn";
import {
  clockIst,
  errorMessage,
  rupees,
  shortStore,
  useAssignRider,
  useLiveDispatch,
  useRiderCandidates,
  useSaveDeliverySettings,
  type DeliveryItem,
  type DeliveryStage,
  type LiveDispatch,
  type LiveItem,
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

const STAGES: DeliveryStage[] = ["Finding a rider", "Rider assigned", "At the store", "On the way", "At the door", "Running late"];


export function LiveDispatchView() {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [outletId, setOutletId] = React.useState("");
  const [stageFilter, setStageFilter] = React.useState<DeliveryStage | "All">("All");
  const [atRiskOnly, setAtRiskOnly] = React.useState(false);
  const [assigning, setAssigning] = React.useState<DeliveryItem | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const live = useLiveDispatch({ outletId, search: debounced, atRiskOnly });
  const saveSettings = useSaveDeliverySettings();
  const data = live.data;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const rows = React.useMemo(
    () => (data?.items ?? []).filter((d) => stageFilter === "All" || d.stage === stageFilter),
    [data, stageFilter],
  );
  const atRisk = (data?.items ?? []).filter((d) => d.atRisk);
  const waiting = data?.waiting[0] ?? null;
  const paused = data?.settings.autoAssignPaused ?? false;
  const filtered = !!outletId || !!debounced.trim() || atRiskOnly || stageFilter !== "All";

  const toggleAutoAssign = () =>
    saveSettings.mutate(
      { autoAssignPaused: !paused },
      {
        onSuccess: () => showToast(!paused ? "Auto-assign paused across all stores" : "Auto-assign resumed"),
        onError: (e) => showToast(errorMessage(e)),
      },
    );

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline={liveOverline(data?.generatedAt)}
        title="Live dispatch"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={toggleAutoAssign}
              disabled={!data || saveSettings.isPending}
              className="px-4"
            >
              {paused ? "Resume auto-assign" : "Pause auto-assign"}
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => waiting && setAssigning(waiting)}
              disabled={!waiting}
              title={waiting ? undefined : "Every live delivery has a rider"}
              className="px-4"
            >
              Assign waiting order
            </Button>
          </>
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

      {atRisk.length > 0 && data && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-warning/30 bg-warning-surface px-5 py-3.5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <p className="text-label-semi text-text tnum">
                {atRisk.length} of {data.summary.total} deliveries {atRisk.length === 1 ? "is" : "are"} at risk
              </p>
              <p className="text-caption text-text-secondary">
                {atRisk
                  .slice(0, 3)
                  .map((d) => `${d.ref}: ${d.riskReason ?? d.stage} at ${shortStore(d.store)}`)
                  .join(". ")}
                .
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => (atRisk[0].status === "SEARCHING" ? setAssigning(atRisk[0]) : router.push(`/delivery/orders/${atRisk[0].id}`))}
            className="px-4"
          >
            {atRisk[0].status === "SEARCHING" ? `Assign ${atRisk[0].ref}` : `Open ${atRisk[0].ref}`}
          </Button>
        </div>
      )}

      {/* Filter bar + active dispatch table */}
      <Card className="overflow-hidden rounded-[16px]">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border px-5 py-3.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order no., rider, customer"
              aria-label="Search deliveries"
              className="h-9 w-full rounded-[12px] border border-border-input bg-surface pr-3 pl-9 text-body-s text-text placeholder:text-text-muted outline-none focus:border-primary"
            />
          </div>

          <select
            value={outletId}
            onChange={(e) => setOutletId(e.target.value)}
            aria-label="Store"
            className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
          >
            <option value="">Store: All {data?.stores.length ?? ""}</option>
            {data?.stores.map((s) => (
              <option key={s.id} value={s.id}>
                {shortStore(s.name)}
              </option>
            ))}
          </select>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as DeliveryStage | "All")}
            aria-label="Stage"
            className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
          >
            <option value="All">Stage: All</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setAtRiskOnly((v) => !v)}
            className={cn(
              "h-9 cursor-pointer rounded-[12px] border px-3 text-caption-bold transition-colors tnum",
              atRiskOnly ? "border-primary bg-primary text-text-inverse" : "border-primary/30 bg-surface-brand text-primary",
            )}
          >
            At risk only · {data?.summary.atRisk ?? 0}
          </button>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setOutletId("");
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
                <th className="px-5 py-2.5 text-overline uppercase text-text-muted">ORDER</th>
                <th className="px-3 py-2.5 text-overline uppercase text-text-muted">STORE</th>
                <th className="px-3 py-2.5 text-overline uppercase text-text-muted">RIDER</th>
                <th className="px-3 py-2.5 text-overline uppercase text-text-muted">STAGE</th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">DISTANCE</th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">ETA</th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">AGE</th>
                <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => router.push(`/delivery/orders/${d.id}`)}
                  className={cn(
                    "cursor-pointer transition-colors",
                    d.atRisk ? "bg-warning-surface/65 hover:bg-warning-surface" : "hover:bg-background-subtle/50",
                  )}
                >
                  <td className="px-5 py-3 text-label-semi text-text tnum">{d.ref}</td>
                  <td className="px-3 py-3 text-body-s text-text-secondary">{shortStore(d.store)}</td>
                  <td className="px-3 py-3 text-body-s text-text-secondary">{d.riderName ?? "No rider yet"}</td>
                  <td className="px-3 py-3">
                    {d.atRisk ? (
                      <div>
                        <p className="text-label-semi text-text">{d.stage}</p>
                        {d.riskReason && <p className="text-caption text-warning">{d.riskReason}</p>}
                      </div>
                    ) : (
                      <span
                        className={cn(
                          "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                          d.stage === "At the door" ? "bg-success-surface text-success" : "bg-info-surface text-info",
                        )}
                      >
                        {d.stageMeta ?? d.stage}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                    {d.remainingKm !== null ? `${d.remainingKm} km left` : d.distanceKm !== null ? `${d.distanceKm} km` : "—"}
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    {d.status === "SEARCHING" ? "—" : clockIst(d.etaAt ?? d.promisedAt)}
                  </td>
                  <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                    {d.ageMinutes !== null ? `${d.ageMinutes} min` : "—"}
                  </td>
                  <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAssigning(d)}
                        title={d.riderId ? "Reassign rider" : "Assign rider"}
                        aria-label={d.riderId ? `Reassign rider for ${d.ref}` : `Assign rider for ${d.ref}`}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-surface text-text-secondary hover:bg-background-subtle"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                      </button>
                      <Link
                        href={`/delivery/orders/${d.id}`}
                        title="Open delivery"
                        aria-label={`Open ${d.ref}`}
                        className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-border bg-surface text-text-secondary hover:bg-background-subtle"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data ? (
            <div className="p-5">
              <ModuleQueryBody error={live.error} retry={() => live.refetch()} label="Loading live deliveries…" />
            </div>
          ) : rows.length === 0 ? (
            <ModuleEmptyState
              icon="delivery"
              title={filtered ? "No deliveries match these filters" : "No deliveries on the road"}
              description={
                filtered
                  ? "Clear the filters to see every live own-fleet delivery."
                  : "Own-fleet orders appear here as soon as a store hands one to dispatch."
              }
              actionLabel={filtered ? "Clear filters" : undefined}
              onAction={
                filtered
                  ? () => {
                      setSearch("");
                      setOutletId("");
                      setStageFilter("All");
                      setAtRiskOnly(false);
                    }
                  : undefined
              }
            />
          ) : null}
        </div>
      </Card>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <RiderMap data={data} />
        <WaitingCard
          data={data}
          waiting={waiting}
          onOpenDrawer={setAssigning}
          onAssigned={showToast}
        />
      </div>

      <AssignRiderDrawer
        delivery={assigning}
        onClose={() => setAssigning(null)}
        onAssigned={(msg) => {
          setAssigning(null);
          showToast(msg);
        }}
      />
    </div>
  );
}

function RiderMap({ data }: { data: LiveDispatch | undefined }) {
  const router = useRouter();
  const cities = React.useMemo(() => {
    const all = [...(data?.summary.cities ?? []), ...(data?.map.stores ?? []).map((s) => s.city), ...(data?.items ?? []).map((d) => d.city)];
    return [...new Set(all.filter((c): c is string => !!c))];
  }, [data]);
  const [city, setCity] = React.useState<string | null>(null);
  const activeCity = city && cities.includes(city) ? city : cities[0] ?? null;
  const inCity = React.useCallback((c: string | null) => !activeCity || c === activeCity, [activeCity]);

  const { stores, pins, routes, approx } = React.useMemo(() => {
    const items = (data?.items ?? []).filter((d) => d.geo && inCity(d.city));
    const tone = (d: LiveItem): FleetMapTone => (d.atRisk ? "warning" : d.stage === "At the door" ? "success" : "brand");
    const mapStores: FleetMapStore[] = (data?.map.stores ?? [])
      .filter((st) => inCity(st.city))
      .map((st) => ({ id: st.outletId, name: st.name, lat: st.lat, lng: st.lng, rings: [{ km: st.radiusKm, color: TONE_HEX.muted }] }));
    const mapPins: FleetMapPin[] = [];
    const mapRoutes: FleetMapRoute[] = [];
    for (const d of items) {
      const g = d.geo!;
      const open = () => router.push(`/delivery/orders/${d.id}`);
      mapPins.push({
        id: `drop-${d.id}`,
        kind: "drop",
        lat: g.drop.lat,
        lng: g.drop.lng,
        tone: tone(d),
        title: `${d.ref} · drop${d.address ? ` · ${d.address}` : ""}`,
        onClick: open,
      });
      if (g.rider) {
        mapPins.push({
          id: `rider-${d.id}`,
          kind: "rider",
          lat: g.rider.lat,
          lng: g.rider.lng,
          tone: tone(d),
          title: `${d.riderName ?? "Rider"} · ${d.ref} · ${d.late ? `${d.minutesLate} min late` : d.stageMeta ?? d.stage ?? ""}`,
          onClick: open,
        });
        mapRoutes.push({ id: `route-${d.id}`, path: [g.rider, g.drop], tone: tone(d), dashed: true });
      } else {
        mapRoutes.push({ id: `route-${d.id}`, path: [g.store, g.drop], tone: "error", dashed: true });
      }
    }
    for (const r of (data?.map.idleRiders ?? []).filter((x) => inCity(x.city))) {
      mapPins.push({
        id: `idle-${r.riderId}`,
        kind: "rider",
        lat: r.lat,
        lng: r.lng,
        tone: "muted",
        title: `${r.name} · ${r.onBreak ? "on break" : "idle"}`,
        onClick: () => router.push(`/delivery/riders/${r.riderId}`),
      });
    }
    const anyApprox = items.some((d) => d.geo!.drop.approx || d.geo!.rider?.approx) || (data?.map.idleRiders ?? []).some((r) => r.approx);
    return { stores: mapStores, pins: mapPins, routes: mapRoutes, approx: anyApprox };
  }, [data, inCity, router]);

  const missingGeo = (data?.items ?? []).filter((d) => !d.geo && inCity(d.city)).length;

  return (
    <Card className="flex flex-col gap-4 rounded-[16px] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-title text-text">Where the riders are</h2>
          <p className="mt-0.5 text-caption text-text-secondary">
            {[
              activeCity,
              data ? `${data.summary.storesDelivering} stores delivering` : null,
              data ? `positions ${clockIst(data.generatedAt)}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {cities.length > 1 ? (
          <div className="flex gap-1.5">
            {cities.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCity(c)}
                className={cn(
                  "h-8 cursor-pointer rounded-[12px] border px-3 text-caption-bold",
                  c === activeCity ? "border-primary bg-surface-brand text-primary" : "border-border text-text-secondary hover:text-text",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        ) : (
          <Link href="/delivery/zones" className="text-label-semi text-primary hover:underline">
            Open zones →
          </Link>
        )}
      </div>

      {!data ? (
        <div className="h-[300px] w-full animate-pulse rounded-[12px] bg-background-subtle" />
      ) : stores.length === 0 && pins.length === 0 ? (
        <div className="flex h-[300px] w-full items-center justify-center rounded-[12px] border border-border bg-background-subtle">
          <ModuleEmptyState
            compact
            icon="map"
            title="Nothing to show on the map"
            description="No delivering store has a map pin yet. Set the store location on its Store page."
          />
        </div>
      ) : (
        <FleetMap
          stores={stores}
          pins={pins}
          routes={routes}
          fitKey={activeCity ?? "all"}
          height={300}
          legend={
            <>
              <LegendDot color={TONE_HEX.brand} label="On the way" />
              <LegendDot color={TONE_HEX.success} label="At the door" />
              <LegendDot color={TONE_HEX.warning} label="At risk" />
              <LegendDot color={TONE_HEX.muted} label="Idle" />
            </>
          }
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-caption text-text-secondary">
        <span className="text-text-muted">
          {approx
            ? "Dots without a live GPS fix are placed along the route from the store."
            : "Live rider GPS."}
          {missingGeo > 0 ? ` ${missingGeo} not shown: their store has no map pin.` : ""}
        </span>
        {data && (
          <span className="text-text-muted tnum">
            {data.summary.ridersOnDrop} riders on a drop · {data.summary.ridersIdle} idle · {data.summary.waiting} waiting for a rider · BRUVI
            fleet only
          </span>
        )}
      </div>
    </Card>
  );
}

function WaitingCard({
  data,
  waiting,
  onOpenDrawer,
  onAssigned,
}: {
  data: LiveDispatch | undefined;
  waiting: LiveItem | null;
  onOpenDrawer: (d: DeliveryItem) => void;
  onAssigned: (msg: string) => void;
}) {
  const candidates = useRiderCandidates(waiting?.id ?? null);
  const assign = useAssignRider();
  const escalate = data?.settings.escalateAfterMin ?? 4;
  const searching = waiting?.searchingMinutes ?? 0;
  const left = Math.max(0, escalate - searching);
  const pct = Math.min(100, Math.round((searching / Math.max(escalate, 1)) * 100));

  return (
    <Card className="flex flex-col gap-4 rounded-[16px] p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-title text-text">Waiting for a rider</h2>
        <span
          className={cn(
            "inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-caption-bold tnum",
            data?.summary.waiting ? "bg-warning-surface text-warning" : "bg-background-subtle text-text-muted",
          )}
        >
          {data?.summary.waiting ?? 0}
        </span>
      </div>

      {waiting ? (
        <>
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-heading-s text-text tnum">{waiting.ref}</span>
              <span className="text-caption text-text-secondary tnum">
                {[shortStore(waiting.store), rupees(waiting.feePaise), waiting.distanceKm !== null ? `${waiting.distanceKm} km` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
            <p className="mt-2 text-body-s text-text-secondary">
              Placed at {clockIst(waiting.placedAt)} and looking for a rider for {searching} min.
              {waiting.riskReason ? ` ${waiting.riskReason}.` : ""} Auto-assign looks within{" "}
              {data?.settings.nearestRadiusKm ?? "–"} km of {shortStore(waiting.store)} first.
            </p>
          </div>

          <div className="rounded-[12px] bg-warning-surface p-3.5">
            <div className="flex items-center justify-between text-caption-bold text-warning tnum">
              <span>{left > 0 ? "Escalates to ops in" : "Escalated to ops"}</span>
              <span>{left > 0 ? `${left} min` : `${searching - escalate} min ago`}</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-warning/20">
              <div className="h-full rounded-full bg-warning" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <Button type="button" variant="default" size="compact" onClick={() => onOpenDrawer(waiting)}>
            Assign a rider
          </Button>

          <div className="space-y-2.5 border-t border-border pt-3">
            <p className="text-caption-bold text-text">Nearest riders to {shortStore(waiting.store)}</p>
            {candidates.isPending ? (
              <div className="h-16 animate-pulse rounded-[12px] bg-background-subtle" />
            ) : (candidates.data?.items ?? []).length === 0 ? (
              <p className="text-caption text-text-muted">No riders on shift near this store.</p>
            ) : (
              candidates.data!.items.slice(0, 4).map((c) => (
                <div key={c.riderId} className="flex items-center justify-between gap-2 text-caption">
                  <span className="min-w-0 truncate text-text">
                    <strong className="text-label-semi">{c.name}</strong> · <span className="text-text-secondary">{c.meta}</span>
                  </span>
                  <div className="flex shrink-0 items-center gap-3 tnum">
                    {c.distanceKm !== null && <span className="text-text-muted">{c.distanceKm} km</span>}
                    {c.onBreak ? (
                      <span className="text-text-muted">On break</span>
                    ) : (
                      <button
                        type="button"
                        disabled={assign.isPending}
                        onClick={() =>
                          assign.mutate(
                            { deliveryId: waiting.id, riderId: c.riderId, notifyCustomer: true, extraPayPaise: 0 },
                            {
                              onSuccess: () => onAssigned(`Assigned ${c.name} to ${waiting.ref}`),
                              onError: (e) => onAssigned(errorMessage(e)),
                            },
                          )
                        }
                        className="cursor-pointer text-caption-bold text-primary hover:underline disabled:opacity-50"
                      >
                        Assign
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      ) : (
        <ModuleEmptyState
          compact
          icon="success"
          title="Every delivery has a rider"
          description="Orders that can't find a rider within the nearest-rider radius show up here."
        />
      )}
    </Card>
  );
}
