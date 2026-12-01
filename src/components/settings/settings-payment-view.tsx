"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Copy, RefreshCw } from "lucide-react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";

interface PaymentProviderItem {
  id: string;
  initial: string;
  name: string;
  subtitle: string;
  settles: string;
  status: "Live" | "Disabled" | "Enabled";
  merchantId: string;
  keyId: string;
  lastRotated: string;
  webhookStatus: string;
  settlementAccount: string;
  testMode: boolean;
}

const INITIAL_PROVIDERS: PaymentProviderItem[] = [
  {
    id: "razorpay",
    initial: "R",
    name: "Razorpay",
    subtitle: "UPI · Cards · Netbanking",
    settles: "T+1",
    status: "Live",
    merchantId: "BRUVI_COFFEE · since Jan 2025",
    keyId: "rzp_live_•••••••••••3kQ9",
    lastRotated: "Last rotated 14 Aug 2026 by Kavya R.",
    webhookStatus: "Last event payment.captured 9:41 am · 99.9% delivered",
    settlementAccount: "HDFC Bank · · 4410",
    testMode: false,
  },
  {
    id: "pinelabs",
    initial: "P",
    name: "Pine Labs",
    subtitle: "Card terminals · 24 devices",
    settles: "T+1",
    status: "Live",
    merchantId: "BRUVI_PLUTUS_POS",
    keyId: "pl_live_•••••••••••8mP2",
    lastRotated: "Last rotated 2 Jul 2026 by Kavya R.",
    webhookStatus: "Terminal batch sync healthy · 100% settled",
    settlementAccount: "HDFC Bank · · 4410",
    testMode: false,
  },
  {
    id: "paytm",
    initial: "P",
    name: "Paytm",
    subtitle: "UPI · Wallet",
    settles: "—",
    status: "Disabled",
    merchantId: "BRUVI_PAYTM_IN",
    keyId: "ptm_test_•••••••••••1aX4",
    lastRotated: "Never rotated",
    webhookStatus: "Gateway disabled in workspace",
    settlementAccount: "Not configured",
    testMode: true,
  },
  {
    id: "cash",
    initial: "₹",
    name: "Cash",
    subtitle: "Counter only",
    settles: "Deposit",
    status: "Enabled",
    merchantId: "POS Cash Drawer",
    keyId: "drawer_pin_policy",
    lastRotated: "Shift reconciliation enforced",
    webhookStatus: "Reconciled at every shift close",
    settlementAccount: "Store Safe · CMS",
    testMode: false,
  },
  {
    id: "wallet",
    initial: "B",
    name: "BRUVI Wallet",
    subtitle: "₹38.4 L across 21,600 wallets",
    settles: "Instant",
    status: "Enabled",
    merchantId: "BRUVI_LEDGER_V2",
    keyId: "wlt_internal_••••••••9zK1",
    lastRotated: "Double-entry ledger active",
    webhookStatus: "Internal ledger · 0 ms latency",
    settlementAccount: "Internal Escrow",
    testMode: false,
  },
];

/**
 * A152 Settings — Payment (Figma node 474:258497)
 */
