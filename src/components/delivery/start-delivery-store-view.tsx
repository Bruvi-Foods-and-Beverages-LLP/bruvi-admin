"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormInput } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { DeliveryModuleHeader } from "@/components/delivery/delivery-header-and-tabs";
import { BandRings } from "@/components/delivery/delivery-zones-view";
import { addBand, bandError, bandsForSave, BandsTable, rupeeInput, type BandDraft } from "@/components/delivery/zone-editor-view";
import { cn } from "@/lib/utils/cn";
import {
  errorMessage,
  isNotFound,
  isUuid,
  rupees,
  shortStore,
  useDeliverySettings,
  useDeliveryZone,
  useDeliveryZones,
  useSaveZone,
  type ZoneDetail,
} from "@/lib/delivery/fleet-api";

/** `/delivery/zones/new?store=<outletId>`; without a store, offers the stores not delivering yet. */
export function StartDeliveryStoreView({ storeId }: { storeId: string | null }) {
  const valid = !!storeId && isUuid(storeId);
  const zone = useDeliveryZone(storeId ?? "", valid);
  const z = zone.data;

  if (!storeId) return <PickStore />;

  const notFound = !valid || isNotFound(zone.error);
  if (notFound || !z) {
    return (
      <div className="w-full flex flex-col gap-5 pb-10">
        <DeliveryModuleHeader
          breadcrumb={[
            { label: "Delivery", href: "/delivery" },
            { label: "Zones", href: "/delivery/zones" },
            { label: "New store" },
          ]}
          title={notFound ? "Store not found" : "Start delivery"}
        />
        {notFound ? (
          <Card className="rounded-[16px]">
            <ModuleEmptyState
              icon="store"
              title="Store not found"
              description="This store doesn't exist or isn't one you manage."
              actionLabel="Pick a store"
              actionHref="/delivery/zones/new"
            />
          </Card>
        ) : (
          <ModuleQueryBody error={zone.error} retry={() => zone.refetch()} label="Loading store…" />
        )}
      </div>
    );
  }
  return <StartForm z={z} />;
}

