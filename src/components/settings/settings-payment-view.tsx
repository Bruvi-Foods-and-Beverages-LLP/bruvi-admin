"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/use-auth-store";
import { Check, Copy, RefreshCw } from "lucide-react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ModuleEmptyState } from "@/components/feedback/module-state";
import { FinanceApi } from "@/lib/api/finance";
import {
  useWorkspaceSettingsForm,
  type PaymentsMeta,
} from "@/lib/settings/use-workspace-settings";
import { cn } from "@/lib/utils/cn";

type Provider = Awaited<ReturnType<typeof FinanceApi.getPaymentProviders>>[number];

interface PaymentsValue {
  refundTiers: { storeStaffMaxPaise: number; storeManagerMaxPaise: number };
}

const EMPTY_PAYMENTS: PaymentsValue = {
  refundTiers: { storeStaffMaxPaise: 0, storeManagerMaxPaise: 0 },
};

const rupees = (paise: number) =>
  `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;

const time = (iso: string) =>
  new Date(iso)
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    })
    .toLowerCase();

function StatusChip({ status }: { status: Provider["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-caption-bold shrink-0",
        status === "Live" || status === "Enabled"
          ? "bg-success-surface text-success"
          : "bg-background-subtle text-text-muted border border-border",
      )}
      title={
        status === "N/A"
          ? "No connector for this provider in this workspace"
          : undefined
      }
    >
      {status}
    </span>
  );
}

/** Rupee amount input for a refund tier; edits whole rupees, stores paise. */
function TierInput({
  id,
  valuePaise,
  disabled,
  onChange,
}: {
  id: string;
  valuePaise: number;
  disabled: boolean;
  onChange: (paise: number) => void;
}) {
  return (
    <span className="flex items-baseline gap-1">
      <span className="text-price-m text-text">≤ ₹</span>
      <input
        id={id}
        inputMode="numeric"
        disabled={disabled}
        value={valuePaise ? String(Math.round(valuePaise / 100)) : ""}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 7);
          onChange(digits ? Number(digits) * 100 : 0);
        }}
        className="w-full min-w-0 bg-transparent text-price-m text-text outline-none tnum focus:underline"
      />
    </span>
  );
}

/**
 * A152 Settings — Payment (Figma node 829:314118)
 */
export function SettingsPaymentView() {
  const userId = useAuthStore((state) => state.user?.id);
  const providerQuery = useQuery({
    queryKey: ["finance-payment-providers", userId],
    queryFn: FinanceApi.getPaymentProviders,
    enabled: Boolean(userId),
    retry: false,
  });
  const payments = useWorkspaceSettingsForm<PaymentsValue, PaymentsMeta>(
    "payments",
    EMPTY_PAYMENTS,
  );
  const meta = payments.query.data?.meta;
  const tiers = payments.value.refundTiers;
  const providers = providerQuery.data ?? [];
  const [selectedId, setSelectedId] = React.useState<string>("razorpay");
  const [copied, setCopied] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const loading = providerQuery.isPending;
  const loadError = providerQuery.error?.message;
  const selected = providers.find((p) => p.id === selectedId) ?? providers[0];
  const tiersInvalid =
    tiers.storeManagerMaxPaise <= tiers.storeStaffMaxPaise;

  const handleCopyKey = async () => {
    if (!selected?.keyId) return;
    try {
      await navigator.clipboard.writeText(selected.keyId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const setTier = (key: keyof PaymentsValue["refundTiers"], paise: number) => {
    setNotice("");
    payments.change((previous) => ({
      refundTiers: { ...previous.refundTiers, [key]: paise },
    }));
  };

  const mixLine = meta
    ? meta.mix.length
      ? `Today's mix · ${meta.mix.map((m) => `${m.label} ${m.pct}%`).join(" · ")}`
      : "No captured payments today"
    : " ";

  const webhook = meta?.razorpayWebhook;
  const webhookHealthy =
    webhook?.deliveredPct == null ? null : webhook.deliveredPct >= 99;

  return (
    <SettingsShell
      active="payment"
      overline="SETTINGS · WORKSPACE"
      title="Payment"
      actions={
        <>
          <Button variant="workspace" size="compact" asChild>
            <Link href="/finance/settlements">Settlement report</Link>
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            disabled
            title="New providers need a connector built into the backend first"
          >
            Add provider
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* Payment providers */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="px-5 pt-5 pb-4">
              <h2 className="text-title text-text">Payment providers</h2>
              <p className="text-caption text-text-muted mt-0.5 tnum">
                {mixLine}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle text-left">
                    <th className="px-5 text-caption-bold uppercase tracking-wider text-text-muted">
                      Provider
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted w-28">
                      Settles
                    </th>
                    <th className="px-5 text-caption-bold uppercase tracking-wider text-text-muted w-28">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {!providers.length && (
                    <tr>
                      <td colSpan={3}>
                        <ModuleEmptyState
                          compact
                          title={
                            loading
                              ? "Loading payment providers…"
                              : loadError
                                ? "Unable to load payment providers"
                                : "No payment providers configured"
                          }
                          description={
                            loadError || "Configured providers appear here."
                          }
                          actionLabel={loadError ? "Retry" : undefined}
                          onAction={() => void providerQuery.refetch()}
                        />
                      </td>
                    </tr>
                  )}
                  {providers.map((prov) => {
                    const active = prov.id === selected?.id;
                    return (
                      <tr
                        key={prov.id}
                        onClick={() => setSelectedId(prov.id)}
                        className={cn(
                          "h-14 transition-colors cursor-pointer",
                          active
                            ? "bg-surface-brand"
                            : "hover:bg-background-subtle/50",
                        )}
                      >
                        <td className="px-5 py-2">
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                "h-8 w-8 rounded-[8px] flex items-center justify-center text-label shrink-0",
                                active
                                  ? "bg-primary text-white"
                                  : prov.id === "wallet"
                                    ? "bg-accent text-primary"
                                    : "bg-surface border border-border text-text",
                              )}
                            >
                              {prov.initial}
                            </span>
                            <div className="flex flex-col min-w-0">
                              <span className="text-label text-text">
                                {prov.name}
                              </span>
                              <span className="text-caption text-text-muted truncate">
                                {prov.subtitle}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 text-body-s text-text tnum">
                          {prov.settles}
                        </td>
                        <td className="px-5">
                          <StatusChip status={prov.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Refund approvals */}
          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-title text-text">Refund approvals</h2>
              <span className="text-caption text-text-muted tnum">
                {meta
                  ? `${meta.refundsToday.count} refund${meta.refundsToday.count === 1 ? "" : "s"} today · ${rupees(meta.refundsToday.amountPaise)}`
                  : " "}
              </span>
            </div>

            {payments.query.error ? (
              <ModuleEmptyState
                compact
                title="Unable to load refund approvals"
                description={payments.query.error.message}
                actionLabel="Retry"
                onAction={() => void payments.query.refetch()}
              />
            ) : (
              <fieldset
                disabled={!payments.query.data || payments.save.isPending}
                className="grid grid-cols-1 sm:grid-cols-3 gap-3"
              >
                <label
                  htmlFor="tier-staff"
                  className="rounded-[12px] border border-border border-t-[3px] border-t-success bg-background-subtle/60 px-3.5 py-3 flex flex-col gap-1 cursor-text"
                >
                  <span className="text-caption text-text-secondary">Store staff</span>
                  <TierInput
                    id="tier-staff"
                    valuePaise={tiers.storeStaffMaxPaise}
                    disabled={!payments.query.data}
                    onChange={(v) => setTier("storeStaffMaxPaise", v)}
                  />
                </label>
                <label
                  htmlFor="tier-manager"
                  className="rounded-[12px] border border-border border-t-[3px] border-t-warning bg-background-subtle/60 px-3.5 py-3 flex flex-col gap-1 cursor-text"
                >
                  <span className="text-caption text-text-secondary">Store manager</span>
                  <TierInput
                    id="tier-manager"
                    valuePaise={tiers.storeManagerMaxPaise}
                    disabled={!payments.query.data}
                    onChange={(v) => setTier("storeManagerMaxPaise", v)}
                  />
                </label>
                <div className="rounded-[12px] border border-border border-t-[3px] border-t-primary bg-background-subtle/60 px-3.5 py-3 flex flex-col gap-1">
                  <span className="text-caption text-text-secondary">HQ Finance</span>
                  <span className="text-price-m text-text tnum">
                    {tiers.storeManagerMaxPaise
                      ? `> ${rupees(tiers.storeManagerMaxPaise)}`
                      : "—"}
                  </span>
                </div>
              </fieldset>
            )}

            <p className="text-caption text-text-muted">
              Refunds above the store manager limit need HQ Finance (Admin)
              approval.
            </p>

            {(payments.draft || payments.save.error || notice) && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
                <span
                  role={payments.save.error || tiersInvalid ? "alert" : "status"}
                  className={cn(
                    "text-caption",
                    payments.save.error || (payments.draft && tiersInvalid)
                      ? "text-error"
                      : "text-text-secondary",
                  )}
                >
                  {payments.save.error?.message ??
                    (payments.draft && tiersInvalid
                      ? "Store manager limit must be above the store staff limit."
                      : payments.draft
                        ? "Unsaved changes"
                        : notice)}
                </span>
                {payments.draft && (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="workspace"
                      size="compact"
                      disabled={payments.save.isPending}
                      onClick={() => payments.discard()}
                    >
                      Discard
                    </Button>
                    <Button
                      type="button"
                      size="compact"
                      disabled={payments.save.isPending || tiersInvalid}
                      onClick={() =>
                        payments.draft &&
                        payments.save.mutate(payments.draft, {
                          onSuccess: () => setNotice("Refund approval limits saved."),
                        })
                      }
                    >
                      {payments.save.isPending ? "Saving…" : "Save limits"}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Configure Provider */}
        {selected ? (
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs flex flex-col overflow-hidden">
            <div className="p-5 flex items-start justify-between gap-3 border-b border-border">
              <div className="flex items-start gap-3 min-w-0">
                <span className="h-9 w-9 rounded-[10px] bg-primary text-white text-label flex items-center justify-center shrink-0">
                  {selected.initial}
                </span>
                <div className="flex flex-col min-w-0">
                  <h2 className="text-title text-text truncate">
                    Configure {selected.name}
                  </h2>
                  <span className="text-caption text-text-muted">
                    {selected.merchantId
                      ? `Merchant ID ${selected.merchantId}`
                      : "Merchant ID N/A"}
                  </span>
                </div>
              </div>
              <StatusChip status={selected.status} />
            </div>

            {selected.status === "N/A" ? (
              <div className="p-5">
                <ModuleEmptyState
                  compact
                  title={`${selected.name} isn't connected`}
                  description={
                    selected.id === "razorpay"
                      ? "No Razorpay keys are deployed for this environment, so status shows N/A."
                      : `This workspace has no ${selected.name} connector yet, so keys, webhooks and settlement show N/A.`
                  }
                />
              </div>
            ) : (
              <>
                <div className="p-5 flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-label text-text">Key ID</span>
                    <div className="h-11 rounded-[12px] border border-border-input bg-surface px-3.5 flex items-center justify-between gap-2">
                      <span className="text-body-s text-text truncate tnum">
                        {selected.keyId ?? "N/A"}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyKey}
                        disabled={!selected.keyId}
                        className="inline-flex items-center gap-1 text-label text-primary hover:underline cursor-pointer shrink-0 disabled:opacity-50 disabled:no-underline"
                      >
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copied ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-label text-text">Key secret</span>
                    <div className="h-11 rounded-[12px] border border-border-input bg-surface px-3.5 flex items-center justify-between gap-2">
                      <span className="text-body-s text-text tracking-widest">
                        ••••••••••••••••••••
                      </span>
                      <button
                        type="button"
                        disabled
                        title="Rotate the key in the provider dashboard, then update the deployed credentials"
                        className="inline-flex items-center gap-1 text-label text-text-muted shrink-0"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Rotate</span>
                      </button>
                    </div>
                    <span className="text-caption text-text-muted">
                      {selected.lastRotated ?? "N/A"}
                    </span>
                  </div>

                  {selected.id === "razorpay" ? (
                    <div
                      className={cn(
                        "rounded-[12px] px-3.5 py-3 flex flex-col gap-0.5",
                        webhookHealthy === false
                          ? "bg-warning-surface"
                          : "bg-success-surface",
                      )}
                    >
                      <span
                        className={cn(
                          "flex items-center gap-1.5 text-label",
                          webhookHealthy === false ? "text-warning" : "text-success",
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
                        {webhookHealthy === false
                          ? "Webhook needs attention"
                          : webhookHealthy
                            ? "Webhook healthy"
                            : "Webhook listening"}
                      </span>
                      <span className="text-caption text-text-secondary tnum">
                        {webhook?.lastEventType && webhook.lastEventAt
                          ? `Last event ${webhook.lastEventType} ${time(webhook.lastEventAt)}${webhook.deliveredPct != null ? ` · ${webhook.deliveredPct}% delivered` : ""}`
                          : meta
                            ? "No webhook events received yet"
                            : " "}
                      </span>
                    </div>
                  ) : (
                    selected.webhookStatus && (
                      <div className="rounded-[12px] bg-background-subtle px-3.5 py-3">
                        <span className="text-caption text-text-secondary">
                          {selected.webhookStatus}
                        </span>
                      </div>
                    )
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                      <span className="text-label text-text">Test mode</span>
                      <span className="text-caption text-text-muted">
                        Follows the deployed {selected.name} keys
                      </span>
                    </div>
                    <Switch
                      checked={selected.testMode}
                      onCheckedChange={() => undefined}
                      disabled
                      aria-label="Test mode"
                    />
                  </div>

                  <div className="pt-3 border-t border-border flex items-center justify-between text-body-s">
                    <span className="text-text-muted">
                      Settlement · {selected.settles}
                    </span>
                    <span className="text-label text-text tnum">
                      {selected.settlementAccount ?? "N/A"}
                    </span>
                  </div>
                </div>

                <div className="mt-auto p-5 pt-4 border-t border-border flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="workspace"
                    size="compact"
                    disabled
                    title="Live connection testing isn't available yet"
                  >
                    Test connection
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="compact"
                    disabled
                    title="Provider credentials are deployed as environment config"
                  >
                    Save
                  </Button>
                </div>
              </>
            )}
          </section>
        ) : (
          <section className="rounded-[16px] border border-border bg-surface p-6">
            <ModuleEmptyState
              compact
              title={loading ? "Loading provider…" : "No provider selected"}
              description="Choose a payment provider to view its configuration."
            />
          </section>
        )}
      </div>
    </SettingsShell>
  );
}
