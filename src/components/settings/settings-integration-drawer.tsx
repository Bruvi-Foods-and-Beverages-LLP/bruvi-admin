"use client";

import * as React from "react";
import { CircleCheck } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { apiClient, ApiClientError } from "@/lib/api/client";
import type {
  IntegrationOverview,
  PartnerDeliveryConfig,
  PartnerIntegration,
  SlackConfig,
} from "@/lib/settings/integrations";
import { cn } from "@/lib/utils/cn";

const DELIVERY_PARTNERS = new Set(["swiggy", "zomato"]);

const inlineSelect =
  "h-7 rounded-[8px] border border-border-input bg-surface px-1.5 text-label text-text tnum cursor-pointer disabled:cursor-default";

function ToggleRow({
  title,
  caption,
  checked,
  disabled,
  onChange,
}: {
  title: React.ReactNode;
  caption: React.ReactNode;
  checked: boolean;
  disabled: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={typeof title === "string" ? title : undefined} />
      <div className="flex min-w-0 flex-col">
        <span className="text-label text-text">{title}</span>
        <span className="text-caption text-text-muted">{caption}</span>
      </div>
    </div>
  );
}

function StatusChip({ label }: { label: string }) {
  return (
    <span className="inline-flex rounded-full border border-border bg-background-subtle px-2 py-0.5 text-caption-bold text-text-muted">
      {label}
    </span>
  );
}

/**
 * A155.1 Settings — Integrations · Configure drawer (Figma node 829:316226)
 */