function PickStore() {
  const zones = useDeliveryZones();
  const candidates = (zones.data?.items ?? []).filter((z) => z.status === "DRAFT" || z.status === "NONE");
  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Zones", href: "/delivery/zones" },
          { label: "New store" },
        ]}
        title="Start BRUVI delivery at a store"
        subtitle="Pick a store that runs on partner delivery today."
      />
      <Card className="overflow-hidden rounded-[16px]">
        <div className="px-6 py-4">
          <h2 className="text-title text-text">Stores not delivering yet</h2>
        </div>
        {!zones.data ? (
          <div className="p-5">
            <ModuleQueryBody error={zones.error} retry={() => zones.refetch()} label="Loading stores…" />
          </div>
        ) : candidates.length === 0 ? (
          <ModuleEmptyState
            icon="store"
            title="Every store already delivers"
            description="All stores have BRUVI delivery set up. Edit a store's zones from the Zones tab."
            actionLabel="Back to zones"
            actionHref="/delivery/zones"
          />
        ) : (
          <div className="divide-y divide-border border-t border-border">
            {candidates.map((z) => (
              <Link
                key={z.outletId}
                href={`/delivery/zones/new?store=${z.outletId}`}
                className="flex items-center justify-between gap-3 px-6 py-3.5 hover:bg-background-subtle/50"
              >
                <div>
                  <p className="text-label-semi text-text">{z.name}</p>
                  <p className="text-caption text-text-muted">{[z.code, z.city, z.statusNote].filter(Boolean).join(" · ")}</p>
                </div>
                <span className="text-label-semi text-primary">Start →</span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function StartForm({ z }: { z: ZoneDetail }) {
  const router = useRouter();
  const settings = useDeliverySettings().data?.settings;
  const save = useSaveZone(z.outletId);
  const initialRadius = z.radiusKm ?? z.suggestedBands.at(-1)?.toKm ?? 4;
  const [radiusKm, setRadiusKm] = React.useState(initialRadius);
  const [bands, setBands] = React.useState<BandDraft[]>(() =>
    z.suggestedBands.map((b, i) => ({ key: `s-${i}`, name: b.name, toKm: b.toKm, fee: rupeeInput(b.feePaise) })),
  );
  const [minOrder, setMinOrder] = React.useState(rupeeInput(z.minOrderPaise));
  const [freeAbove, setFreeAbove] = React.useState(rupeeInput(z.freeAbovePaise));
  const [keepPartnerOutside, setKeepPartnerOutside] = React.useState(z.keepPartnerOutside);
  const [intent, setIntent] = React.useState<"ACTIVE" | "DRAFT" | null>(null);

  // Settings carry network defaults; prefill empty rules once they load.
  React.useEffect(() => {
    if (!settings) return;
    setMinOrder((v) => v || rupeeInput(settings.defaultMinOrderPaise));
    setFreeAbove((v) => v || rupeeInput(settings.defaultFreeAbovePaise));
  }, [settings]);

  const err = bandError(bands, radiusKm);
  const blocking = z.checks.filter((c) => !c.ok);
  const marginPaise = z.avgFeePaise - z.riderCostPerDropPaise;
  const ordersByBand = new Map(z.suggestedBands.map((b) => [b.name, b.ordersPerDay]));

  const submit = (status: "ACTIVE" | "DRAFT") => {
    setIntent(status);
    if (err) return;
    save.mutate(
      {
        status,
        radiusKm,
        minOrderPaise: Math.round((Number(minOrder) || 0) * 100),
        freeAbovePaise: freeAbove.trim() ? Math.round(Number(freeAbove) * 100) : null,
        keepPartnerOutside,
        bands: bandsForSave(bands, radiusKm),
      },
      { onSuccess: () => router.push(`/delivery/zones?store=${z.outletId}`) },
    );
  };

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Zones", href: "/delivery/zones" },
          { label: "New store" },
        ]}
        title={z.name}
        badge={<span className="text-body-s text-text-secondary">{z.statusNote || "Partner delivery only today"}</span>}
        actions={
          <>
            <Button type="button" variant="workspace" size="compact" onClick={() => submit("DRAFT")} disabled={save.isPending} className="px-4">
              {save.isPending && intent === "DRAFT" ? "Saving…" : "Save draft"}
            </Button>
            <Button type="button" variant="default" size="compact" onClick={() => submit("ACTIVE")} disabled={save.isPending} className="px-4">
              {save.isPending && intent === "ACTIVE" ? "Turning on…" : "Turn on BRUVI delivery"}
            </Button>
          </>
        }
      />

      {(save.error || (intent && err)) && (
        <div role="alert" className="rounded-[12px] border border-error/20 bg-error-surface px-4 py-2.5 text-caption text-error">
          {save.error ? errorMessage(save.error) : err}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Partner orders a day</p>
          <p className="mt-1.5 text-display-s text-text tnum">{z.partnerStats.ordersPerDay}</p>
          <p className="mt-1 text-caption text-text-muted">Swiggy + Zomato · last 30 days</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Partner commission</p>
          <p className="mt-1.5 text-display-s text-text tnum">{rupees(z.partnerStats.commissionPerWeekPaise)}</p>
          <p className="mt-1 text-caption text-text-muted">a week</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Riders needed</p>
          <p className="mt-1.5 text-display-s text-text tnum">{z.ridersNeeded ?? "–"}</p>
          <p className="mt-1 text-caption text-text-muted tnum">{z.hours ? `for ${z.hours}` : "No partner orders to size from"}</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Margin per drop</p>
          <p className={cn("mt-1.5 text-display-s tnum", marginPaise < 0 ? "text-error" : "text-text")}>
            {marginPaise < 0 ? "" : "+"}
            {rupees(marginPaise)}
          </p>
          <p className="mt-1 text-caption text-text-muted tnum">
            {rupees(z.avgFeePaise)} avg fee vs {rupees(z.riderCostPerDropPaise)} rider cost
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-4">
          <Card className="overflow-hidden rounded-[16px]">
            <div className="flex items-start justify-between gap-3 px-6 py-4">
              <div>
                <h2 className="text-title text-text">Suggested zones</h2>
                <p className="mt-0.5 text-caption text-text-secondary tnum">
                  From the last 30 days of partner orders · {radiusKm} km radius
                </p>
              </div>
              <button
                type="button"
                disabled={bands.length >= 10}
                onClick={() => setBands((b) => addBand(b, radiusKm))}
                className="cursor-pointer text-label-semi text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                + Add band
              </button>
            </div>
            <BandsTable bands={bands} radiusKm={radiusKm} onChange={setBands} showShare={false} />
            <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-border px-6 py-3 text-caption text-text-secondary tnum">
              {[...ordersByBand].map(([name, n]) => (
                <span key={name}>
                  {name} · {n} partner orders a day
                </span>
              ))}
            </div>
          </Card>

          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <h2 className="text-title text-text">Rules</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Radius">
                <FormInput
                  className="h-12 px-4 tnum"
                  suffix="km"
                  type="number"
                  min={1}
                  max={10}
                  step={0.5}
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(Number(e.target.value) || 0)}
                />
              </FormField>
              <FormField label="Minimum order">
                <FormInput
                  className="h-12 px-4 tnum"
                  prefix="₹"
                  inputMode="numeric"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value.replace(/[^\d]/g, ""))}
                />
              </FormField>
              <FormField label="Free above">
                <FormInput
                  className="h-12 px-4 tnum"
                  prefix="₹"
                  inputMode="numeric"
                  value={freeAbove}
                  onChange={(e) => setFreeAbove(e.target.value.replace(/[^\d]/g, ""))}
                />
              </FormField>
            </div>
            <p className="text-caption text-text-muted">
              Delivery hours follow the store’s channel hours{z.hours ? ` · ${z.hours}` : ""}.
            </p>

            <div className="flex items-start gap-3 pt-1">
              <Switch checked={keepPartnerOutside} onCheckedChange={setKeepPartnerOutside} aria-label="Keep partner delivery outside our zones" />
              <div>
                <p className="text-label-semi text-text">Keep partner delivery outside our zones</p>
                <p className="text-caption text-text-secondary tnum">Partner orders beyond {radiusKm} km still come in</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          <div>
            <h2 className="text-title text-text">Coverage</h2>
            <p className="mt-0.5 text-caption text-text-secondary tnum">
              {[z.address, `${radiusKm} km radius`].filter(Boolean).join(" · ")}
            </p>
          </div>
          <BandRings
            bands={bandsForSave(bands, radiusKm)}
            radiusKm={radiusKm}
            store={{ id: z.outletId, name: z.name, lat: z.lat, lng: z.lng }}
            height={240}
          />
        </Card>

        <Card className="flex flex-col gap-3.5 rounded-[16px] p-5">
          <h2 className="text-title text-text">Before turning on</h2>
          <div className="space-y-3">
            {z.checks.map((c) => (
              <div key={c.key} className="flex items-start gap-2.5">
                {c.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                )}
                <div>
                  <p className="text-label-semi text-text">{c.label}</p>
                  {!c.ok && c.key === "riders" && (
                    <Link href="/delivery/riders/new" className="text-caption text-primary hover:underline">
                      Riders → Add rider
                    </Link>
                  )}
                  {!c.ok && c.key !== "riders" && (
                    <Link href={`/stores/${z.outletId}`} className="text-caption text-primary hover:underline">
                      Open {shortStore(z.name)} store settings
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
          {blocking.length > 0 && (
            <p className="text-caption text-text-muted">
              You can still turn delivery on; orders wait for a rider until the roster is in place.
            </p>
          )}
        </Card>
        </div>
      </div>
    </div>
  );
}
