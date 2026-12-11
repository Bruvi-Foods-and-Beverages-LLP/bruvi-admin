"use client";

import * as React from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormInput } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { DeliveryModuleHeader, DeliveryTabBar } from "@/components/delivery/delivery-header-and-tabs";
import { rupeeInput } from "@/components/delivery/zone-editor-view";
import { cn } from "@/lib/utils/cn";
import {
  dateIst,
  errorMessage,
  rupees,
  shortStore,
  useDeliverySettings,
  useSaveDeliverySettings,
  useToggleStoreDelivery,
  type DeliverySettingsData,
  type SettingsUpdate,
} from "@/lib/delivery/fleet-api";

const BROADCAST_LABEL: Record<DeliverySettingsData["settings"]["broadcastTarget"], string> = {
  STORE_POOL: "Store pool",
  CITY_POOL: "City pool",
  PARTNER: "Partner rider",
};

interface Draft {
  freeAbove: string;
  minOrder: string;
  nearestRadiusKm: number;
  broadcastTarget: DeliverySettingsData["settings"]["broadcastTarget"];
  escalateAfterMin: number;
  promiseMinutes: number;
  onTimeTargetPct: number;
}

function toDraft(s: DeliverySettingsData["settings"]): Draft {
  return {
    freeAbove: rupeeInput(s.defaultFreeAbovePaise),
    minOrder: rupeeInput(s.defaultMinOrderPaise),
    nearestRadiusKm: s.nearestRadiusKm,
    broadcastTarget: s.broadcastTarget,
    escalateAfterMin: s.escalateAfterMin,
    promiseMinutes: s.promiseMinutes,
    onTimeTargetPct: s.onTimeTargetPct,
  };
}

function diff(d: Draft, s: DeliverySettingsData["settings"]): SettingsUpdate {
  const out: SettingsUpdate = {};
  const free = d.freeAbove.trim() ? Math.round(Number(d.freeAbove) * 100) : null;
  const min = Math.round((Number(d.minOrder) || 0) * 100);
  if (free !== s.defaultFreeAbovePaise) out.defaultFreeAbovePaise = free;
  if (min !== s.defaultMinOrderPaise) out.defaultMinOrderPaise = min;
  if (d.nearestRadiusKm !== s.nearestRadiusKm) out.nearestRadiusKm = d.nearestRadiusKm;
  if (d.broadcastTarget !== s.broadcastTarget) out.broadcastTarget = d.broadcastTarget;
  if (d.escalateAfterMin !== s.escalateAfterMin) out.escalateAfterMin = d.escalateAfterMin;
  if (d.promiseMinutes !== s.promiseMinutes) out.promiseMinutes = d.promiseMinutes;
  if (d.onTimeTargetPct !== s.onTimeTargetPct) out.onTimeTargetPct = d.onTimeTargetPct;
  return out;
}

const selectClass =
  "h-10 shrink-0 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-label-semi text-text outline-none focus:border-primary tnum";

