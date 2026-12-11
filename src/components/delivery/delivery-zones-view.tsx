"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { DeliveryModuleHeader, DeliveryTabBar } from "@/components/delivery/delivery-header-and-tabs";
import { cn } from "@/lib/utils/cn";
import { rupees, shortStore, useDeliveryZones, type ZoneItem } from "@/lib/delivery/fleet-api";
import { FleetMap, RING_HEX, type FleetMapStore } from "@/components/delivery/fleet-map";

export const BAND_COLORS = ["bg-primary", "bg-category-matcha", "bg-category-coffee", "bg-info", "bg-warning", "bg-text-muted"];
const RING_BORDERS = ["border-primary", "border-category-matcha", "border-category-coffee", "border-info", "border-warning", "border-text-muted"];

const STATUS_LABEL: Record<ZoneItem["status"], string> = { ACTIVE: "On", PAUSED: "Off", DRAFT: "Not launched", NONE: "Not launched" };
const STATUS_TONE: Record<ZoneItem["status"], string> = {
  ACTIVE: "bg-success-surface text-success",
  PAUSED: "bg-error-surface text-error",
  DRAFT: "bg-background-subtle text-text-secondary",
  NONE: "bg-background-subtle text-text-secondary",
};

export function zoneHref(z: Pick<ZoneItem, "outletId" | "status">) {
  return z.status === "ACTIVE" || z.status === "PAUSED" ? `/delivery/zones/${z.outletId}` : `/delivery/zones/new?store=${z.outletId}`;
}

/** Drawn rings for a store with no map pin yet, one per band, scaled by each band's outer distance. */
function SketchRings({ bands, radiusKm }: { bands: Array<{ toKm: number }>; radiusKm: number | null }) {
  const outer = radiusKm ?? bands[bands.length - 1]?.toKm ?? 1;
  return (
    <div className="relative flex h-[190px] w-full items-center justify-center overflow-hidden rounded-[12px] border border-border bg-surface-warm/60">
      {[...bands].reverse().map((b, ri) => {
        const i = bands.length - 1 - ri;
        const size = Math.max(40, Math.round((b.toKm / outer) * 160));
        return (
          <div
            key={i}
            className={cn("absolute rounded-full border-2", RING_BORDERS[i % RING_BORDERS.length], i === 0 && "bg-surface-brand/40")}
            style={{ width: size, height: size }}
          />
        );
      })}
      <span className="absolute h-3 w-3 rounded-full bg-primary" />
    </div>
  );
}

/** The store's delivery bands as rings on the Google map; falls back to a sketch when the store has no map pin. */
export function BandRings({
  bands,
  radiusKm,
  store,
  height = 220,
}: {
  bands: Array<{ toKm: number }>;
  radiusKm: number | null;
  store: { id: string; name: string; lat: number | null; lng: number | null };
  height?: number;
}) {
  const ringKey = bands.map((b) => b.toKm).join(",") + `|${radiusKm}`;
  const stores = React.useMemo<FleetMapStore[]>(() => {
    if (store.lat === null || store.lng === null) return [];
    const rings = bands.length
      ? bands.map((b, i) => ({ km: b.toKm, color: RING_HEX[i % RING_HEX.length] }))
      : radiusKm
        ? [{ km: radiusKm, color: RING_HEX[0] }]
        : [];
    return [{ id: store.id, name: store.name, lat: store.lat, lng: store.lng, rings, emphasis: true }];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.id, store.name, store.lat, store.lng, ringKey]);

  if (store.lat === null || store.lng === null) {
    return (
      <div className="flex flex-col gap-1.5">
        <SketchRings bands={bands} radiusKm={radiusKm} />
        <p className="text-caption text-text-muted">
          This store has no map pin.{" "}
          <Link href={`/stores/${store.id}`} className="text-primary hover:underline">
            Set it on the Store page
          </Link>{" "}
          to see the zones on the map.
        </p>
      </div>
    );
  }
  // Re-fit when the store or the outer radius changes, so the whole delivery area stays in view.
  return <FleetMap stores={stores} fitKey={`${store.id}|${radiusKm ?? bands.at(-1)?.toKm ?? ""}`} height={height} />;
}

