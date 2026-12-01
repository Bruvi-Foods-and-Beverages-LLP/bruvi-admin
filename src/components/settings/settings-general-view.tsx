"use client";

import * as React from "react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { FormCard } from "@/components/ui/form-card";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { useAdminPreferencesStore } from "@/stores/use-admin-preferences-store";

interface GeneralDraftState {
  companyName: string;
  address: string;
  supportEmail: string;
  supportPhone: string;
  currency: string;
  timezone: string;
  locale: string;
  numberFormat: "en-IN" | "en-US";
  prefixes: { app: string; counter: string; kiosk: string; qr: string };
  autoAcceptOrders: boolean;
  maxPrepAlertMin: string;
  monSatHours: string;
  sundayHours: string;
}

const DEFAULT_GENERAL_STATE: GeneralDraftState = {
  companyName: "BRUVI Coffee Pvt Ltd",
  address: "42, 3rd Floor, Residency Rd, Bengaluru 560025",
  supportEmail: "hello@bruvi.coffee",
  supportPhone: "+91 80 4718 2200",
  currency: "INR · Indian rupee (₹)",
  timezone: "IST (UTC+5:30)",
  locale: "English (India) · en-IN",
  numberFormat: "en-IN",
  prefixes: { app: "A-", counter: "C-", kiosk: "K-", qr: "Q-" },
  autoAcceptOrders: true,
  maxPrepAlertMin: "10",
  monSatHours: "6:30 am – 11:00 pm",
  sundayHours: "7:00 am – 11:00 pm",
};

/**
 * A150 Settings — General (Figma node 474:257795)
 */