export function SettingsPaymentView() {
  const [providers, setProviders] = React.useState<PaymentProviderItem[]>(INITIAL_PROVIDERS);
  const [selectedId, setSelectedId] = React.useState<string>("razorpay");
  const [copied, setCopied] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

  const selected = providers.find((p) => p.id === selectedId) ?? providers[0];

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleCopyKey = () => {
    navigator.clipboard?.writeText(selected.keyId).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleRotateSecret = () => {
    setProviders((prev) =>
      prev.map((p) =>
        p.id === selected.id
          ? { ...p, lastRotated: "Rotated just now by Kavya R." }
          : p
      )
    );
    showToast(`${selected.name} key secret rotated`);
  };

  const handleToggleTestMode = (checked: boolean) => {
    setProviders((prev) =>
      prev.map((p) => (p.id === selected.id ? { ...p, testMode: checked } : p))
    );
  };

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
            onClick={() => showToast("Add provider wizard opened")}
          >
            Add provider
          </Button>
        </>
      }
    >
      {toast && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* Payment providers Card */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4">
              <h2 className="text-title text-text">Payment providers</h2>
              <p className="text-caption text-text-muted mt-0.5 tnum">
                Today&apos;s mix · UPI 61% · Card 22% · Cash 9% · Wallet 6%
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                      Provider
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                      Settles
                    </th>
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {providers.map((prov) => {
                    const active = prov.id === selected.id;
                    return (
                      <tr
                        key={prov.id}
                        onClick={() => setSelectedId(prov.id)}
                        className={cn(
                          "h-16 transition-colors cursor-pointer",
                          active
                            ? "bg-surface-brand/55"
                            : "hover:bg-background-subtle/50"
                        )}
                      >
                        <td className="px-6 py-2">
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                "h-9 w-9 rounded-[10px] flex items-center justify-center text-label shrink-0",
                                active
                                  ? "bg-primary text-white"
                                  : "bg-background-subtle border border-border text-text"
                              )}
                            >
                              {prov.initial}
                            </span>
                            <div className="flex flex-col">
                              <span className="text-label text-text">{prov.name}</span>
                              <span className="text-caption text-text-muted">
                                {prov.subtitle}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 text-body-s text-text tnum">
                          {prov.settles}
                        </td>
                        <td className="px-6">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2.5 py-0.5 text-caption-bold",
                              prov.status === "Disabled"
                                ? "bg-background-subtle text-text-muted border border-border"
                                : "bg-success-surface text-success"
                            )}
                          >
                            {prov.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Refund approvals Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-title text-text">Refund approvals</h2>
              <span className="text-caption text-text-muted tnum">
                14 refunds today · ₹4,600
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-[12px] border border-success/30 bg-background-subtle/40 p-3.5 flex flex-col gap-1">
                <span className="text-caption text-text-muted">Store staff</span>
                <span className="text-price-s text-text tnum">≤ ₹200</span>
              </div>
              <div className="rounded-[12px] border border-warning/40 bg-background-subtle/40 p-3.5 flex flex-col gap-1">
                <span className="text-caption text-text-muted">Store manager</span>
                <span className="text-price-s text-text tnum">≤ ₹2,000</span>
              </div>
              <div className="rounded-[12px] border border-primary/40 bg-background-subtle/40 p-3.5 flex flex-col gap-1">
                <span className="text-caption text-text-muted">HQ Finance</span>
                <span className="text-price-s text-text tnum">&gt; ₹2,000</span>
              </div>
            </div>

            <p className="text-caption text-text-muted">
              Refunds go back to the original method. Cash refunds always need a manager PIN.
            </p>
          </section>
        </div>

        {/* Right Column: Configure Provider */}
        <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="h-9 w-9 rounded-[10px] bg-primary text-white text-label flex items-center justify-center shrink-0">
                {selected.initial}
              </span>
              <div className="flex flex-col min-w-0">
                <h2 className="text-title text-text truncate">
                  Configure {selected.name}
                </h2>
                <span className="text-caption text-text-muted">
                  Merchant ID {selected.merchantId}
                </span>
              </div>
            </div>
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-caption-bold shrink-0",
                selected.status === "Disabled"
                  ? "bg-background-subtle text-text-muted border border-border"
                  : "bg-success-surface text-success"
              )}
            >
              {selected.status}
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-label text-text">Key ID</span>
            <div className="h-12 rounded-[12px] border border-border-input bg-surface px-4 flex items-center justify-between gap-2">
              <span className="text-body-s text-text truncate">{selected.keyId}</span>
              <button
                type="button"
                onClick={handleCopyKey}
                className="inline-flex items-center gap-1 text-label text-primary hover:underline cursor-pointer shrink-0"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-label text-text">Key secret</span>
            <div className="h-12 rounded-[12px] border border-border-input bg-surface px-4 flex items-center justify-between gap-2">
              <span className="text-body-s text-text">••••••••••••••••••••••••</span>
              <button
                type="button"
                onClick={handleRotateSecret}
                className="inline-flex items-center gap-1 text-label text-primary hover:underline cursor-pointer shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Rotate</span>
              </button>
            </div>
            <span className="text-caption text-text-muted">{selected.lastRotated}</span>
          </div>

          <div className="rounded-[12px] bg-success-surface/75 border border-success/20 px-4 py-3 flex flex-col gap-0.5">
            <span className="text-label text-success">● Webhook healthy</span>
            <span className="text-caption text-text-secondary">
              {selected.webhookStatus}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex flex-col">
              <span className="text-label text-text">Test mode</span>
              <span className="text-caption text-text-muted">
                Uses rzp_test keys on staging devices only
              </span>
            </div>
            <Switch
              checked={selected.testMode}
              onCheckedChange={handleToggleTestMode}
              aria-label="Test mode"
            />
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between text-body-s">
            <span className="text-text-muted">Settlement · {selected.settles}</span>
            <span className="text-label text-text tnum">{selected.settlementAccount}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => showToast(`${selected.name} connection verified (200 OK)`)}
            >
              Test connection
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => showToast(`${selected.name} configuration saved`)}
            >
              Save
            </Button>
          </div>
        </section>
      </div>
    </SettingsShell>
  );
}
