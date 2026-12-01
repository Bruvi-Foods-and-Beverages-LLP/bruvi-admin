"use client";

import * as React from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormInput } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import { useDeliverySettingsVM } from "@/hooks/use-delivery-viewmodel";

export function DeliverySettingsView() {
  const { settings, updateSettings, resetSettings } = useDeliverySettingsVM();
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="OPERATIONS · BRUVI DELIVERY"
        title="Delivery settings"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => {
                resetSettings();
                showToast("Discarded unsaved changes");
              }}
              className="px-4"
            >
              Discard
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => showToast("Delivery settings saved")}
              className="px-4"
            >
              Save changes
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

      {/* Info Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-info/20 bg-info-surface px-5 py-3.5">
        <div className="flex items-center gap-3">
          <Info className="h-4 w-4 shrink-0 text-info" />
          <p className="text-body-s text-text">
            Everything on this page is BRUVI delivery — our own riders, ordered
            in the BRUVI app. Swiggy and Zomato set their own radius, fees and
            rider rules.
          </p>
        </div>
        <Link
          href="/settings/integrations"
          className="shrink-0 text-label-semi text-primary hover:underline"
        >
          Partner delivery → Settings · Integrations
        </Link>
      </div>

      {/* 2-Column Body */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Left Column */}
        <div className="flex flex-col gap-4">
          {/* BRUVI delivery by store */}
          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">BRUVI delivery by store</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Turning a store off stops new delivery orders · drops already out
                still finish
              </p>
            </div>

            <div className="divide-y divide-border">
              {settings.storeToggles.map((st) => (
                <div
                  key={st.code}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <span className="text-label-semi text-text">{st.name}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-caption text-text-secondary tnum">
                      {st.meta}
                    </span>
                    <Switch
                      checked={st.enabled}
                      onCheckedChange={(checked) => {
                        updateSettings({
                          storeToggles: settings.storeToggles.map((row) =>
                            row.code === st.code
                              ? { ...row, enabled: checked }
                              : row,
                          ),
                        });
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-caption text-text-secondary">
              <span>
                The six Mumbai and Delhi NCR stores have no BRUVI fleet yet —
                they take partner delivery only.
              </span>
              <Link
                href="/delivery/zones"
                className="shrink-0 text-label-semi text-primary hover:underline"
              >
                Open Delivery zones →
              </Link>
            </div>
          </Card>

          {/* Fees and thresholds */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-title text-text">Fees and thresholds</h2>
                <p className="mt-0.5 text-caption text-text-secondary">
                  Network default · a store can narrow the radius but not change
                  a fee
                </p>
              </div>
              <Link
                href="/delivery/zones/indiranagar"
                className="text-label-semi text-primary hover:underline"
              >
                Edit bands
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: "Zone A · 0 – 2 km", value: "₹39" },
                { label: "Zone B · 2 – 3.5 km", value: "₹49" },
                { label: "Zone C · 3.5 – 5 km", value: "₹59" },
              ].map((band) => (
                <div
                  key={band.label}
                  className="rounded-[12px] border border-border-input p-3.5"
                >
                  <p className="text-caption text-text-secondary">
                    {band.label}
                  </p>
                  <p className="mt-1 text-heading-s text-text tnum">
                    {band.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Free delivery above">
                <FormInput
                  className="h-11 px-3.5 tnum"
                  prefix="₹"
                  value={String(settings.freeAbove)}
                  onChange={(e) =>
                    updateSettings({
                      freeAbove:
                        Number(e.target.value.replace(/[^\d]/g, "")) || 0,
                    })
                  }
                />
              </FormField>
              <FormField label="Minimum order">
                <FormInput
                  className="h-11 px-3.5 tnum"
                  prefix="₹"
                  value={String(settings.minOrder)}
                  onChange={(e) =>
                    updateSettings({
                      minOrder:
                        Number(e.target.value.replace(/[^\d]/g, "")) || 0,
                    })
                  }
                />
              </FormField>
              <div>
                <p className="mb-1.5 text-label text-text">
                  Average fee collected
                </p>
                <div className="flex h-11 items-center gap-2 text-body-s tnum">
                  <span className="text-label-semi text-text">₹28</span>
                  <span className="text-caption text-error">
                    vs ₹41 cost · –₹13 a drop
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Auto-assign */}
          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Auto-assign</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                What happens between “order accepted” and “rider on the way”
              </p>
            </div>

            <div className="divide-y divide-border">
              {[
                {
                  num: 1,
                  title: "Offer to the nearest idle rider",
                  sub: "Measured from the rider to the store",
                  pill: `Within ${settings.nearestRadiusKm} km`,
                },
                {
                  num: 2,
                  title: "Otherwise broadcast to the store’s pool",
                  sub: "Every idle rider assigned to that store, first to accept",
                  pill: settings.broadcastTarget,
                },
                {
                  num: 3,
                  title: "Escalate to ops if still unassigned",
                  sub: "The order turns at-risk on Live dispatch and the duty manager is paged",
                  pill: `After ${settings.escalateAfterMin} min`,
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-caption-bold text-text-secondary tnum">
                      {step.num}
                    </span>
                    <div>
                      <p className="text-label-semi text-text">{step.title}</p>
                      <p className="text-caption text-text-secondary">
                        {step.sub}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex h-10 shrink-0 items-center rounded-[12px] border border-border-input px-3.5 text-label-semi text-text tnum">
                    {step.pill}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <p className="text-label-semi text-text">Delivery hours</p>
            <p className="text-heading-s text-text tnum">8:00 am – 10:00 pm</p>
            <p className="text-caption text-text-secondary">
              Same in every delivering store. They sit with the store’s other
              channel hours, so a holiday change covers delivery too.
            </p>
            <Link
              href="/stores"
              className="text-label-semi text-primary hover:underline"
            >
              Open Store hours →
            </Link>
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Tips</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Shown in the app after the drop is confirmed
              </p>
            </div>
            <div className="divide-y divide-border rounded-[12px] bg-surface-warm px-3.5">
              <div className="flex items-center justify-between py-2.5 text-body-s">
                <span className="text-text">Rider keeps</span>
                <span className="text-label-semi text-category-coffee tnum">
                  100%
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-body-s">
                <span className="text-text">BRUVI commission</span>
                <span className="text-label-semi text-category-coffee tnum">
                  ₹0
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-body-s">
                <span className="text-text">Charged</span>
                <span className="text-label-semi text-text">
                  After delivery
                </span>
              </div>
            </div>
            <p className="text-caption text-text-muted">
              Tips ride through to the weekly payout untouched and show as their
              own column there.
            </p>
          </Card>

          <div className="rounded-[16px] border border-warning/30 bg-warning-surface p-4">
            <p className="text-overline uppercase text-warning">
              THE RULE RIGHT NOW
            </p>
            <p className="mt-1 text-label-semi text-text">
              A-029 at MG Road still has no rider — finding one for 3 min. It
              escalates to ops at 4 min.
            </p>
            <Link
              href="/delivery/live"
              className="mt-2 inline-block text-label-semi text-primary hover:underline"
            >
              Open Live dispatch →
            </Link>
          </div>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">Who can change this</h2>
            <p className="text-body-s text-text-secondary">
              Ops Director and above. Store managers can pause their own store
              from Store detail, nothing else.
            </p>
            <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-caption text-text-muted">
              <span>
                Last change 11 Sep · fee bands raised by ₹10 · Kavya R.
              </span>
              <Link
                href="/settings/audit-logs"
                className="shrink-0 text-label-semi text-primary hover:underline"
              >
                Audit logs →
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
