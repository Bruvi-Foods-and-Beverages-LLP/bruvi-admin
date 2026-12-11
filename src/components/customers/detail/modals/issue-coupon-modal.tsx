"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Search, Ticket, UserCheck, X } from "lucide-react";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { ActionStatusModal, type ActionStatusType } from "@/components/feedback/action-status-modal";
import {
  CouponsApi,
  EMPTY_COUPON,
  type CouponChannel,
  type CouponInput,
  type CouponOptions,
  type CouponServiceType,
} from "@/lib/api/coupons";
import type { CustomerEntity } from "@/types/customers";
import { cn } from "@/lib/utils/cn";

interface IssueCouponModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerEntity;
  onSuccess?: () => void;
}

const DAYS: { id: number; label: string }[] = [
  { id: 1, label: "Mon" },
  { id: 2, label: "Tue" },
  { id: 3, label: "Wed" },
  { id: 4, label: "Thu" },
  { id: 5, label: "Fri" },
  { id: 6, label: "Sat" },
  { id: 0, label: "Sun" },
];

const CHANNELS: { id: CouponChannel; label: string }[] = [
  { id: "APP", label: "App" },
  { id: "KIOSK", label: "Kiosk" },
  { id: "COUNTER", label: "Counter" },
  { id: "QR", label: "Dine-in QR" },
];

const SERVICES: { id: CouponServiceType; label: string }[] = [
  { id: "PICKUP", label: "Pickup" },
  { id: "DINE_IN", label: "Dine-in" },
  { id: "DELIVERY", label: "Delivery" },
];

function toNum(v: string): number | null {
  const n = Number(v.replace(/[^\d.]/g, ""));
  return v.trim() === "" || Number.isNaN(n) ? null : n;
}

