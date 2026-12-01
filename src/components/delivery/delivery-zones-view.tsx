"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import { useDeliveryZonesVM } from "@/hooks/use-delivery-viewmodel";
import { cn } from "@/lib/utils/cn";

export function DeliveryZonesView() {
  const router = useRouter();
  const { stores } = useDeliveryZonesVM();
  const [selectedId, setSelectedId] = React.useState("indiranagar");
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const selectedStore =
    stores.find((s) => s.id === selectedId) ?? stores[0];

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="OPERATIONS · BRUVI DELIVERY"
        title="Delivery zones"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => router.push("/delivery/settings")}
              className="px-4"
            >
              Delivery settings
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() =>
                router.push(
                  selectedStore.status === "Not launched"
                    ? "/delivery/zones/new"
                    : `/delivery/zones/${selectedStore.id}`,
                )
              }
              className="px-4"
            >
              Edit {selectedStore.name.replace("BRUVI ", "")} zones
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="zones" />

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
          <p className="text-caption text-text-secondary">Stores delivering</p>
          <p className="mt-1.5 text-display-s text-text tnum">5 of 12</p>
          <p className="mt-1 text-caption text-text-muted">
            Bengaluru only · 6 stores enrolled
          </p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Zones mapped</p>
          <p className="mt-1.5 text-display-s text-text tnum">14</p>
          <p className="mt-1 text-caption text-text-muted">
            Three distance bands per 5 km store
          </p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Riders in zones</p>
          <p className="mt-1.5 text-display-s text-text tnum">30</p>
          <p className="mt-1 text-caption text-text-muted">
            Of 34 on roster · 4 on standby pool
          </p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Free above</p>
          <p className="mt-1.5 text-display-s text-text tnum">₹699</p>
          <p className="mt-1 text-caption text-text-muted tnum">
            Fees ₹39 · ₹49 · ₹59 by distance
          </p>
        </div>
      </div>

      {/* 2-Column Body (720px + 16px + 400px) */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Left: Zones by store */}
        <Card className="overflow-hidden rounded-[16px]">
          <div className="flex items-start justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="text-title text-text">Zones by store</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                BRUVI own fleet · partner delivery is set up on Settings →
                Integrations
              </p>
            </div>
            <button
              type="button"
              onClick={() => showToast("Exported zones CSV")}
              className="shrink-0 cursor-pointer text-label-semi text-primary hover:underline"
            >
              Export CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse">
              <thead>
                <tr className="border-y border-border bg-background-subtle/70 text-left">
                  <th className="px-5 py-2.5 text-overline uppercase text-text-muted">
                    STORE
                  </th>
                  <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                    RADIUS
                  </th>
                  <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                    ZONES
                  </th>
                  <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                    RIDERS
                  </th>
                  <th className="px-5 py-2.5 text-overline uppercase text-text-muted">
                    BRUVI DELIVERY
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stores.map((store) => {
                  const isSelected = store.id === selectedStore.id;
                  return (
                    <tr
                      key={store.id}
                      onClick={() => setSelectedId(store.id)}
                      className={cn(
                        "cursor-pointer transition-colors",
                        isSelected
                          ? "border-l-[3px] border-l-primary bg-surface-brand/70"
                          : "hover:bg-background-subtle/50",
                      )}
                    >
                      <td className="px-5 py-3">
                        <p className="text-label-semi text-text">{store.name}</p>
                        <p className="text-caption text-text-muted">
                          {store.code} · {store.city} · {store.manager}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right text-body-s text-text tnum">
                        {store.radiusKm ? `${store.radiusKm} km` : "–"}
                      </td>
                      <td className="px-3 py-3 text-right text-body-s text-text tnum">
                        {store.zonesCount ?? "–"}
                      </td>
                      <td className="px-3 py-3 text-right text-body-s text-text tnum">
                        {store.ridersCount ?? "–"}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                                store.status === "On" &&
                                  "bg-success-surface text-success",
                                store.status === "Off" &&
                                  "bg-error-surface text-error",
                                store.status === "Not launched" &&
                                  "bg-background-subtle text-text-secondary",
                              )}
                            >
                              {store.status}
                            </span>
                            <span className="text-caption text-text-secondary">
                              {store.statusNote}
                            </span>
                          </div>
                          <ChevronRight className="h-4 w-4 text-text-muted" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Right Column (400px) */}
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">
                {selectedStore.name.replace("BRUVI ", "")} bands
              </h2>
              <p className="mt-0.5 text-caption text-text-secondary tnum">
                {selectedStore.radiusKm ?? 4} km radius measured from the store
              </p>
            </div>

            {/* Concentric Rings Map */}
            <div className="relative flex h-[190px] w-full items-center justify-center overflow-hidden rounded-[12px] border border-border bg-surface-warm/60">
              <div className="flex h-[160px] w-[160px] items-center justify-center rounded-full border-2 border-category-coffee">
                <div className="flex h-[110px] w-[110px] items-center justify-center rounded-full border-2 border-category-matcha">
                  <div className="flex h-[58px] w-[58px] items-center justify-center rounded-full border-2 border-primary bg-surface-brand/40">
                    <span className="h-3 w-3 rounded-full bg-primary" />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-body-s">
              {(selectedStore.bands.length > 0
                ? selectedStore.bands
                : [
                    { id: "za", name: "Zone A", fromKm: 0, toKm: 2, fee: 39, sharePct: 64, colorClass: "bg-primary" },
                    { id: "zb", name: "Zone B", fromKm: 2, toKm: 3.5, fee: 49, sharePct: 26, colorClass: "bg-category-matcha" },
                    { id: "zc", name: "Zone C", fromKm: 3.5, toKm: 5, fee: 59, sharePct: 10, colorClass: "bg-category-coffee" },
                  ]
              ).map((band) => (
                <div
                  key={band.id}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn("h-2 w-2 rounded-full", band.colorClass)}
                    />
                    <span className="text-label-semi text-text">
                      {band.name}
                    </span>
                    <span className="text-caption text-text-muted tnum">
                      {band.fromKm} – {band.toKm} km
                    </span>
                  </div>
                  <span className="text-label-semi text-text tnum">
                    ₹{band.fee}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3 text-caption">
              <span className="text-text-secondary tnum">
                Free above ₹{selectedStore.freeAbove} · min order ₹
                {selectedStore.minOrder} · {selectedStore.hours}
              </span>
              <Link
                href={
                  selectedStore.status === "Not launched"
                    ? "/delivery/zones/new"
                    : `/delivery/zones/${selectedStore.id}`
                }
                className="shrink-0 text-label-semi text-primary hover:underline"
              >
                {selectedStore.status === "Not launched"
                  ? "Start delivery →"
                  : "Edit zones →"}
              </Link>
            </div>
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">Partner delivery</h2>
            <p className="text-body-s text-text-secondary">
              Swiggy and Zomato run their own riders and their own radius.
              Zones here do not apply to them.
            </p>
            <div className="flex items-center justify-between text-label-semi text-text tnum">
              <span>Swiggy · 11 stores</span>
              <span>Zomato · 11 stores</span>
            </div>
            <Link
              href="/settings/integrations"
              className="text-label-semi text-primary hover:underline"
            >
              Open Settings → Integrations →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