export function SettingsGeneralView() {
  const { setNumberFormat } = useAdminPreferencesStore();
  const [form, setForm] = React.useState<GeneralDraftState>(DEFAULT_GENERAL_STATE);
  const [editingHours, setEditingHours] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleDiscard = () => {
    setForm(DEFAULT_GENERAL_STATE);
    setEditingHours(false);
    showToast("Changes discarded");
  };

  const handleSave = () => {
    setNumberFormat(form.numberFormat);
    setEditingHours(false);
    showToast("General settings saved");
  };

  return (
    <SettingsShell
      active="general"
      overline="SETTINGS · WORKSPACE"
      title="General"
      actions={
        <>
          <Button type="button" variant="workspace" size="compact" onClick={handleDiscard}>
            Discard
          </Button>
          <Button type="button" variant="default" size="compact" onClick={handleSave}>
            Save changes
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
        {/* Left: Company profile */}
        <FormCard
          title="Company profile"
          description="Shown on invoices, receipts and the customer app."
        >
          <div className="flex flex-col gap-4">
            <FormField label="Legal entity name" htmlFor="gen-entity">
              <FormInput
                id="gen-entity"
                value={form.companyName}
                onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
              />
            </FormField>

            <FormField
              label="Registered address"
              htmlFor="gen-address"
              hint="GSTIN 29ABCDE1234F1Z5 · Karnataka"
            >
              <FormInput
                id="gen-address"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Support email" htmlFor="gen-email">
                <FormInput
                  id="gen-email"
                  type="email"
                  value={form.supportEmail}
                  onChange={(e) => setForm((p) => ({ ...p, supportEmail: e.target.value }))}
                />
              </FormField>
              <FormField label="Support phone" htmlFor="gen-phone">
                <FormInput
                  id="gen-phone"
                  value={form.supportPhone}
                  onChange={(e) => setForm((p) => ({ ...p, supportPhone: e.target.value }))}
                  className="tnum"
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Default currency" htmlFor="gen-currency">
                <FormSelect
                  id="gen-currency"
                  value={form.currency}
                  onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                >
                  <option value="INR · Indian rupee (₹)">INR · Indian rupee (₹)</option>
                  <option value="USD · US dollar ($)">USD · US dollar ($)</option>
                </FormSelect>
              </FormField>
              <FormField label="Timezone" htmlFor="gen-tz">
                <FormSelect
                  id="gen-tz"
                  value={form.timezone}
                  onChange={(e) => setForm((p) => ({ ...p, timezone: e.target.value }))}
                >
                  <option value="IST (UTC+5:30)">IST (UTC+5:30)</option>
                  <option value="UTC (UTC+0:00)">UTC (UTC+0:00)</option>
                </FormSelect>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Locale" htmlFor="gen-locale">
                <FormSelect
                  id="gen-locale"
                  value={form.locale}
                  onChange={(e) => setForm((p) => ({ ...p, locale: e.target.value }))}
                >
                  <option value="English (India) · en-IN">English (India) · en-IN</option>
                  <option value="English (US) · en-US">English (US) · en-US</option>
                </FormSelect>
              </FormField>
              <FormField label="Number format" htmlFor="gen-numfmt">
                <FormSelect
                  id="gen-numfmt"
                  value={form.numberFormat}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      numberFormat: e.target.value as "en-IN" | "en-US",
                    }))
                  }
                >
                  <option value="en-IN">Lakh · 4,18,600</option>
                  <option value="en-US">Million · 418,600</option>
                </FormSelect>
              </FormField>
            </div>
          </div>
        </FormCard>

        {/* Right Column: Order settings + Default business hours */}
        <div className="flex flex-col gap-6">
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-5">
            <div>
              <h2 className="text-title text-text">Order settings</h2>
              <p className="text-caption text-text-muted mt-0.5">
                Applies to all 12 stores unless overridden.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-label text-text">Order number prefixes</span>
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { key: "app", label: "App" },
                    { key: "counter", label: "Counter" },
                    { key: "kiosk", label: "Kiosk" },
                    { key: "qr", label: "QR" },
                  ] as const
                ).map((ch) => (
                  <div
                    key={ch.key}
                    className="rounded-[12px] border border-border bg-background-subtle/50 px-2.5 py-2 flex flex-col gap-0.5"
                  >
                    <input
                      type="text"
                      maxLength={4}
                      value={form.prefixes[ch.key]}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          prefixes: {
                            ...p.prefixes,
                            [ch.key]: e.target.value.toUpperCase(),
                          },
                        }))
                      }
                      aria-label={`${ch.label} prefix`}
                      className="w-full bg-transparent text-label text-text outline-none uppercase"
                    />
                    <span className="text-caption text-text-muted">{ch.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-border flex items-start justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-label text-text">Auto-accept app orders</span>
                <span className="text-caption text-text-muted">
                  Sends straight to KDS; busy mode adds prep time.
                </span>
              </div>
              <Switch
                checked={form.autoAcceptOrders}
                onCheckedChange={(v) => setForm((p) => ({ ...p, autoAcceptOrders: v }))}
                aria-label="Auto-accept app orders"
              />
            </div>

            <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-label text-text">Max prep time alert</span>
                <span className="text-caption text-text-muted">
                  Flags tickets on KDS and Ops alerts.
                </span>
              </div>
              <div className="flex items-center gap-1.5 rounded-[10px] border border-border-input bg-surface px-3 h-9 shrink-0">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={form.maxPrepAlertMin}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, maxPrepAlertMin: e.target.value }))
                  }
                  aria-label="Max prep time alert minutes"
                  className="w-8 bg-transparent text-label text-text text-right outline-none tnum"
                />
                <span className="text-body-s text-text-muted">min</span>
              </div>
            </div>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-title text-text">Default business hours</h2>
              <button
                type="button"
                onClick={() => setEditingHours((v) => !v)}
                className="text-label text-primary hover:underline cursor-pointer"
              >
                {editingHours ? "Done" : "Edit"}
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-body-s text-text-secondary">Mon – Sat</span>
                {editingHours ? (
                  <FormInput
                    value={form.monSatHours}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, monSatHours: e.target.value }))
                    }
                    className="h-8 w-44 text-right tnum"
                  />
                ) : (
                  <span className="text-label text-text tnum">{form.monSatHours}</span>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-body-s text-text-secondary">Sunday</span>
                {editingHours ? (
                  <FormInput
                    value={form.sundayHours}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, sundayHours: e.target.value }))
                    }
                    className="h-8 w-44 text-right tnum"
                  />
                ) : (
                  <span className="text-label text-text tnum">{form.sundayHours}</span>
                )}
              </div>
            </div>

            <p className="text-caption text-text-muted pt-1">
              3 stores override these hours · last call 10:45 pm
            </p>
          </section>
        </div>
      </div>
    </SettingsShell>
  );
}