function buildInitialCoupon(customer: CustomerEntity): CouponInput {
  const shortCode = customer.code.replace(/[^A-Z0-9]/gi, "").slice(-4).toUpperCase() || "VIP";
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return {
    ...EMPTY_COUPON,
    code: `BRUVI${shortCode}${suffix}`.slice(0, 16),
    title: `Personal offer for ${customer.name}`,
    description: "",
    offerType: "PERCENT",
    percentOff: 20,
    amountOff: 100,
    perCustomerLimit: 1,
    perCustomerPeriod: "LIFETIME",
    maxRedemptions: 1,
    targetCustomerId: customer.id,
  };
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-[2px] p-[3px] rounded-[12px] bg-[#F5F7FA] border border-[#DCE2EA]">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={cn(
            "h-8 px-3 rounded-[10px] text-[13px] leading-5 font-bold font-sans transition-colors cursor-pointer",
            value === o.id
              ? "bg-white text-[#0F2340] shadow-[0_1px_2px_rgba(15,35,64,0.06),0_2px_8px_rgba(15,35,64,0.06)]"
              : "text-[#3F4B5E] hover:text-[#0F2340]",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function CheckItem({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="inline-flex items-center gap-2 h-8 pr-2 cursor-pointer font-sans"
    >
      <span
        className={cn(
          "h-[18px] w-[18px] rounded-[4px] border-[1.5px] flex items-center justify-center transition-colors shrink-0",
          checked ? "bg-[#1C3A66] border-[#1C3A66]" : "bg-white border-[#7F8CA0]",
        )}
      >
        {checked && <Check className="h-3 w-3 text-white stroke-[3]" />}
      </span>
      <span className={cn("text-[13px] leading-5", checked ? "font-bold text-[#0F2340]" : "text-[#3F4B5E]")}>
        {label}
      </span>
    </button>
  );
}

const inputCls =
  "h-9 px-3 rounded-[12px] border border-[#BCC6D3] bg-white text-[14px] font-sans text-[#0F2340] placeholder:text-[#7F8CA0] outline-none focus:border-[#1C3A66]";
const pillCls =
  "h-9 px-3 rounded-[12px] border border-[#BCC6D3] bg-white inline-flex items-center gap-2 text-[13px] font-sans text-[#0F2340]";
const numCls =
  "bg-transparent outline-none font-bold tnum text-[#0F2340] text-[14px] placeholder:text-[#7F8CA0] placeholder:font-normal";

export function IssueCouponModal({ isOpen, onClose, customer, onSuccess }: IssueCouponModalProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [form, setForm] = React.useState<CouponInput>(() => buildInitialCoupon(customer));
  const [options, setOptions] = React.useState<CouponOptions | null>(null);
  const [scopeOpen, setScopeOpen] = React.useState(false);
  const [scopeQuery, setScopeQuery] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [statusModal, setStatusModal] = React.useState<{
    open: boolean;
    status: ActionStatusType;
    title: string;
    message: string;
  }>({
    open: false,
    status: "idle",
    title: "",
    message: "",
  });

  const scopeRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    setForm(buildInitialCoupon(customer));
    let cancelled = false;
    CouponsApi.options()
      .then((res) => {
        if (!cancelled) setOptions(res);
      })
      .catch(() => {
        if (!cancelled) setOptions(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, customer]);

  React.useEffect(() => {
    if (!scopeOpen) return;
    const close = (e: MouseEvent) => {
      if (scopeRef.current && !scopeRef.current.contains(e.target as Node)) setScopeOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [scopeOpen]);

  const set = <K extends keyof CouponInput>(key: K, value: CouponInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const toggleId = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const cats = options?.categories ?? [];
  const prods = options?.products ?? [];
  let scopeLabel = "All items";
  if (form.scope.type === "CATEGORY") {
    const picked = cats.filter((c) => form.scope.categoryIds.includes(c.id));
    scopeLabel = picked.length === 1 ? picked[0].name : `${picked.length} categories`;
  } else if (form.scope.type === "PRODUCTS") {
    const picked = prods.filter((p) => form.scope.productIds.includes(p.id));
    scopeLabel = picked.length === 1 ? picked[0].name : `${picked.length} items`;
  }
  const filteredProducts = prods.filter((p) =>
    p.name.toLowerCase().includes(scopeQuery.toLowerCase()),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[A-Z0-9]{3,32}$/.test(form.code)) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Invalid coupon code",
        message: "Coupon code must be 3–32 uppercase letters or digits.",
      });
      return;
    }
    if (!form.title.trim()) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Title required",
        message: "Enter a customer-facing title for this coupon.",
      });
      return;
    }
    if (form.scope.type === "CATEGORY" && form.scope.categoryIds.length === 0) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Select a category",
        message: "Pick at least one category or switch scope to All items.",
      });
      return;
    }
    if (form.scope.type === "PRODUCTS" && form.scope.productIds.length === 0) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Select an item",
        message: "Pick at least one product or switch scope to All items.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await CouponsApi.create({
        ...form,
        targetCustomerId: customer.id,
        perCustomerLimit: form.perCustomerLimit ?? 1,
        maxRedemptions: form.maxRedemptions ?? 1,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["customer", customer.id] }),
        queryClient.invalidateQueries({ queryKey: ["coupons"] }),
      ]);
      onSuccess?.();
      router.refresh();
      onClose();
      setStatusModal({
        open: true,
        status: "success",
        title: "Coupon issued",
        message: `${form.code} is now active and bound exclusively to ${customer.name}.`,
      });
    } catch (err) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Failed to issue coupon",
        message: err instanceof Error ? err.message : "Unable to create customer coupon.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <SlideOverDrawer
        open={isOpen}
        onClose={onClose}
        title={`Issue coupon · ${customer.name}`}
        subtitle="Creates a Marketing coupon bound exclusively to this customer"
        widthClassName="max-w-[540px]"
        onSubmit={handleSubmit}
        footer={
          <>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 px-4 rounded-[12px] border border-[#DCE2EA] bg-white text-[13px] font-bold text-[#0F2340] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-4 rounded-[12px] bg-[#1C3A66] text-[13px] font-bold text-white hover:bg-[#152D4F] transition-colors inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Ticket className="w-4 h-4" />
              {isSubmitting ? "Issuing..." : "Issue coupon"}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Customer Binding Banner */}
          <div className="rounded-[12px] border border-[#DCE2EA] bg-[#F5F7FA] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-[10px] bg-[#1C3A66] text-white flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#0F2340] truncate">
                  Single-customer lock · {customer.name}
                </p>
                <p className="text-[12px] text-[#55647A] truncate">
                  {customer.code} · Only this account can view or redeem this coupon
                </p>
              </div>
            </div>
            <span className="h-6 px-2 rounded-[4px] bg-[#E3F4EA] text-[#1F7A4D] text-[11px] font-bold inline-flex items-center shrink-0">
              1:1 Bound
            </span>
          </div>

          {/* Code & Title */}
          <section className="space-y-3 border-b border-[#DCE2EA] pb-5">
            <div className="flex items-center justify-between">
              <span className="text-label text-[#0F2340]">Code &amp; Details</span>
              <span className="text-[12px] text-[#55647A]">What customer sees</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5">
                <label className="block text-caption-bold text-[#55647A] uppercase tracking-[0.4px] mb-1">
                  Code
                </label>
                <input
                  value={form.code}
                  onChange={(e) =>
                    set(
                      "code",
                      e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 32),
                    )
                  }
                  placeholder="BRUVIVIP20"
                  className={cn(inputCls, "w-full font-archivo font-extrabold tracking-[0.4px]")}
                />
              </div>
              <div className="sm:col-span-7">
                <label className="block text-caption-bold text-[#55647A] uppercase tracking-[0.4px] mb-1">
                  Title
                </label>
                <input
                  value={form.title}
                  onChange={(e) => set("title", e.target.value.slice(0, 64))}
                  placeholder="Title customers see"
                  className={cn(inputCls, "w-full")}
                />
              </div>
            </div>
            <div>
              <label className="block text-caption-bold text-[#55647A] uppercase tracking-[0.4px] mb-1">
                Subtitle / Reason
              </label>
              <input
                value={form.description}
                onChange={(e) => set("description", e.target.value.slice(0, 160))}
                placeholder="e.g. Service recovery for delayed order"
                className={cn(inputCls, "w-full")}
              />
            </div>
          </section>

          {/* Offer */}
          <section className="space-y-3 border-b border-[#DCE2EA] pb-5">
            <div className="flex items-center justify-between">
              <span className="text-label text-[#0F2340]">Offer</span>
              <span className="text-[12px] text-[#55647A]">Discount &amp; item scope</span>
            </div>
            <Segmented
              value={form.offerType}
              options={[
                { id: "PERCENT", label: "% off" },
                { id: "FLAT", label: "₹ off" },
                { id: "BOGO", label: "BOGO" },
                { id: "FREE_ITEM", label: "Free item" },
              ]}
              onChange={(offerType) =>
                setForm((prev) => ({
                  ...prev,
                  offerType,
                  percentOff: offerType === "PERCENT" ? prev.percentOff ?? 20 : prev.percentOff,
                  amountOff: offerType === "FLAT" ? prev.amountOff ?? 100 : prev.amountOff,
                }))
              }
            />
            <div className="flex flex-wrap items-center gap-2">
              {form.offerType === "PERCENT" && (
                <label className={pillCls}>
                  <input
                    className={cn(numCls, "w-10 text-right")}
                    value={form.percentOff ?? ""}
                    onChange={(e) => set("percentOff", toNum(e.target.value))}
                  />
                  <span className="text-[#3F4B5E]">% off</span>
                </label>
              )}
              {form.offerType === "FLAT" && (
                <label className={pillCls}>
                  <span className="text-[#3F4B5E]">₹</span>
                  <input
                    className={cn(numCls, "w-14")}
                    value={form.amountOff ?? ""}
                    onChange={(e) => set("amountOff", toNum(e.target.value))}
                  />
                  <span className="text-[#3F4B5E]">off</span>
                </label>
              )}

              {/* Scope Picker */}
              <div className="relative" ref={scopeRef}>
                <button
                  type="button"
                  onClick={() => setScopeOpen((o) => !o)}
                  className={cn(
                    "h-9 px-3 rounded-[12px] border inline-flex items-center gap-2 text-[13px] font-bold font-sans cursor-pointer",
                    form.scope.type !== "ALL"
                      ? "bg-[#EBF1DE] border-[#566F2C] text-[#566F2C]"
                      : "bg-white border-[#BCC6D3] text-[#0F2340]",
                  )}
                >
                  <span>on {scopeLabel}</span>
                  <ChevronDown className="h-4 w-4" />
                </button>
                {scopeOpen && (
                  <div className="absolute left-0 z-30 mt-2 w-[320px] max-h-[320px] overflow-hidden flex flex-col rounded-[16px] bg-white border border-[#DCE2EA] shadow-[0_8px_24px_rgba(15,35,64,0.12)]">
                    <div className="p-2.5 border-b border-[#DCE2EA]">
                      <Segmented
                        value={form.scope.type}
                        options={[
                          { id: "ALL", label: "All items" },
                          { id: "CATEGORY", label: "Categories" },
                          { id: "PRODUCTS", label: "Items" },
                        ]}
                        onChange={(type) => set("scope", { ...form.scope, type })}
                      />
                    </div>
                    <div className="overflow-y-auto p-2">
                      {form.scope.type === "ALL" && (
                        <p className="p-2 text-[13px] text-[#3F4B5E]">
                          Applies to the entire order.
                        </p>
                      )}
                      {form.scope.type === "CATEGORY" &&
                        cats.map((c) => (
                          <div key={c.id} className="block">
                            <CheckItem
                              checked={form.scope.categoryIds.includes(c.id)}
                              label={`${c.name} · ${c.productCount}`}
                              onToggle={() =>
                                set("scope", {
                                  ...form.scope,
                                  categoryIds: toggleId(form.scope.categoryIds, c.id),
                                })
                              }
                            />
                          </div>
                        ))}
                      {form.scope.type === "PRODUCTS" && (
                        <>
                          <div className="relative m-1 mb-2">
                            <Search className="h-4 w-4 text-[#7F8CA0] absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              value={scopeQuery}
                              onChange={(e) => setScopeQuery(e.target.value)}
                              placeholder="Search items"
                              className={cn(inputCls, "w-full pl-9")}
                            />
                          </div>
                          {filteredProducts.map((p) => (
                            <div key={p.id} className="block">
                              <CheckItem
                                checked={form.scope.productIds.includes(p.id)}
                                label={p.name}
                                onToggle={() =>
                                  set("scope", {
                                    ...form.scope,
                                    productIds: toggleId(form.scope.productIds, p.id),
                                  })
                                }
                              />
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <label className={pillCls}>
                <span className="text-[#3F4B5E]">Min order ₹</span>
                <input
                  className={cn(numCls, "w-14")}
                  value={form.minOrder || ""}
                  placeholder="0"
                  onChange={(e) => set("minOrder", toNum(e.target.value) ?? 0)}
                />
              </label>

              {form.offerType !== "FLAT" && (
                <label className={pillCls}>
                  <span className="text-[#3F4B5E]">Max cap ₹</span>
                  <input
                    className={cn(numCls, "w-14")}
                    value={form.maxDiscount ?? ""}
                    placeholder="none"
                    onChange={(e) => set("maxDiscount", toNum(e.target.value))}
                  />
                </label>
              )}
            </div>
          </section>

          {/* Validity */}
          <section className="space-y-3 border-b border-[#DCE2EA] pb-5">
            <div className="flex items-center justify-between">
              <span className="text-label text-[#0F2340]">Validity</span>
              <span className="text-[12px] text-[#55647A]">Store local time (IST)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => {
                const all = form.validDays.length === 0;
                const on = all || form.validDays.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      const current = all ? DAYS.map((x) => x.id) : form.validDays;
                      const next = current.includes(d.id)
                        ? current.filter((x) => x !== d.id)
                        : [...current, d.id];
                      set("validDays", next.length === 7 ? [] : next);
                    }}
                    className={cn(
                      "h-8 min-w-[40px] px-2 rounded-[10px] border text-[12px] font-bold cursor-pointer transition-colors",
                      on
                        ? "bg-[#1C3A66] border-[#1C3A66] text-white"
                        : "bg-white border-[#BCC6D3] text-[#3F4B5E] font-medium",
                    )}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {form.window ? (
                <span className={cn(pillCls, "border-[1.5px] border-[#7F8CA0] font-bold")}>
                  <input
                    type="time"
                    value={form.window.start}
                    onChange={(e) => set("window", { ...form.window!, start: e.target.value })}
                    className="bg-transparent outline-none font-bold tnum"
                  />
                  <span>–</span>
                  <input
                    type="time"
                    value={form.window.end}
                    onChange={(e) => set("window", { ...form.window!, end: e.target.value })}
                    className="bg-transparent outline-none font-bold tnum"
                  />
                  <button
                    type="button"
                    aria-label="Clear time window"
                    onClick={() => set("window", null)}
                    className="text-[#7F8CA0] hover:text-[#0F2340]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => set("window", { start: "14:00", end: "17:00" })}
                  className={cn(pillCls, "font-bold cursor-pointer hover:border-[#7F8CA0]")}
                >
                  All day · add time window
                </button>
              )}
              <label className={pillCls}>
                <span className="text-[#3F4B5E]">From</span>
                <input
                  type="date"
                  value={form.startsAt ? form.startsAt.slice(0, 10) : ""}
                  onChange={(e) =>
                    set(
                      "startsAt",
                      e.target.value ? new Date(`${e.target.value}T00:00:00+05:30`).toISOString() : null,
                    )
                  }
                  className="bg-transparent outline-none font-bold"
                />
              </label>
              <label className={pillCls}>
                <span className="text-[#3F4B5E]">Until</span>
                <input
                  type="date"
                  value={form.endsAt ? form.endsAt.slice(0, 10) : ""}
                  onChange={(e) =>
                    set(
                      "endsAt",
                      e.target.value ? new Date(`${e.target.value}T23:59:59+05:30`).toISOString() : null,
                    )
                  }
                  className="bg-transparent outline-none font-bold"
                />
              </label>
            </div>
          </section>

          {/* Channels & Service Types */}
          <section className="space-y-2.5 border-b border-[#DCE2EA] pb-5">
            <div className="flex items-center justify-between">
              <span className="text-label text-[#0F2340]">Channels &amp; Order types</span>
              <span className="text-[12px] text-[#55647A]">Where it works</span>
            </div>
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              {CHANNELS.map((c) => (
                <CheckItem
                  key={c.id}
                  checked={form.channels.includes(c.id)}
                  label={c.label}
                  onToggle={() => {
                    const next = toggleId(form.channels, c.id) as CouponChannel[];
                    if (next.length) set("channels", next);
                  }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              {SERVICES.map((s) => (
                <CheckItem
                  key={s.id}
                  checked={form.serviceTypes.includes(s.id)}
                  label={s.label}
                  onToggle={() => {
                    const next = toggleId(form.serviceTypes, s.id) as CouponServiceType[];
                    if (next.length) set("serviceTypes", next);
                  }}
                />
              ))}
            </div>
          </section>

          {/* Redemption, Limits & Stacking */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-label text-[#0F2340]">Redemption &amp; Limits</span>
              <span className="text-[12px] text-[#55647A]">Single-customer usage</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Segmented
                value={form.redemptionMode}
                options={[
                  { id: "CODE", label: "Code entry" },
                  { id: "AUTO", label: "Auto-apply" },
                ]}
                onChange={(m) => set("redemptionMode", m)}
              />
              <label className={pillCls}>
                <span className="text-[#3F4B5E]">Uses allowed</span>
                <input
                  className={cn(numCls, "w-10 text-center")}
                  value={form.maxRedemptions ?? ""}
                  placeholder="1"
                  onChange={(e) => {
                    const n = toNum(e.target.value);
                    setForm((prev) => ({
                      ...prev,
                      maxRedemptions: n,
                      perCustomerLimit: n,
                    }));
                  }}
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] text-[#3F4B5E]">Allowed with:</span>
              {(
                [
                  ["stackWithLoyalty", "Loyalty points earn"],
                  ["stackWithClub", "BRUVI Club"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => set(key, !form[key])}
                  className={cn(
                    "h-7 px-2.5 rounded-[4px] text-[12px] font-bold cursor-pointer transition-colors",
                    form[key]
                      ? "bg-[#E3F4EA] text-[#1F7A4D]"
                      : "bg-[#F5F7FA] text-[#7F8CA0] line-through",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>
        </div>
      </SlideOverDrawer>

      <ActionStatusModal
        isOpen={statusModal.open}
        status={statusModal.status}
        title={statusModal.title}
        description={statusModal.message}
        onClose={() => setStatusModal((s) => ({ ...s, open: false }))}
      />
    </>
  );
}
