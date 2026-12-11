"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormInput } from "@/components/ui/form-field";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { DeliveryModuleHeader, DeliveryTabBar } from "@/components/delivery/delivery-header-and-tabs";
import { BAND_COLORS, BandRings } from "@/components/delivery/delivery-zones-view";
import { cn } from "@/lib/utils/cn";
import {
  errorMessage,
  isNotFound,
  isUuid,
  rupees,
  shortStore,
  useDeliveryZone,
  useSaveZone,
  type ZoneDetail,
  type ZoneUpdate,
} from "@/lib/delivery/fleet-api";

export interface BandDraft {
  key: string;
  name: string;
  toKm: number;
  fee: string;
  drops?: number;
  sharePct?: number;
}

const round1 = (v: number) => Math.round(v * 10) / 10;

/** Bands are contiguous: each starts where the previous ends, and the last ends at the radius. */
export function bandsForSave(bands: BandDraft[], radiusKm: number): ZoneUpdate["bands"] {
  return bands.map((b, i) => ({
    name: b.name.trim() || `Zone ${String.fromCharCode(65 + i)}`,
    toKm: i === bands.length - 1 ? radiusKm : b.toKm,
    feePaise: Math.round((Number(b.fee) || 0) * 100),
  }));
}

export function bandError(bands: BandDraft[], radiusKm: number): string | null {
  if (bands.length === 0) return "Add at least one distance band";
  let from = 0;
  for (const [i, b] of bandsForSave(bands, radiusKm).entries()) {
    if (!(b.toKm > from)) return `${b.name || `Band ${i + 1}`} must end after ${from} km`;
    if (b.feePaise < 0) return `${b.name} needs a fee`;
    from = b.toKm;
  }
  return null;
}

export function rupeeInput(paise: number | null | undefined) {
  return paise === null || paise === undefined ? "" : String(Math.round(paise / 100));
}