export function IntegrationDrawer({
  partner,
  stores,
  queryKey,
  onClose,
}: {
  partner: PartnerIntegration;
  stores: IntegrationOverview["stores"];
  queryKey: readonly unknown[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [config, setConfig] = React.useState<Record<string, unknown>>(partner.config);
  const [error, setError] = React.useState<string | null>(null);
  const dirty = JSON.stringify(config) !== JSON.stringify(partner.config);
  const connected = partner.status !== "N/A";

  const save = useMutation({
    mutationFn: () =>
      apiClient.patch<PartnerIntegration>(`/admin/settings/integrations/${partner.key}`, {
        revision: partner.revision,
        config,
      }),
    onError(err) {
      setError(err.message);
      if (err instanceof ApiClientError && err.statusCode === 409) {
        void queryClient.invalidateQueries({ queryKey, exact: true });
      }
    },
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: ["workspace-settings"] });
      onClose();
    },
  });
  const busy = save.isPending;

  const delivery = DELIVERY_PARTNERS.has(partner.key) ? (config as unknown as PartnerDeliveryConfig) : null;
  const slack = partner.key === "slack" ? (config as unknown as SlackConfig) : null;
  const setDelivery = (patch: Partial<PartnerDeliveryConfig>) => {
    setError(null);
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const subtitle = `${partner.category} · ${
    connected && partner.connected_at
      ? `connected since ${new Date(partner.connected_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`
      : "not connected"
  }`;

  return (
    <SlideOverDrawer
      open
      onClose={onClose}
      title={partner.name}
      subtitle={subtitle}
      widthClassName="max-w-[480px]"
      footer={
        <div className="grid w-full grid-cols-2 gap-3">
          <Button
            type="button"
            variant="workspace"
            disabled
            title={connected ? undefined : `${partner.name} isn't connected, so there's nothing to disconnect`}
          >
            Disconnect
          </Button>
          <Button
            type="button"
            variant="default"
            disabled={!dirty || busy}
            onClick={() => save.mutate()}
          >
            <CircleCheck className="h-4 w-4" />
            {busy ? "Saving…" : "Save"}
          </Button>
        </div>
      }
    >
      {!connected && (
        <p className="rounded-[12px] border border-border bg-background-subtle px-3.5 py-2.5 text-caption text-text-secondary">
          <span className="font-bold text-text">N/A</span> · {partner.name} isn&apos;t connected to this workspace. Settings you
          save here are kept and apply once it is.
        </p>
      )}

      {delivery && (
        <>
          <div className="overflow-hidden rounded-[12px] border border-border">
            <table className="w-full border-collapse">
              <thead>
                <tr className="h-9 bg-background-subtle text-left">
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">Store</th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">{partner.name} ID</th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stores.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-4 text-caption text-text-muted">
                      No active stores yet.
                    </td>
                  </tr>
                )}
                {stores.map((store) => (
                  <tr key={store.id} className="h-12">
                    <td className="px-3 text-label text-text">{store.name}</td>
                    <td className="px-3">
                      <input
                        aria-label={`${partner.name} ID for ${store.name}`}
                        value={delivery.storeIds[store.id] ?? ""}
                        disabled={busy}
                        maxLength={24}
                        placeholder="—"
                        onChange={(e) => {
                          const value = e.target.value.trim();
                          const storeIds = { ...delivery.storeIds };
                          if (value) storeIds[store.id] = value;
                          else delete storeIds[store.id];
                          setDelivery({ storeIds });
                        }}
                        className="h-8 w-28 rounded-[8px] border border-transparent bg-transparent px-2 text-body-s text-text tnum hover:border-border-input focus:border-primary outline-none"
                      />
                    </td>
                    <td className="px-3">
                      <StatusChip label="N/A" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-label text-text">Menu and prices</h3>
            <ToggleRow
              title={
                <span className="inline-flex flex-wrap items-center gap-1">
                  Sync menu every
                  <select
                    aria-label="Menu sync interval"
                    value={delivery.syncIntervalMin}
                    disabled={busy || !delivery.syncMenu}
                    onChange={(e) => setDelivery({ syncIntervalMin: Number(e.target.value) as PartnerDeliveryConfig["syncIntervalMin"] })}
                    className={inlineSelect}
                  >
                    {[5, 15, 30, 60].map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  minutes
                </span>
              }
              caption={partner.last_synced_at ? `Last sync ${new Date(partner.last_synced_at).toLocaleString("en-IN")}` : "Not synced yet"}
              checked={delivery.syncMenu}
              disabled={busy}
              onChange={(syncMenu) => setDelivery({ syncMenu })}
            />
            <ToggleRow
              title={
                <span className="inline-flex flex-wrap items-center gap-1">
                  Partner price = app price +
                  <input
                    aria-label="Partner price markup percent"
                    type="number"
                    min={0}
                    max={50}
                    value={delivery.priceMarkupPct}
                    disabled={busy}
                    onChange={(e) =>
                      setDelivery({ priceMarkupPct: Math.max(0, Math.min(50, Math.round(Number(e.target.value) || 0))) })
                    }
                    className={cn(inlineSelect, "w-12 text-center")}
                  />
                  %
                </span>
              }
              caption={
                <span className="inline-flex items-center gap-1">
                  Covers commission; rounded to ₹
                  <select
                    aria-label="Round partner prices to"
                    value={delivery.roundToRupees}
                    disabled={busy}
                    onChange={(e) => setDelivery({ roundToRupees: Number(e.target.value) as PartnerDeliveryConfig["roundToRupees"] })}
                    className={cn(inlineSelect, "h-6 text-caption")}
                  >
                    {[1, 5, 10].map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </span>
              }
              checked={delivery.priceMarkupPct > 0}
              disabled={busy}
              onChange={(on) => setDelivery({ priceMarkupPct: on ? 12 : 0 })}
            />
            <ToggleRow
              title="Hide items when they are 86'd"
              caption="Follows store stock"
              checked={delivery.hideOutOfStock}
              disabled={busy}
              onChange={(hideOutOfStock) => setDelivery({ hideOutOfStock })}
            />
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-label text-text">When to pause</h3>
            <ToggleRow
              title="Pause when a store is in Busy mode"
              caption="Resumes when Busy mode ends"
              checked={delivery.pauseOnBusy}
              disabled={busy}
              onChange={(pauseOnBusy) => setDelivery({ pauseOnBusy })}
            />
            <ToggleRow
              title="Pause when BRUVI delivery has riders free"
              caption="Send orders to our own fleet first"
              checked={delivery.pauseWhenRidersFree}
              disabled={busy}
              onChange={(pauseWhenRidersFree) => setDelivery({ pauseWhenRidersFree })}
            />
          </div>
        </>
      )}

      {slack && (
        <div className="flex flex-col gap-3">
          <h3 className="text-label text-text">Channels</h3>
          {(
            [
              ["opsAlerts", "Ops alerts", "KDS offline, stock outs and store issues"],
              ["financeRecon", "Finance reconciliation", "Cash variance and settlement mismatches"],
            ] as const
          ).map(([field, label, caption]) => (
            <label key={field} className="flex flex-col gap-1.5">
              <span className="text-label text-text">{label}</span>
              <input
                value={slack.channels[field]}
                disabled={busy}
                maxLength={80}
                onChange={(e) => {
                  setError(null);
                  setConfig({ channels: { ...slack.channels, [field]: e.target.value } });
                }}
                className="h-9 rounded-[12px] border border-border-input bg-surface px-3 text-body-s text-text outline-none focus:border-primary"
              />
              <span className="text-caption text-text-muted">{caption}</span>
            </label>
          ))}
        </div>
      )}

      {!delivery && !slack && (
        <p className="text-body-s text-text-secondary">
          {partner.description}. There are no settings to choose until {partner.name} is connected.
        </p>
      )}

      {error && (
        <p role="alert" className="text-caption text-error">
          {error}
        </p>
      )}
    </SlideOverDrawer>
  );
}