export function DeliverySettingsView() {
  const query = useDeliverySettings();
  const save = useSaveDeliverySettings();
  const toggle = useToggleStoreDelivery();
  const data = query.data;
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (data && !draft) setDraft(toDraft(data.settings));
  }, [data, draft]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const changes = data && draft ? diff(draft, data.settings) : {};
  const dirty = Object.keys(changes).length > 0;
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  const onSave = () =>
    save.mutate(changes, {
      onSuccess: (next) => {
        setDraft(toDraft(next.settings));
        showToast("Delivery settings saved");
      },
      onError: (e) => showToast(errorMessage(e)),
    });

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="OPERATIONS · BRUVI DELIVERY"
        title="Delivery settings"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              disabled={!dirty || save.isPending}
              onClick={() => {
                if (data) setDraft(toDraft(data.settings));
                showToast("Discarded unsaved changes");
              }}
              className="px-4"
            >
              Discard
            </Button>
            <Button type="button" variant="default" size="compact" disabled={!dirty || save.isPending} onClick={onSave} className="px-4">
              {save.isPending ? "Saving…" : "Save changes"}
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="zones" />

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer text-text-inverse-muted hover:text-text-inverse">
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-info/20 bg-info-surface px-5 py-3.5">
        <div className="flex items-center gap-3">
          <Info className="h-4 w-4 shrink-0 text-info" />
          <p className="text-body-s text-text">
            Everything on this page is BRUVI delivery — our own riders, ordered in the BRUVI app. Swiggy and Zomato set their own
            radius, fees and rider rules.
          </p>
        </div>
        <Link href="/settings/integrations" className="shrink-0 text-label-semi text-primary hover:underline">
          Partner delivery → Settings · Integrations
        </Link>
      </div>

      {!data || !draft ? (
        <ModuleQueryBody error={query.error} retry={() => query.refetch()} label="Loading delivery settings…" />
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-3 rounded-[16px] p-5">
              <div>
                <h2 className="text-title text-text">BRUVI delivery by store</h2>
                <p className="mt-0.5 text-caption text-text-secondary">
                  Turning a store off stops new delivery orders · drops already out still finish
                </p>
              </div>

              {data.stores.length === 0 ? (
                <ModuleEmptyState compact icon="store" title="No stores yet" description="Stores appear here once they're added under Stores." />
              ) : (
                <div className="divide-y divide-border">
                  {data.stores.map((st) => (
                    <div key={st.outletId} className="flex items-center justify-between gap-4 py-3">
                      <span className="text-label-semi text-text">{shortStore(st.name)}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-right text-caption text-text-secondary tnum">{st.meta}</span>
                        <Switch
                          checked={st.enabled}
                          disabled={toggle.isPending || (!st.enabled && !st.canEnable)}
                          aria-label={`BRUVI delivery at ${st.name}`}
                          onCheckedChange={(enabled) =>
                            toggle.mutate(
                              { outletId: st.outletId, enabled, reason: enabled ? undefined : "Paused from Delivery settings" },
                              {
                                onSuccess: () => showToast(`${shortStore(st.name)} delivery ${enabled ? "on" : "off"}`),
                                onError: (e) => showToast(errorMessage(e)),
                              },
                            )
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-caption text-text-secondary">
                <span className="tnum">
                  {data.partnerOnlyStores > 0
                    ? `${data.partnerOnlyStores} ${data.partnerOnlyStores === 1 ? "store has" : "stores have"} no BRUVI fleet yet — partner delivery only. Map their zones before switching them on.`
                    : "Every store has BRUVI delivery zones mapped."}
                </span>
                <Link href="/delivery/zones" className="shrink-0 text-label-semi text-primary hover:underline">
                  Open Delivery zones →
                </Link>
              </div>
            </Card>

            <Card className="flex flex-col gap-4 rounded-[16px] p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-title text-text">Fees and thresholds</h2>
                  <p className="mt-0.5 text-caption text-text-secondary">
                    Network default for new stores · each store’s bands are edited on its zones
                  </p>
                </div>
                {data.networkBandsOutletId && (
                  <Link href={`/delivery/zones/${data.networkBandsOutletId}`} className="text-label-semi text-primary hover:underline">
                    Edit bands
                  </Link>
                )}
              </div>

              {data.networkBands.length === 0 ? (
                <p className="text-caption text-text-muted">No fee bands yet. Start delivery at a store to set them.</p>
              ) : (
                <div className={cn("grid grid-cols-1 gap-3", data.networkBands.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
                  {data.networkBands.map((band) => (
                    <div key={band.name} className="rounded-[12px] border border-border-input p-3.5">
                      <p className="text-caption text-text-secondary tnum">
                        {band.name} · {band.fromKm} – {band.toKm} km
                      </p>
                      <p className="mt-1 text-heading-s text-text tnum">{rupees(band.feePaise)}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormField label="Free delivery above">
                  <FormInput
                    className="h-11 px-3.5 tnum"
                    prefix="₹"
                    inputMode="numeric"
                    value={draft.freeAbove}
                    onChange={(e) => set({ freeAbove: e.target.value.replace(/[^\d]/g, "") })}
                  />
                </FormField>
                <FormField label="Minimum order">
                  <FormInput
                    className="h-11 px-3.5 tnum"
                    prefix="₹"
                    inputMode="numeric"
                    value={draft.minOrder}
                    onChange={(e) => set({ minOrder: e.target.value.replace(/[^\d]/g, "") })}
                  />
                </FormField>
                <div>
                  <p className="mb-1.5 text-label text-text">Average fee collected</p>
                  {data.economics.drops === 0 ? (
                    <div className="flex h-11 items-center text-caption text-text-muted">No own-fleet drops yet</div>
                  ) : (
                    <div className="flex h-11 items-center gap-2 text-body-s tnum">
                      <span className="text-label-semi text-text">{rupees(data.economics.feeAvgPaise)}</span>
                      <span className={cn("text-caption", (data.economics.marginPaise ?? 0) < 0 ? "text-error" : "text-success")}>
                        vs {rupees(data.economics.costAvgPaise)} cost · {(data.economics.marginPaise ?? 0) < 0 ? "" : "+"}
                        {rupees(data.economics.marginPaise)} a drop
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </Card>

            <Card className="flex flex-col gap-3 rounded-[16px] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-title text-text">Auto-assign</h2>
                  <p className="mt-0.5 text-caption text-text-secondary">What happens between “order accepted” and “rider on the way”</p>
                </div>
                {data.settings.autoAssignPaused && (
                  <span className="inline-flex shrink-0 items-center rounded-[12px] bg-warning-surface px-2.5 py-0.5 text-caption-bold text-warning">
                    Paused on Live dispatch
                  </span>
                )}
              </div>

              <div className="divide-y divide-border">
                <div className="flex items-center justify-between gap-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-caption-bold text-text-secondary tnum">
                      1
                    </span>
                    <div>
                      <p className="text-label-semi text-text">Offer to the nearest idle rider</p>
                      <p className="text-caption text-text-secondary">Measured from the rider to the store</p>
                    </div>
                  </div>
                  <select
                    value={draft.nearestRadiusKm}
                    onChange={(e) => set({ nearestRadiusKm: Number(e.target.value) })}
                    aria-label="Nearest rider radius"
                    className={selectClass}
                  >
                    {[0.5, 1, 1.5, 2, 2.5, 3, 4, 5].map((v) => (
                      <option key={v} value={v}>
                        Within {v} km
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-caption-bold text-text-secondary tnum">
                      2
                    </span>
                    <div>
                      <p className="text-label-semi text-text">Otherwise broadcast to a wider pool</p>
                      <p className="text-caption text-text-secondary">Every idle rider in the pool, first to accept</p>
                    </div>
                  </div>
                  <select
                    value={draft.broadcastTarget}
                    onChange={(e) => set({ broadcastTarget: e.target.value as Draft["broadcastTarget"] })}
                    aria-label="Broadcast target"
                    className={selectClass}
                  >
                    {Object.entries(BROADCAST_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-caption-bold text-text-secondary tnum">
                      3
                    </span>
                    <div>
                      <p className="text-label-semi text-text">Escalate to ops if still unassigned</p>
                      <p className="text-caption text-text-secondary">The order turns at-risk on Live dispatch</p>
                    </div>
                  </div>
                  <select
                    value={draft.escalateAfterMin}
                    onChange={(e) => set({ escalateAfterMin: Number(e.target.value) })}
                    aria-label="Escalate after minutes"
                    className={selectClass}
                  >
                    {[2, 3, 4, 5, 6, 8, 10, 15].map((v) => (
                      <option key={v} value={v}>
                        After {v} min
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-caption-bold text-text-secondary tnum">
                      4
                    </span>
                    <div>
                      <p className="text-label-semi text-text">Promise and on-time target</p>
                      <p className="text-caption text-text-secondary">Used when the order has no promised time of its own</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={draft.promiseMinutes}
                      onChange={(e) => set({ promiseMinutes: Number(e.target.value) })}
                      aria-label="Promise minutes"
                      className={selectClass}
                    >
                      {[20, 25, 30, 35, 40, 45, 60].map((v) => (
                        <option key={v} value={v}>
                          {v} min
                        </option>
                      ))}
                    </select>
                    <select
                      value={draft.onTimeTargetPct}
                      onChange={(e) => set({ onTimeTargetPct: Number(e.target.value) })}
                      aria-label="On-time target"
                      className={selectClass}
                    >
                      {[85, 88, 90, 92, 95, 97].map((v) => (
                        <option key={v} value={v}>
                          {v}% target
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-3 rounded-[16px] p-5">
              <p className="text-label-semi text-text">Delivery hours</p>
              {data.hours.length === 0 ? (
                <p className="text-body-s text-text-muted">Not set on any delivering store</p>
              ) : (
                <p className="text-heading-s text-text tnum">{data.hours.join(" · ")}</p>
              )}
              <p className="text-caption text-text-secondary">
                {data.hours.length > 1 ? "Differs by store. " : ""}They sit with the store’s other channel hours, so a holiday change
                covers delivery too.
              </p>
              <Link href="/stores" className="text-label-semi text-primary hover:underline">
                Open Store hours →
              </Link>
            </Card>

            <Card className="flex flex-col gap-3 rounded-[16px] p-5">
              <div>
                <h2 className="text-title text-text">Tips</h2>
                <p className="mt-0.5 text-caption text-text-secondary">Shown in the app after the drop is confirmed</p>
              </div>
              <div className="divide-y divide-border rounded-[12px] bg-surface-warm px-3.5">
                <div className="flex items-center justify-between py-2.5 text-body-s">
                  <span className="text-text">Rider keeps</span>
                  <span className="text-label-semi text-category-coffee tnum">100%</span>
                </div>
                <div className="flex items-center justify-between py-2.5 text-body-s">
                  <span className="text-text">BRUVI commission</span>
                  <span className="text-label-semi text-category-coffee tnum">₹0</span>
                </div>
                <div className="flex items-center justify-between py-2.5 text-body-s">
                  <span className="text-text">Charged</span>
                  <span className="text-label-semi text-text">After delivery</span>
                </div>
              </div>
              <p className="text-caption text-text-muted">Tips ride through to the weekly payout untouched and show as their own column there.</p>
            </Card>

            {data.currentRule ? (
              <div className="rounded-[16px] border border-warning/30 bg-warning-surface p-4">
                <p className="text-overline uppercase text-warning">THE RULE RIGHT NOW</p>
                <p className="mt-1 text-label-semi text-text">
                  {data.currentRule.ref} at {shortStore(data.currentRule.store)} still has no rider — finding one for{" "}
                  {data.currentRule.searchingMinutes ?? 0} min. It escalates to ops at {data.currentRule.escalateAfterMin} min.
                </p>
                <Link href={`/delivery/orders/${data.currentRule.deliveryId}`} className="mt-2 inline-block text-label-semi text-primary hover:underline">
                  Open the delivery →
                </Link>
              </div>
            ) : (
              <div className="rounded-[16px] border border-border bg-surface p-4">
                <p className="text-overline uppercase text-text-muted">THE RULE RIGHT NOW</p>
                <p className="mt-1 text-label-semi text-text">Every live delivery has a rider. Nothing is waiting on auto-assign.</p>
              </div>
            )}

            <Card className="flex flex-col gap-3 rounded-[16px] p-5">
              <h2 className="text-title text-text">Who can change this</h2>
              <p className="text-body-s text-text-secondary">
                Ops and admins. Store managers can switch their own store’s delivery on or off, nothing else.
              </p>
              <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-caption text-text-muted">
                <span>
                  {data.lastChange
                    ? `Last change ${dateIst(data.lastChange.at)} · ${data.lastChange.action}${data.lastChange.by ? ` · ${data.lastChange.by}` : ""}`
                    : "No changes recorded yet"}
                </span>
                <Link href="/settings/audit-logs" className="shrink-0 text-label-semi text-primary hover:underline">
                  Audit logs →
                </Link>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
