"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormInput } from "@/components/ui/form-field";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import { useDeliveryZonesVM } from "@/hooks/use-delivery-viewmodel";
import { cn } from "@/lib/utils/cn";

export function ZoneEditorView({ storeId }: { storeId: string }) {
  const router = useRouter();
  const { stores, updateStore } = useDeliveryZonesVM();
  const store =
    stores.find((s) => s.id === storeId) ?? stores[0];

  const [bands, setBands] = React.useState(store.bands);
  const [radiusKm, setRadiusKm] = React.useState(store.radiusKm ?? 5);
  const [minOrder, setMinOrder] = React.useState(String(store.minOrder));
  const [freeAbove, setFreeAbove] = React.useState(String(store.freeAbove));

  React.useEffect(() => {
    setBands(store.bands);
    setRadiusKm(store.radiusKm ?? 5);
    setMinOrder(String(store.minOrder));
    setFreeAbove(String(store.freeAbove));
  }, [store]);

  const handleSave = () => {
    updateStore(store.id, {
      bands,
      radiusKm,
      minOrder: Number(minOrder) || 149,
      freeAbove: Number(freeAbove) || 699,
    });
    router.push("/delivery/zones");
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Zones", href: "/delivery/zones" },
          { label: store.name.replace("BRUVI ", "") },
        ]}
        title={`${store.name.replace("BRUVI ", "")} zones`}
        badge={
          <span className="inline-flex items-center rounded-[12px] bg-success-surface px-2.5 py-0.5 text-caption-bold text-success">
            Live
          </span>
        }
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => router.push("/delivery/zones")}
              className="px-4"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={handleSave}
              className="px-4"
            >
              Save zones
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="zones" />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Left Column */}
        <div className="flex flex-col gap-4">
          <Card className="overflow-hidden rounded-[16px]">
            <div className="flex items-start justify-between gap-3 px-6 py-4">
              <div>
                <h2 className="text-title text-text">Distance bands</h2>
                <p className="mt-0.5 text-caption text-text-secondary">
                  Straight-line from the store · the app shows the fee before
                  checkout
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const last = bands[bands.length - 1];
                  const nextFrom = last ? last.toKm : 0;
                  setBands([
                    ...bands,
                    {
                      id: `z-${Date.now()}`,
                      name: `Zone ${String.fromCharCode(65 + bands.length)}`,
                      fromKm: nextFrom,
                      toKm: nextFrom + 1,
                      fee: (last?.fee ?? 39) + 10,
                      sharePct: 5,
                      colorClass: "bg-primary",
                    },
                  ]);
                }}
                className="cursor-pointer text-label-semi text-primary hover:underline"
              >
                + Add band
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse">
                <thead>
                  <tr className="border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 py-2.5 text-overline uppercase text-text-muted">
                      BAND
                    </th>
                    <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                      FROM
                    </th>
                    <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                      TO
                    </th>
                    <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                      FEE
                    </th>
                    <th className="px-6 py-2.5 text-overline uppercase text-text-muted">
                      SHARE OF TODAY’S DROPS
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {bands.map((band, idx) => (
                    <tr key={band.id}>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full",
                              band.colorClass,
                            )}
                          />
                          <span className="text-label-semi text-text">
                            {band.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-dashed border-border-input bg-background-subtle px-3 text-caption text-text-muted tnum">
                          <Lock className="h-3 w-3" />
                          <span>{band.fromKm} km</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <input
                          value={`${band.toKm} km`}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || band.toKm;
                            setBands((prev) =>
                              prev.map((b, i) =>
                                i === idx ? { ...b, toKm: val } : b,
                              ),
                            );
                          }}
                          className="h-9 w-20 rounded-[12px] border border-border-input bg-surface px-3 text-label-semi text-text outline-none focus:border-primary tnum"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          value={`₹${band.fee}`}
                          onChange={(e) => {
                            const val =
                              Number(e.target.value.replace(/[^\d]/g, "")) || 0;
                            setBands((prev) =>
                              prev.map((b, i) =>
                                i === idx ? { ...b, fee: val } : b,
                              ),
                            );
                          }}
                          className="h-9 w-20 rounded-[12px] border border-border-input bg-surface px-3 text-label-semi text-text outline-none focus:border-primary tnum"
                        />
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-background-subtle">
                            <div
                              className={cn("h-full rounded-full", band.colorClass)}
                              style={{ width: `${band.sharePct}%` }}
                            />
                          </div>
                          <span className="w-8 text-right text-caption text-text-secondary tnum">
                            {band.sharePct}%
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              bands.length > 1 &&
                              setBands(bands.filter((b) => b.id !== band.id))
                            }
                            className="cursor-pointer text-text-muted hover:text-error"
                            title="Remove band"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-start gap-2.5 border-t border-border bg-background-subtle/50 px-6 py-3.5 text-caption text-text-secondary">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-muted" />
              <span>
                Each band starts where the last one ends, so “From” is set for
                you. Zone A stays ₹{bands[0]?.fee ?? 39} — the customer app
                quotes ₹{bands[0]?.fee ?? 39} for a 1.2 km drop.
              </span>
            </div>
          </Card>

          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Order rules</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Applies to this store only · network defaults live in Delivery
                settings
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Minimum order"
                hint="Below this the app offers pickup instead"
              >
                <FormInput
                  className="h-12 px-4 tnum"
                  prefix="₹"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                />
              </FormField>
              <FormField
                label="Free delivery above"
                hint="The fee is waived, not refunded — BRUVI still pays the rider"
              >
                <FormInput
                  className="h-12 px-4 tnum"
                  prefix="₹"
                  value={freeAbove}
                  onChange={(e) => setFreeAbove(e.target.value)}
                />
              </FormField>
            </div>
          </Card>

          <Card className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Delivery hours</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Read-only · set with the store’s channel hours
              </p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-label-semi text-text tnum">
                {store.hours}
              </span>
              <Link
                href="/stores"
                className="text-label-semi text-primary hover:underline"
              >
                Edit on Store hours →
              </Link>
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Coverage</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                100 Feet Rd, HAL 2nd Stage · {store.ridersCount ?? 8} riders
                assigned
              </p>
            </div>

            <div className="relative flex h-[190px] w-full items-center justify-center overflow-hidden rounded-[12px] border border-border bg-surface-warm/60">
              <div className="flex h-[160px] w-[160px] items-center justify-center rounded-full border-2 border-category-coffee">
                <div className="flex h-[110px] w-[110px] items-center justify-center rounded-full border-2 border-category-matcha">
                  <div className="flex h-[58px] w-[58px] items-center justify-center rounded-full border-2 border-primary bg-surface-brand/40">
                    <span className="h-3 w-3 rounded-full bg-primary" />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="text-label-semi text-text">
                  Delivery radius
                </span>
                <span className="text-heading-s text-text tnum">
                  {radiusKm} km
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                step={0.5}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="mt-2 w-full accent-primary"
              />
              <div className="mt-1 flex justify-between text-caption text-text-muted tnum">
                <span>1 km</span>
                <span>6 km</span>
              </div>
            </div>
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">What the customer sees</h2>
            <div className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-brand p-3.5">
              <div>
                <p className="text-label-semi text-text">
                  Delivery · 1.2 km away
                </p>
                <p className="text-caption text-text-secondary tnum">
                  Zone A · arrives in about 24 min · free above ₹{freeAbove}
                </p>
              </div>
              <span className="text-label-semi text-text tnum">
                ₹{bands[0]?.fee ?? 39}
              </span>
            </div>
            <p className="text-caption text-text-muted">
              Saving re-quotes open carts at the new fee. Orders already placed
              keep the fee they were charged.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
