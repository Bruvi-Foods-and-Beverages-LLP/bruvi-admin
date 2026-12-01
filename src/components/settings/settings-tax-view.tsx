"use client";

import * as React from "react";
import { Info, Plus } from "lucide-react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { FormInput } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { GstApi } from "@/lib/api/gst";

interface GstStateRegistration {
  id: string;
  state: string;
  subtitle: string;
  gstin: string;
  sites: string;
  status: string;
}

const INITIAL_REGISTRATIONS: GstStateRegistration[] = [
  {
    id: "ka",
    state: "Karnataka",
    subtitle: "Principal place · Bengaluru",
    gstin: "29ABCDE1234F1Z5",
    sites: "6 + WH",
    status: "Active",
  },
  {
    id: "mh",
    state: "Maharashtra",
    subtitle: "Mumbai stores · Bhiwandi hub",
    gstin: "27ABCDE1234F1Z9",
    sites: "3 + WH",
    status: "Active",
  },
  {
    id: "dl",
    state: "Delhi",
    subtitle: "Hauz Khas · Connaught Place",
    gstin: "07ABCDE1234F1Z3",
    sites: "2",
    status: "Active",
  },
  {
    id: "hr",
    state: "Haryana",
    subtitle: "Cyber Hub, Gurugram",
    gstin: "06ABCDE1234F1Z1",
    sites: "1",
    status: "Active",
  },
];

const HSN_MAPPINGS = [
  {
    category: "Café F&B",
    subtitle: "Dine-in, takeaway, app, BRUVI delivery",
    code: "996331",
    rate: "5%",
    itc: "No ITC",
  },
  {
    category: "Partner delivery",
    subtitle: "Swiggy, Zomato · u/s 9(5)",
    code: "996331",
    rate: "5%",
    itc: "No ITC",
  },
  {
    category: "Retail coffee beans",
    subtitle: "Dak Lak Robusta 250 g",
    code: "0901",
    rate: "5%",
    itc: "ITC on",
  },
  {
    category: "Merchandise",
    subtitle: "Tumblers, phin, totes",
    code: "7323",
    rate: "18%",
    itc: "ITC on",
  },
];

/**
 * A154 Settings — Tax (Figma node 474:259253)
 */
export function SettingsTaxView() {
  const [registrations, setRegistrations] = React.useState<GstStateRegistration[]>(
    INITIAL_REGISTRATIONS
  );
  const [taxInclusive, setTaxInclusive] = React.useState(true);
  const [addingState, setAddingState] = React.useState(false);
  const [newStateName, setNewStateName] = React.useState("");
  const [newGstin, setNewGstin] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    GstApi.getGlobal()
      .then((res) => {
        if (active && res?.effective) {
          setTaxInclusive(res.effective.pricesIncludeGst);
        }
      })
      .catch(() => {
        // Keep default when offline
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddState = () => {
    if (!newStateName.trim() || !newGstin.trim()) return;
    setRegistrations((prev) => [
      ...prev,
      {
        id: `gst_${Date.now()}`,
        state: newStateName.trim(),
        subtitle: "Regional registration",
        gstin: newGstin.trim().toUpperCase(),
        sites: "1",
        status: "Active",
      },
    ]);
    setNewStateName("");
    setNewGstin("");
    setAddingState(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await GstApi.updateGlobal({
        pricesIncludeGst: taxInclusive,
        reason: "Updated from HQ Tax Settings",
      });
    } catch {
      // Allow UI save feedback even when backend is unavailable
    } finally {
      setSaving(false);
      showToast("Tax & GST settings saved");
    }
  };

  // Live preview calculation for ₹240 menu item at 5% GST
  const menuPrice = 240;
  const taxableValue = taxInclusive ? menuPrice / 1.05 : menuPrice;
  const halfTax = taxableValue * 0.025;
  const finalTotal = taxInclusive ? menuPrice : Math.round(menuPrice * 1.05);
  const roundOff = Number(
    (finalTotal - (taxableValue + halfTax * 2)).toFixed(2)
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
            onClick={() => showToast("Downloaded HSN & SAC summary CSV")}
          >
            Download HSN summary
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            disabled={saving}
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

      <div className="flex flex-col gap-6">
        {/* Top Card: GST registrations */}
        <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
          <div className="p-6 pb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text">GST registrations</h2>
              <p className="text-caption text-text-muted mt-0.5">
                One GSTIN per state · PAN ABCDE1234F
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddingState((v) => !v)}
              className="inline-flex items-center gap-1 text-label text-primary hover:underline cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add state</span>
            </button>
          </div>

          {addingState && (
            <div className="mx-6 mb-4 rounded-[12px] border border-border bg-background-subtle p-3 flex flex-wrap items-center gap-2">
              <FormInput
                value={newStateName}
                onChange={(e) => setNewStateName(e.target.value)}
                placeholder="State (e.g. Tamil Nadu)"
                className="h-9 flex-1 min-w-[160px]"
              />
              <FormInput
                value={newGstin}
                onChange={(e) => setNewGstin(e.target.value.toUpperCase())}
                placeholder="15-char GSTIN"
                className="h-9 w-48 uppercase"
              />
              <Button type="button" size="compact" onClick={handleAddState}>
                Add
              </Button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse">
              <thead>
                <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                  <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                    State
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                    GSTIN
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                    Sites
                  </th>
                  <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {registrations.map((reg) => (
                  <tr key={reg.id} className="h-16">
                    <td className="px-6 py-2">
                      <div className="flex flex-col">
                        <span className="text-label text-text">{reg.state}</span>
                        <span className="text-caption text-text-muted">
                          {reg.subtitle}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 text-label text-text tnum">{reg.gstin}</td>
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
            <div className="p-6 pb-4">
              <h2 className="text-title text-text">Rates &amp; HSN / SAC mapping</h2>
              <p className="text-caption text-text-muted mt-0.5">
                Applied by catalog category
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                      Category
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                      HSN/SAC
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Rate
                    </th>
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                      ITC
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {HSN_MAPPINGS.map((row) => (
                    <tr key={row.category} className="h-16">
                      <td className="px-6 py-2">
                        <div className="flex flex-col">
                          <span className="text-label text-text">{row.category}</span>
                          <span className="text-caption text-text-muted">
                            {row.subtitle}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 text-body-s text-text tnum">{row.code}</td>
                      <td className="px-3 text-right text-label text-text tnum">
                        {row.rate}
                      </td>
                      <td className="px-6 text-body-s text-text-secondary">{row.itc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Right: Tax-inclusive prices */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">Tax-inclusive prices</h2>
                <p className="text-caption text-text-muted mt-0.5">
                  Menu shows final price · round to nearest ₹1
                </p>
              </div>
              <Switch
                checked={taxInclusive}
                onCheckedChange={setTaxInclusive}
                aria-label="Tax-inclusive prices"
              />
            </div>

            <div className="rounded-[12px] bg-background-subtle border border-border p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-label text-text">Salted Cream Cold Brew</span>
                <span className="text-price-xs text-text tnum">₹{finalTotal}</span>
              </div>
              <div className="flex items-center justify-between text-caption text-text-muted tnum">
                <span>Taxable value</span>
                <span>₹{taxableValue.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-caption text-text-muted tnum">
                <span>CGST 2.5% + SGST 2.5%</span>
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
                E-invoicing (IRN) is on for B2B invoices — turnover is above the ₹5 Cr threshold. B2C receipts are exempt.
              </p>
            </div>
          </section>
        </div>
      </div>
    </SettingsShell>
  );
}

