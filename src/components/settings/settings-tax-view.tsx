"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/use-auth-store";
import { Info, Plus } from "lucide-react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { GstApi } from "@/lib/api/gst";
import { ModuleEmptyState } from "@/components/feedback/module-state";
import { FinanceApi } from "@/lib/api/finance";
import { AddGstRegistrationDialog } from "@/components/settings/settings-gst-dialog";

/**
 * A154 Settings — Tax (Figma node 829:314874)
 */
export function SettingsTaxView() {
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const gstKey = ["gst-settings", userId];
  const registrationsKey = ["gst-registrations", userId];
  const gst = useQuery({
    queryKey: gstKey,
    queryFn: GstApi.getGlobal,
    enabled: Boolean(userId),
    retry: false,
  });
  const registrationQuery = useQuery({
    queryKey: registrationsKey,
    queryFn: FinanceApi.getGstRegistrations,
    enabled: Boolean(userId),
    retry: false,
  });
  const mappings = useQuery({
    queryKey: ["gst-mappings", userId],
    queryFn: FinanceApi.getHsnMappings,
    enabled: Boolean(userId),
    retry: false,
  });
  const registrations = registrationQuery.data ?? [];
  const pans = [...new Set(registrations.map((r) => r.pan).filter(Boolean))];
  const hsnMappings = mappings.data ?? [];
  const [taxDraft, setTaxDraft] = React.useState<boolean | null>(null);
  const taxInclusive = taxDraft ?? gst.data?.effective.pricesIncludeGst ?? null;
  const rate = gst.data?.effective.restaurantRatePercent ?? null;
  const [addingState, setAddingState] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const loading =
    gst.isPending || registrationQuery.isPending || mappings.isPending;
  const error = gst.error ?? registrationQuery.error ?? mappings.error;
  const [toast, setToast] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSave = async () => {
    if (taxInclusive === null || saving) return;
    setSaving(true);
    try {
      const result = await GstApi.updateGlobal({
        pricesIncludeGst: taxInclusive,
        reason: "Updated from HQ Tax Settings",
      });
      queryClient.setQueryData(gstKey, result);
      setTaxDraft(null);
      showToast("Tax & GST settings saved");
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Could not save tax settings",
      );
    } finally {
      setSaving(false);
    }
  };

  const menuPrice = 240;
  const factor = (rate ?? 0) / 100;
  const taxableValue = taxInclusive ? menuPrice / (1 + factor) : menuPrice;
  const halfTax = (taxableValue * factor) / 2;
  const finalTotal = taxInclusive
    ? menuPrice
    : Math.round(menuPrice * (1 + factor));
  const roundOff = Number(
    (finalTotal - (taxableValue + halfTax * 2)).toFixed(2),
  );

  return (
    <SettingsShell
      active="tax"
      overline="SETTINGS · WORKSPACE"
      title="Tax"
      actions={
        <>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={async () => {
              try {
                await FinanceApi.exportTaxCsv();
                showToast("Downloaded HSN & SAC summary CSV");
              } catch {
                showToast("Could not download the HSN & SAC summary");
              }
            }}
          >
            Download HSN summary
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            disabled={saving || taxDraft === null || gst.isError}
            onClick={handleSave}
          >
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </>
      }
    >
      {toast && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toast}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 text-sm text-error"
        >
          {error.message}
          <Button
            variant="workspace"
            size="compact"
            disabled={loading}
            onClick={() =>
              void Promise.all([
                gst.refetch(),
                registrationQuery.refetch(),
                mappings.refetch(),
              ])
            }
          >
            Retry
          </Button>
        </div>
      )}
      <div className="flex flex-col gap-6">
        {/* Top Card: GST registrations */}
        <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
          <div className="p-5 pb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text">GST registrations</h2>
              <p className="text-caption text-text-muted mt-0.5">
                One GSTIN per state
                {pans.length === 1 ? ` · PAN ${pans[0]}` : pans.length > 1 ? ` · ${pans.length} PANs on file` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddingState(true)}
              className="inline-flex items-center gap-1 text-label text-primary hover:underline cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add state</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse">
              <thead>
                <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                  <th className="px-5 text-caption-bold uppercase tracking-wider text-text-muted">
                    State
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                    GSTIN
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                    Sites
                  </th>
                  <th className="px-5 text-caption-bold uppercase tracking-wider text-text-muted">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {!registrations.length && (
                  <tr>
                    <td colSpan={4}>
                      <ModuleEmptyState
                        compact
                        title={loading ? "Loading…" : "No GST registrations"}
                        description="Add a state to record its GSTIN."
                      />
                    </td>
                  </tr>
                )}
                {registrations.map((reg) => (
                  <tr key={reg.id} className="h-16">
                    <td className="px-5 py-2">
                      <div className="flex flex-col">
                        <span className="text-label text-text">
                          {reg.state}
                        </span>
                        <span className="text-caption text-text-muted">
                          {reg.subtitle}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 text-label text-text tnum">
                      {reg.gstin}
                    </td>
                    <td className="px-3 text-right text-body-s text-text tnum">
                      {reg.sites}
                    </td>
                    <td className="px-6">
                      <span className="inline-flex items-center rounded-full bg-success-surface px-2.5 py-0.5 text-caption-bold text-success">
                        {reg.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom 2-column Row */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
          {/* Left: Rates & HSN / SAC mapping */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden min-w-0">
            <div className="p-5 pb-4">
              <h2 className="text-title text-text">
                Rates &amp; HSN / SAC mapping
              </h2>
              <p className="text-caption text-text-muted mt-0.5">
                Applied by catalog category
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-5 text-caption-bold uppercase tracking-wider text-text-muted">
                      Category
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                      HSN/SAC
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Rate
                    </th>
                    <th className="px-5 text-caption-bold uppercase tracking-wider text-text-muted">
                      ITC
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {!hsnMappings.length && (
                    <tr>
                      <td colSpan={4}>
                        <ModuleEmptyState
                          compact
                          title={loading ? "Loading…" : "No HSN mappings"}
                          description="Mappings configured in Finance will appear here."
                        />
                      </td>
                    </tr>
                  )}
                  {hsnMappings.map((row) => (
                    <tr key={row.category} className="h-16">
                      <td className="px-5 py-2">
                        <div className="flex flex-col">
                          <span className="text-label text-text">
                            {row.category}
                          </span>
                          <span className="text-caption text-text-muted">
                            {row.subtitle}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 text-body-s text-text tnum">
                        {row.code}
                      </td>
                      <td className="px-3 text-right text-label text-text tnum">
                        {row.rate}
                      </td>
                      <td className="px-5 text-body-s text-text-secondary">
                        {row.itc}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Right: Tax-inclusive prices */}
          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">Tax-inclusive prices</h2>
                <p className="text-caption text-text-muted mt-0.5">
                  Menu shows final price · round to nearest ₹1
                </p>
              </div>
              <Switch
                checked={taxInclusive ?? false}
                disabled={taxInclusive === null || saving}
                onCheckedChange={setTaxDraft}
                aria-label="Tax-inclusive prices"
              />
            </div>

            <div className="rounded-[12px] bg-background-subtle border border-border p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-label text-text">
                  Example · ₹240 menu item
                </span>
                <span className="text-price-xs text-text tnum">
                  ₹{finalTotal}
                </span>
              </div>
              <div className="flex items-center justify-between text-caption text-text-muted tnum">
                <span>Taxable value</span>
                <span>₹{taxableValue.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-caption text-text-muted tnum">
                <span>
                  {rate === null
                    ? "GST rate unavailable"
                    : `CGST ${rate / 2}% + SGST ${rate / 2}%`}
                </span>
                <span>
                  ₹{halfTax.toFixed(2)} + ₹{halfTax.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between text-caption text-text-muted tnum">
                <span>Round off</span>
                <span>
                  {roundOff >= 0
                    ? `+₹${roundOff.toFixed(2)}`
                    : `-₹${Math.abs(roundOff).toFixed(2)}`}
                </span>
              </div>
            </div>

            <div className="rounded-[12px] bg-info-surface/70 border border-info/20 p-3.5 flex items-start gap-2.5">
              <Info className="h-4 w-4 text-info shrink-0 mt-0.5" />
              <p className="text-caption text-text-secondary">
                E-invoicing (IRN) is N/A: BRUVI isn&apos;t connected to the invoice
                registration portal. B2C receipts don&apos;t need it. This preview uses the
                workspace restaurant rate; checkout uses each store&apos;s and item&apos;s settings.
              </p>
            </div>
          </section>
        </div>
      </div>
      {addingState && (
        <AddGstRegistrationDialog
          registeredStates={registrations.map((r) => r.state)}
          onClose={() => setAddingState(false)}
          onAdded={(state) => {
            setAddingState(false);
            void queryClient.invalidateQueries({ queryKey: registrationsKey });
            showToast(`Added the ${state} GST registration`);
          }}
        />
      )}
    </SettingsShell>
  );
}