export function DeliveryZonesView({ initialStoreId }: { initialStoreId: string | null }) {
  const router = useRouter();
  const zones = useDeliveryZones();
  const data = zones.data;
  const [selectedId, setSelectedId] = React.useState<string | null>(initialStoreId);
  const items = data?.items ?? [];
  const selected = items.find((s) => s.outletId === selectedId) ?? items.find((s) => s.status === "ACTIVE") ?? items[0] ?? null;

  const exportCsv = () => {
    const csv = [
      ["Store", "Code", "City", "Status", "Radius km", "Zones", "Riders", "Min order ₹", "Free above ₹", "Bands"],
      ...items.map((z) => [
        z.name,
        z.code,
        z.city ?? "",
        STATUS_LABEL[z.status],
        z.radiusKm ?? "",
        z.zonesCount ?? "",
        z.ridersCount,
        z.minOrderPaise / 100,
        z.freeAbovePaise === null ? "" : z.freeAbovePaise / 100,
        z.bands.map((b) => `${b.name} ${b.fromKm}-${b.toKm}km ₹${b.feePaise / 100}`).join("; "),
      ]),
    ]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "delivery-zones.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const s = data?.summary;

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="OPERATIONS · BRUVI DELIVERY"
        title="Delivery zones"
        actions={
          <>
            <Button type="button" variant="workspace" size="compact" onClick={() => router.push("/delivery/settings")} className="px-4">
              Delivery settings
            </Button>
            {selected && (
              <Button type="button" variant="default" size="compact" onClick={() => router.push(zoneHref(selected))} className="px-4">
                {selected.status === "ACTIVE" || selected.status === "PAUSED"
                  ? `Edit ${shortStore(selected.name)} zones`
                  : `Start delivery at ${shortStore(selected.name)}`}
              </Button>
            )}
          </>
        }
      />

      <DeliveryTabBar active="zones" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Stores delivering",
            value: s ? `${s.storesDelivering} of ${s.storesTotal}` : undefined,
            sub: s ? `${s.deliveringCities.join(", ") || "No city yet"} · ${s.storesEnrolled} stores enrolled` : "",
          },
          { label: "Zones mapped", value: s?.zonesMapped, sub: "Distance bands across delivering stores" },
          { label: "Riders in zones", value: s?.ridersInZones, sub: s ? `Of ${s.roster} on the roster` : "" },
          {
            label: "Free above",
            value: s ? (s.freeAbovePaise === null ? "–" : rupees(s.freeAbovePaise)) : undefined,
            sub: s ? (s.feeBandsPaise.length ? `Fees ${s.feeBandsPaise.map((f) => rupees(f)).join(" · ")} by distance` : "No fee bands yet") : "",
          },
        ].map((k) => (
          <div key={k.label} className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
            <p className="text-caption text-text-secondary">{k.label}</p>
            {k.value === undefined ? (
              <div className="mt-2 h-7 w-16 animate-pulse rounded-[4px] bg-background-subtle" />
            ) : (
              <p className="mt-1.5 text-display-s text-text tnum">{k.value}</p>
            )}
            <p className="mt-1 text-caption text-text-muted tnum">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="overflow-hidden rounded-[16px]">
          <div className="flex items-start justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="text-title text-text">Zones by store</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                BRUVI own fleet · partner delivery is set up on Settings → Integrations
              </p>
            </div>
            <button
              type="button"
              onClick={exportCsv}
              disabled={items.length === 0}
              className="shrink-0 cursor-pointer text-label-semi text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              Export CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse">
              <thead>
                <tr className="border-y border-border bg-background-subtle/70 text-left">
                  <th className="px-5 py-2.5 text-overline uppercase text-text-muted">STORE</th>
                  <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">RADIUS</th>
                  <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">ZONES</th>
                  <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">RIDERS</th>
                  <th className="px-5 py-2.5 text-overline uppercase text-text-muted">BRUVI DELIVERY</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((z) => {
                  const isSelected = z.outletId === selected?.outletId;
                  return (
                    <tr
                      key={z.outletId}
                      onClick={() => setSelectedId(z.outletId)}
                      className={cn(
                        "cursor-pointer transition-colors",
                        isSelected ? "border-l-[3px] border-l-primary bg-surface-brand/70" : "hover:bg-background-subtle/50",
                      )}
                    >
                      <td className="px-5 py-3">
                        <p className="text-label-semi text-text">{z.name}</p>
                        <p className="text-caption text-text-muted">{[z.code, z.city, z.manager].filter(Boolean).join(" · ")}</p>
                      </td>
                      <td className="px-3 py-3 text-right text-body-s text-text tnum">{z.radiusKm !== null ? `${z.radiusKm} km` : "–"}</td>
                      <td className="px-3 py-3 text-right text-body-s text-text tnum">{z.zonesCount ?? "–"}</td>
                      <td className="px-3 py-3 text-right text-body-s text-text tnum">{z.ridersCount || "–"}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className={cn("inline-flex shrink-0 items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold", STATUS_TONE[z.status])}>
                              {STATUS_LABEL[z.status]}
                            </span>
                            <span className="truncate text-caption text-text-secondary">{z.statusNote}</span>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!data ? (
              <div className="p-5">
                <ModuleQueryBody error={zones.error} retry={() => zones.refetch()} label="Loading zones…" />
              </div>
            ) : items.length === 0 ? (
              <ModuleEmptyState icon="map" title="No stores yet" description="Stores appear here once they're added under Stores." />
            ) : null}
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            {selected ? (
              <>
                <div>
                  <h2 className="text-title text-text">{shortStore(selected.name)} bands</h2>
                  <p className="mt-0.5 text-caption text-text-secondary tnum">
                    {selected.radiusKm !== null ? `${selected.radiusKm} km radius measured from the store` : "No delivery radius set yet"}
                  </p>
                </div>

                <BandRings bands={selected.bands} radiusKm={selected.radiusKm} store={{ id: selected.outletId, name: selected.name, lat: selected.lat, lng: selected.lng }} />

                {selected.bands.length === 0 ? (
                  <p className="text-caption text-text-muted">No fee bands yet. Start delivery to map this store&apos;s zones.</p>
                ) : (
                  <div className="space-y-2.5 text-body-s">
                    {selected.bands.map((band, i) => (
                      <div key={band.id} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={cn("h-2 w-2 rounded-full", BAND_COLORS[i % BAND_COLORS.length])} />
                          <span className="text-label-semi text-text">{band.name}</span>
                          <span className="text-caption text-text-muted tnum">
                            {band.fromKm} – {band.toKm} km
                          </span>
                          {band.drops > 0 && <span className="text-caption text-text-muted tnum">· {band.sharePct}% of today</span>}
                        </div>
                        <span className="text-label-semi text-text tnum">{rupees(band.feePaise)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-caption">
                  <span className="text-text-secondary tnum">
                    {[
                      selected.freeAbovePaise !== null ? `Free above ${rupees(selected.freeAbovePaise)}` : null,
                      `min order ${rupees(selected.minOrderPaise)}`,
                      selected.hours,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <Link href={zoneHref(selected)} className="shrink-0 text-label-semi text-primary hover:underline">
                    {selected.status === "ACTIVE" || selected.status === "PAUSED" ? "Edit zones →" : "Start delivery →"}
                  </Link>
                </div>
              </>
            ) : (
              <ModuleEmptyState compact icon="map" title="No store selected" description="Pick a store to see its delivery bands." />
            )}
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">Partner delivery</h2>
            <p className="text-body-s text-text-secondary">
              Swiggy and Zomato run their own riders and their own radius. Zones here do not apply to them.
            </p>
            <div className="flex items-center justify-between text-label-semi text-text tnum">
              <span>Swiggy · {data?.partner.swiggyStores ?? "–"} stores</span>
              <span>Zomato · {data?.partner.zomatoStores ?? "–"} stores</span>
            </div>
            <p className="text-caption text-text-muted">Stores with partner orders in the last 30 days.</p>
            <Link href="/settings/integrations" className="text-label-semi text-primary hover:underline">
              Open Settings → Integrations →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