export function BandsTable({
  bands,
  radiusKm,
  onChange,
  showShare,
}: {
  bands: BandDraft[];
  radiusKm: number;
  onChange: (b: BandDraft[]) => void;
  showShare: boolean;
}) {
  const froms = bands.map((_, i) => (i === 0 ? 0 : bands[i - 1].toKm));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] border-collapse">
        <thead>
          <tr className="border-y border-border bg-background-subtle/70 text-left">
            <th className="px-6 py-2.5 text-overline uppercase text-text-muted">BAND</th>
            <th className="px-3 py-2.5 text-overline uppercase text-text-muted">FROM</th>
            <th className="px-3 py-2.5 text-overline uppercase text-text-muted">TO</th>
            <th className="px-3 py-2.5 text-overline uppercase text-text-muted">FEE</th>
            <th className="px-6 py-2.5 text-overline uppercase text-text-muted">{showShare ? "SHARE OF TODAY’S DROPS" : ""}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {bands.map((band, idx) => {
            const isLast = idx === bands.length - 1;
            const bandFrom = froms[idx];
            const color = BAND_COLORS[idx % BAND_COLORS.length];
            const set = (patch: Partial<BandDraft>) => onChange(bands.map((b, i) => (i === idx ? { ...b, ...patch } : b)));
            return (
              <tr key={band.key}>
                <td className="px-6 py-3">
                  <div className="flex items-center gap-2">
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", color)} />
                    <input
                      value={band.name}
                      onChange={(e) => set({ name: e.target.value })}
                      aria-label={`Band ${idx + 1} name`}
                      className="h-9 w-32 rounded-[12px] border border-transparent bg-transparent px-2 text-label-semi text-text outline-none hover:border-border-input focus:border-primary"
                    />
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-dashed border-border-input bg-background-subtle px-3 text-caption text-text-muted tnum">
                    <Lock className="h-3 w-3" />
                    <span>{bandFrom} km</span>
                  </div>
                </td>
                <td className="px-3 py-3">
                  {isLast ? (
                    <div
                      className="inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-dashed border-border-input bg-background-subtle px-3 text-caption text-text-muted tnum"
                      title="The last band ends at the delivery radius"
                    >
                      <Lock className="h-3 w-3" />
                      <span>{radiusKm} km</span>
                    </div>
                  ) : (
                    <div className="relative inline-block">
                      <input
                        type="number"
                        min={0.5}
                        step={0.5}
                        value={band.toKm}
                        onChange={(e) => set({ toKm: Number(e.target.value) })}
                        aria-label={`${band.name} ends at km`}
                        className="h-9 w-24 rounded-[12px] border border-border-input bg-surface pr-8 pl-3 text-label-semi text-text outline-none focus:border-primary tnum"
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-caption text-text-muted">km</span>
                    </div>
                  )}
                </td>
                <td className="px-3 py-3">
                  <div className="relative inline-block">
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-caption text-text-muted">₹</span>
                    <input
                      inputMode="numeric"
                      value={band.fee}
                      onChange={(e) => set({ fee: e.target.value.replace(/[^\d]/g, "") })}
                      aria-label={`${band.name} fee`}
                      className="h-9 w-24 rounded-[12px] border border-border-input bg-surface pr-3 pl-7 text-label-semi text-text outline-none focus:border-primary tnum"
                    />
                  </div>
                </td>
                <td className="px-6 py-3">
                  <div className="flex items-center gap-3">
                    {showShare ? (
                      <>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-background-subtle">
                          <div className={cn("h-full rounded-full", color)} style={{ width: `${band.sharePct ?? 0}%` }} />
                        </div>
                        <span className="w-8 text-right text-caption text-text-secondary tnum">{band.sharePct ?? 0}%</span>
                      </>
                    ) : (
                      <span className="flex-1" />
                    )}
                    <button
                      type="button"
                      disabled={bands.length <= 1}
                      onClick={() => onChange(bands.filter((b) => b.key !== band.key))}
                      className="cursor-pointer text-text-muted hover:text-error disabled:cursor-not-allowed disabled:opacity-40"
                      title="Remove band"
                      aria-label={`Remove ${band.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Adds a band in front of the last one, splitting the remaining distance. */
export function addBand(bands: BandDraft[], radiusKm: number): BandDraft[] {
  const prevEnd = bands.length >= 2 ? bands[bands.length - 2].toKm : 0;
  const mid = round1(prevEnd + (radiusKm - prevEnd) / 2);
  const last = bands[bands.length - 1];
  const inserted: BandDraft = {
    key: `new-${Date.now()}`,
    name: `Zone ${String.fromCharCode(65 + bands.length)}`,
    toKm: mid,
    fee: last?.fee ?? "39",
  };
  if (!last) return [{ ...inserted, toKm: radiusKm }];
  return [...bands.slice(0, -1), inserted, { ...last, fee: String((Number(last.fee) || 0) + 10) }];
}

export function ZoneEditorView({ storeId }: { storeId: string }) {
  const valid = isUuid(storeId);
  const zone = useDeliveryZone(storeId, valid);
  const notFound = !valid || isNotFound(zone.error);
  const z = zone.data;

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      {notFound || !z ? (
        <>
          <DeliveryModuleHeader
            breadcrumb={[
              { label: "Delivery", href: "/delivery" },
              { label: "Zones", href: "/delivery/zones" },
              { label: notFound ? "Not found" : "…" },
            ]}
            title={notFound ? "Store not found" : "Zones"}
          />
          <DeliveryTabBar active="zones" />
          {notFound ? (
            <Card className="rounded-[16px]">
              <ModuleEmptyState
                icon="map"
                title="Store not found"
                description="This store doesn't exist or isn't one you manage."
                actionLabel="Back to zones"
                actionHref="/delivery/zones"
              />
            </Card>
          ) : (
            <ModuleQueryBody error={zone.error} retry={() => zone.refetch()} label="Loading zones…" />
          )}
        </>
      ) : (
        <ZoneEditorForm z={z} />
      )}
    </div>
  );
}

function ZoneEditorForm({ z }: { z: ZoneDetail }) {
  const router = useRouter();
  const save = useSaveZone(z.outletId);
  const [radiusKm, setRadiusKm] = React.useState(z.radiusKm ?? z.bands.at(-1)?.toKm ?? 4);
  const [bands, setBands] = React.useState<BandDraft[]>(() =>
    z.bands.map((b) => ({ key: b.id, name: b.name, toKm: b.toKm, fee: rupeeInput(b.feePaise), drops: b.drops, sharePct: b.sharePct })),
  );
  const [minOrder, setMinOrder] = React.useState(rupeeInput(z.minOrderPaise));
  const [freeAbove, setFreeAbove] = React.useState(rupeeInput(z.freeAbovePaise));
  const [submitted, setSubmitted] = React.useState(false);

  const err = bandError(bands, radiusKm);
  const first = bands[0];
  const live = z.status === "ACTIVE";

  const onRadius = (r: number) => {
    setRadiusKm(r);
    // Keep inner bands inside the new radius.
    setBands((prev) => prev.map((b, i) => (i < prev.length - 1 && b.toKm >= r ? { ...b, toKm: round1(Math.max(0.5, r - 0.5 * (prev.length - 1 - i))) } : b)));
  };

  const submit = () => {
    setSubmitted(true);
    if (err) return;
    save.mutate(
      {
        radiusKm,
        minOrderPaise: Math.round((Number(minOrder) || 0) * 100),
        freeAbovePaise: freeAbove.trim() ? Math.round(Number(freeAbove) * 100) : null,
        bands: bandsForSave(bands, radiusKm),
      },
      { onSuccess: () => router.push(`/delivery/zones?store=${z.outletId}`) },
    );
  };

  return (
    <>
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Zones", href: "/delivery/zones" },
          { label: shortStore(z.name) },
        ]}
        title={`${shortStore(z.name)} zones`}
        badge={
          <span
            className={cn(
              "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
              live ? "bg-success-surface text-success" : z.status === "PAUSED" ? "bg-error-surface text-error" : "bg-background-subtle text-text-secondary",
            )}
          >
            {live ? "Live" : z.status === "PAUSED" ? "Paused" : "Draft"}
          </span>
        }
        actions={
          <>
            <Button type="button" variant="workspace" size="compact" onClick={() => router.push("/delivery/zones")} className="px-4">
              Cancel
            </Button>
            <Button type="button" variant="default" size="compact" onClick={submit} disabled={save.isPending} className="px-4">
              {save.isPending ? "Saving…" : "Save zones"}
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="zones" />

      {(save.error || (submitted && err)) && (
        <div role="alert" className="rounded-[12px] border border-error/20 bg-error-surface px-4 py-2.5 text-caption text-error">
          {save.error ? errorMessage(save.error) : err}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-4">
          <Card className="overflow-hidden rounded-[16px]">
            <div className="flex items-start justify-between gap-3 px-6 py-4">
              <div>
                <h2 className="text-title text-text">Distance bands</h2>
                <p className="mt-0.5 text-caption text-text-secondary">Straight-line from the store · the app shows the fee before checkout</p>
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

            <BandsTable bands={bands} radiusKm={radiusKm} onChange={setBands} showShare />

            <div className="flex items-start gap-2.5 border-t border-border bg-background-subtle/50 px-6 py-3.5 text-caption text-text-secondary">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-muted" />
              <span>
                Each band starts where the last one ends, so “From” is set for you, and the last band ends at the {radiusKm} km radius.
              </span>
            </div>
          </Card>

          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Order rules</h2>
              <p className="mt-0.5 text-caption text-text-secondary">Applies to this store only · network defaults live in Delivery settings</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Minimum order" hint="Below this the app offers pickup instead">
                <FormInput
                  className="h-12 px-4 tnum"
                  prefix="₹"
                  inputMode="numeric"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value.replace(/[^\d]/g, ""))}
                />
              </FormField>
              <FormField label="Free delivery above" hint="Leave empty to always charge. The fee is waived, not refunded — BRUVI still pays the rider">
                <FormInput
                  className="h-12 px-4 tnum"
                  prefix="₹"
                  inputMode="numeric"
                  value={freeAbove}
                  onChange={(e) => setFreeAbove(e.target.value.replace(/[^\d]/g, ""))}
                />
              </FormField>
            </div>
          </Card>

          <Card className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Delivery hours</h2>
              <p className="mt-0.5 text-caption text-text-secondary">Read-only · set with the store’s channel hours</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-label-semi text-text tnum">{z.hours ?? "Not set"}</span>
              <Link href={`/stores/${z.outletId}`} className="text-label-semi text-primary hover:underline">
                Edit on Store hours →
              </Link>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Coverage</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                {[z.address, `${z.ridersCount} riders assigned`].filter(Boolean).join(" · ")}
              </p>
            </div>

            <BandRings bands={bandsForSave(bands, radiusKm)} radiusKm={radiusKm} store={{ id: z.outletId, name: z.name, lat: z.lat, lng: z.lng }} height={240} />

            <div>
              <div className="flex items-center justify-between">
                <span className="text-label-semi text-text">Delivery radius</span>
                <span className="text-heading-s text-text tnum">{radiusKm} km</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={radiusKm}
                onChange={(e) => onRadius(Number(e.target.value))}
                aria-label="Delivery radius"
                className="mt-2 w-full accent-primary"
              />
              <div className="mt-1 flex justify-between text-caption text-text-muted tnum">
                <span>1 km</span>
                <span>10 km</span>
              </div>
            </div>
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">What the customer sees</h2>
            {first ? (
              <div className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-brand p-3.5">
                <div>
                  <p className="text-label-semi text-text">Delivery · within {bandsForSave(bands, radiusKm)[0].toKm} km</p>
                  <p className="text-caption text-text-secondary tnum">
                    {first.name}
                    {freeAbove ? ` · free above ${rupees(Number(freeAbove) * 100)}` : ""}
                    {minOrder ? ` · min order ${rupees(Number(minOrder) * 100)}` : ""}
                  </p>
                </div>
                <span className="text-label-semi text-text tnum">{rupees((Number(first.fee) || 0) * 100)}</span>
              </div>
            ) : (
              <p className="text-caption text-text-muted">Add a band to preview the fee.</p>
            )}
            <p className="text-caption text-text-muted">
              Saving re-quotes open carts at the new fee. Orders already placed keep the fee they were charged.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
