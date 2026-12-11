"use client";

import * as React from "react";
import { Check, Loader2, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils/cn";
import { ApiClientError } from "@/lib/api/client";
import {
  StaffOnboardingApi,
  type AppKey,
  type HireableStore,
  type OnboardingOptions,
  type PayType,
} from "@/lib/api/staff-onboarding";

const ACCESS_CHIPS: Array<{ key: AppKey; label: string }> = [
  { key: "STAFF_APP", label: "Staff app" },
  { key: "KDS", label: "KDS" },
  { key: "POS", label: "POS" },
];

const BEFORE_SHIFT_ITEMS = [
  { id: "FOOD_SAFETY", label: "Food safety (FoSTaC) course" },
  { id: "RECIPE_PRACTICE", label: "Recipe practice for Bar 1 drinks" },
  { id: "ID_AND_BANK", label: "ID and bank details in the app" },
];

const PAY_PRESETS: Array<{ label: string; payType: PayType; payPaise: number }> = [
  { label: "Hourly · ₹140", payType: "HOURLY", payPaise: 14000 },
  { label: "Hourly · ₹160", payType: "HOURLY", payPaise: 16000 },
  { label: "Hourly · ₹180", payType: "HOURLY", payPaise: 18000 },
  { label: "Monthly · ₹18,000", payType: "MONTHLY", payPaise: 1800000 },
  { label: "Monthly · ₹22,000", payType: "MONTHLY", payPaise: 2200000 },
  { label: "Monthly · ₹28,000", payType: "MONTHLY", payPaise: 2800000 },
];

export interface InviteStaffDrawerProps {
  open: boolean;
  onClose: () => void;
  onInvited: (result: { fullName: string; hireId: string }) => void;
  /** Pre-selects the home store when opened from a specific store page. */
  defaultOutletId?: string;
}

export function InviteStaffDrawer({
  open,
  onClose,
  onInvited,
  defaultOutletId,
}: InviteStaffDrawerProps) {
  const [options, setOptions] = React.useState<OnboardingOptions | null>(null);
  const [stores, setStores] = React.useState<HireableStore[]>([]);
  const [loadingRef, setLoadingRef] = React.useState(false);

  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [roleId, setRoleId] = React.useState("");
  const [outletId, setOutletId] = React.useState("");
  const [firstDay, setFirstDay] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [payIndex, setPayIndex] = React.useState(0);
  const [appKeys, setAppKeys] = React.useState<AppKey[]>(["STAFF_APP", "KDS"]);
  const [beforeShift, setBeforeShift] = React.useState<string[]>(
    BEFORE_SHIFT_ITEMS.map((item) => item.id),
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (defaultOutletId) {
      setOutletId(defaultOutletId);
    }
    if (options && stores.length > 0) return;

    setLoadingRef(true);
    Promise.all([StaffOnboardingApi.getOptions(), StaffOnboardingApi.listStores()])
      .then(([opts, storeRes]) => {
        setOptions(opts);
        setStores(storeRes.stores);
        if (!roleId && opts.roles.length > 0) {
          const defaultRole = opts.roles.find((r) => r.id === "barista") ?? opts.roles[0];
          setRoleId(defaultRole.id);
          setAppKeys(
            defaultRole.defaultAppKeys.length > 0
              ? (Array.from(new Set(["STAFF_APP", ...defaultRole.defaultAppKeys])) as AppKey[])
              : ["STAFF_APP"],
          );
        }
        if (defaultOutletId) {
          setOutletId(defaultOutletId);
        } else if (!outletId && storeRes.stores.length > 0) {
          setOutletId(storeRes.stores[0].id);
        }
      })
      .catch(() => {
        setErrorMsg("Could not load roles and stores. Please try again.");
      })
      .finally(() => setLoadingRef(false));
  }, [open, options, stores.length, roleId, outletId, defaultOutletId]);

  if (!open) return null;

  const selectedRole = options?.roles.find((r) => r.id === roleId) ?? null;

  const handleRoleChange = (nextRoleId: string) => {
    setRoleId(nextRoleId);
    const nextRole = options?.roles.find((r) => r.id === nextRoleId);
    if (nextRole) {
      setAppKeys(
        Array.from(new Set(["STAFF_APP", ...nextRole.defaultAppKeys])) as AppKey[],
      );
    }
  };

  const toggleAppKey = (key: AppKey) => {
    if (key === "STAFF_APP") return; // Staff app is always included for invited staff
    setAppKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const toggleBeforeShift = (id: string) => {
    setBeforeShift((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg("Enter the team member's full name.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      setErrorMsg("Enter a valid 10-digit mobile number.");
      return;
    }
    if (!roleId || !outletId) {
      setErrorMsg("Select a role and home store.");
      return;
    }

    const pay = PAY_PRESETS[payIndex] ?? PAY_PRESETS[0];
    setSubmitting(true);
    try {
      const res = await StaffOnboardingApi.quickInvite({
        fullName: fullName.trim(),
        phone: phone.trim(),
        roleId,
        outletId,
        firstDay,
        payType: pay.payType,
        payPaise: pay.payPaise,
        appKeys,
        beforeShift,
      });
      const invitedName = fullName.trim();
      setFullName("");
      setPhone("");
      onInvited({ fullName: invitedName, hireId: res.hireId });
    } catch (err) {
      const apiMsg =
        err instanceof ApiClientError
          ? (err.response as unknown as { message?: string })?.message
          : null;
      setErrorMsg(apiMsg || (err instanceof Error ? err.message : "Could not send invite."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-staff-title"
        className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 pt-6 pb-4">
          <div>
            <h2
              id="invite-staff-title"
              className="font-display text-[20px] font-extrabold leading-7 text-text"
            >
              Invite a team member
            </h2>
            <p className="mt-0.5 text-[13px] text-text-muted">
              They get an SMS to set up the staff app
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invite drawer"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary hover:bg-background-subtle hover:text-text cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-[10px] border border-error/30 bg-error-surface px-3.5 py-2.5 text-[12px] font-medium text-error"
              >
                {errorMsg}
              </div>
            )}

            {loadingRef ? (
              <div className="flex items-center gap-2 py-8 text-[13px] text-text-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading roles and stores…</span>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-full-name"
                      className="block text-[12px] font-bold text-text"
                    >
                      Full name
                    </label>
                    <input
                      id="invite-full-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Pooja Nair"
                      className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] text-text placeholder:text-gray-400 outline-none focus:border-focus"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-phone"
                      className="block text-[12px] font-bold text-text"
                    >
                      Phone
                    </label>
                    <input
                      id="invite-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98•••••214"
                      className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] text-text placeholder:text-gray-400 outline-none focus:border-focus tnum"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-role"
                      className="block text-[12px] font-bold text-text"
                    >
                      Role
                    </label>
                    <select
                      id="invite-role"
                      value={roleId}
                      onChange={(e) => handleRoleChange(e.target.value)}
                      className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-medium text-text outline-none focus:border-focus cursor-pointer"
                    >
                      {(options?.roles ?? []).map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-store"
                      className="block text-[12px] font-bold text-text"
                    >
                      Home store
                    </label>
                    <select
                      id="invite-store"
                      value={outletId}
                      onChange={(e) => setOutletId(e.target.value)}
                      className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-medium text-text outline-none focus:border-focus cursor-pointer"
                    >
                      {stores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-starts"
                      className="block text-[12px] font-bold text-text"
                    >
                      Starts
                    </label>
                    <input
                      id="invite-starts"
                      type="date"
                      value={firstDay}
                      onChange={(e) => setFirstDay(e.target.value)}
                      className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] text-text outline-none focus:border-focus tnum"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-pay"
                      className="block text-[12px] font-bold text-text"
                    >
                      Pay
                    </label>
                    <select
                      id="invite-pay"
                      value={payIndex}
                      onChange={(e) => setPayIndex(Number(e.target.value))}
                      className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-medium text-text outline-none focus:border-focus cursor-pointer"
                    >
                      {PAY_PRESETS.map((p, idx) => (
                        <option key={p.label} value={idx}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Gets access to */}
                <div className="space-y-2 pt-1">
                  <span className="block text-[12px] font-bold text-text">
                    Gets access to
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {ACCESS_CHIPS.map((chip) => {
                      const active = appKeys.includes(chip.key);
                      return (
                        <button
                          key={chip.key}
                          type="button"
                          onClick={() => toggleAppKey(chip.key)}
                          className={cn(
                            "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors cursor-pointer",
                            active
                              ? "border-surface-inverse bg-surface-inverse text-white"
                              : "border-border-input bg-white text-text hover:bg-background-subtle",
                          )}
                        >
                          {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                          <span>{chip.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-text-muted">
                    From the {selectedRole?.name ?? "selected"} role. Change roles under Roles.
                  </p>
                </div>

                {/* Before the first shift */}
                <div className="space-y-2.5 pt-1">
                  <span className="block text-[12px] font-bold text-text">
                    Before the first shift
                  </span>
                  <div className="space-y-2.5">
                    {BEFORE_SHIFT_ITEMS.map((item) => {
                      const checked = beforeShift.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className="flex items-center gap-2.5 text-[13px] text-text cursor-pointer select-none"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => toggleBeforeShift(item.id)}
                          />
                          <span>{item.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center gap-3 border-t border-border px-6 py-4 bg-white">
            <Button
              type="button"
              variant="workspace"
              onClick={onClose}
              className="flex-1 h-10"
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="default"
              className="flex-1 h-10 gap-2"
              disabled={submitting || loadingRef}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>{submitting ? "Sending…" : "Send invite"}</span>
            </Button>
          </div>
        </form>
      </aside>
    </div>
  );
}
