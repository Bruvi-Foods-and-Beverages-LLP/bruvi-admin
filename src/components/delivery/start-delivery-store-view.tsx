"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormInput } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { DeliveryModuleHeader } from "@/components/delivery/delivery-header-and-tabs";
import { useDeliveryZonesVM } from "@/hooks/use-delivery-viewmodel";

export function StartDeliveryStoreView() {
  const router = useRouter();
  const { updateStore } = useDeliveryZonesVM();
  const [minOrder, setMinOrder] = React.useState("149");
  const [freeAbove, setFreeAbove] = React.useState("699");
  const [hours, setHours] = React.useState("8:00 am – 10:30 pm");
  const [keepPartnerOutside, setKeepPartnerOutside] = React.useState(true);

  const handleTurnOn = () => {
    updateStore("bandra", {
      status: "On",
      statusNote: "Newly launched",
      radiusKm: 4,
      zonesCount: 3,
      ridersCount: 5,
      minOrder: Number(minOrder) || 149,
      freeAbove: Number(freeAbove) || 699,
      hours,
    });
    router.push("/delivery/zones");
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Zones", href: "/delivery/zones" },
          { label: "New store" },
        ]}
        title="BRUVI Bandra"
        badge={
          <span className="text-body-s text-text-secondary">
            Partner delivery only today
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
              Save draft
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={handleTurnOn}
              className="px-4"
            >
              Turn on BRUVI delivery
            </Button>
          </>
        }
      />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Partner orders a day</p>
          <p className="mt-1.5 text-display-s text-text tnum">64</p>
          <p className="mt-1 text-caption text-text-muted">Swiggy + Zomato</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Partner commission</p>
          <p className="mt-1.5 text-display-s text-text tnum">₹11,800</p>
          <p className="mt-1 text-caption text-text-muted">a week</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Riders needed</p>
          <p className="mt-1.5 text-display-s text-text tnum">5</p>
          <p className="mt-1 text-caption text-text-muted tnum">
            for 6:30 am – 11 pm
          </p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Break-even</p>
          <p className="mt-1.5 text-display-s text-text tnum">38 drops</p>
          <p className="mt-1 text-caption text-text-muted tnum">
            a day at ₹49 average fee
          </p>
        </div>
      </div>

      {/* 2-Column Body */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-4">
          <Card className="overflow-hidden rounded-[16px]">
            <div className="flex items-start justify-between gap-3 px-6 py-4">
              <div>
                <h2 className="text-title text-text">Suggested zones</h2>
                <p className="mt-0.5 text-caption text-text-secondary">
                  From the last 60 days of partner orders · 4 km radius
                </p>
              </div>
              <Link
                href="/delivery/zones/bandra"
                className="inline-flex items-center gap-1.5 text-label-semi text-primary hover:underline"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Edit on map</span>
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse">
                <thead>
                  <tr className="border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 py-2.5 text-overline uppercase text-text-muted">
                      ZONE
                    </th>
                    <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                      DISTANCE
                    </th>
                    <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                      FEE
                    </th>
                    <th className="px-6 py-2.5 text-right text-overline uppercase text-text-muted">
                      ORDERS A DAY
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[
                    { zone: "Zone A · Bandra West", dist: "0 – 2 km", fee: "₹39", orders: 41 },
                    { zone: "Zone B · Khar, Santacruz", dist: "2 – 3.5 km", fee: "₹49", orders: 17 },
                    { zone: "Zone C · Juhu", dist: "3.5 – 4 km", fee: "₹59", orders: 6 },
                  ].map((row) => (
                    <tr key={row.zone}>
                      <td className="px-6 py-3.5 text-label-semi text-text">
                        {row.zone}
                      </td>
                      <td className="px-3 py-3.5 text-body-s text-text-secondary tnum">
                        {row.dist}
                      </td>
                      <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                        {row.fee}
                      </td>
                      <td className="px-6 py-3.5 text-right text-label-semi text-text tnum">
                        {row.orders}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <h2 className="text-title text-text">Rules</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Minimum order">
                <FormInput
                  className="h-12 px-4 tnum"
                  prefix="₹"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                />
              </FormField>
              <FormField label="Free above">
                <FormInput
                  className="h-12 px-4 tnum"
                  prefix="₹"
                  value={freeAbove}
                  onChange={(e) => setFreeAbove(e.target.value)}
                />
              </FormField>
              <FormField label="Hours">
                <FormInput
                  className="h-12 px-4 tnum"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                />
              </FormField>
            </div>

            <div className="flex items-start gap-3 pt-1">
              <Switch
                checked={keepPartnerOutside}
                onCheckedChange={setKeepPartnerOutside}
                aria-label="Keep partner delivery outside our zones"
              />
              <div>
                <p className="text-label-semi text-text">
                  Keep partner delivery outside our zones
                </p>
                <p className="text-caption text-text-secondary">
                  Partner orders beyond 4 km still come in
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <Card className="flex flex-col gap-3.5 rounded-[16px] p-5">
          <h2 className="text-title text-text">Before turning on</h2>
          <div className="space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <div>
                <p className="text-label-semi text-text">Hire 5 riders</p>
                <p className="text-caption text-text-secondary">
                  2 applied ·{" "}
                  <Link
                    href="/delivery/riders/new"
                    className="text-primary hover:underline"
                  >
                    Riders → Add rider
                  </Link>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
              <p className="text-label-semi text-text">
                Store has a pickup shelf
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
              <p className="text-label-semi text-text">
                Packaging for delivery in stock
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
