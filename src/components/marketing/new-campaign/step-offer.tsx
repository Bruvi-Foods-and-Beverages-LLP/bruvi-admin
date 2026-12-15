"use client";

import React from "react";
import Link from "next/link";
import { ChevronDown, ExternalLink } from "lucide-react";
import { RbacGuard } from "@/components/auth/rbac-guard";
import { COUPON_EDIT_ROLES } from "@/lib/api/coupons";
import { cn } from "@/lib/utils/cn";
import type { MarketingOptionsResponse } from "@/lib/api/marketing";
import type { NewCampaignDraft, OfferMode } from "./types";

interface StepOfferProps {
  draft: NewCampaignDraft;
  onChange: (patch: Partial<NewCampaignDraft>) => void;
  options: MarketingOptionsResponse | null;
}

const inputCls =
  "h-9 px-3 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] font-sans text-[#0f2340] placeholder:text-[#7f8ca0] outline-none focus:border-[#1c3a66] w-full";
const selectCls =
  "h-9 pl-3 pr-9 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] font-sans text-[#0f2340] outline-none focus:border-[#1c3a66] w-full appearance-none cursor-pointer";

export function StepOffer({ draft, onChange, options }: StepOfferProps) {
  const coupons = options?.coupons ?? [];
  const selectedCoupon = coupons.find((c) => c.id === draft.couponId);

  const offerTypes: { id: OfferMode; title: string; subtitle: string }[] = [
    { id: "none", title: "No offer", subtitle: "Message only" },
    { id: "coupon", title: "Coupon code", subtitle: "Discount on the order" },
  ];

  return (
    <div className="w-full flex flex-col lg:flex-row items-start gap-4">
      {/* Left 720px column */}
      <div className="w-full lg:w-[720px] shrink-0 flex flex-col gap-4">
        {/* 4-column Offer selector (Figma A082.3: 4x161x124px cards) */}
        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-4">
          <div>
            <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
              Offer
            </h2>
            <p className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
              Optional. Customers see the code in their app inbox and can copy it.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {offerTypes.map((o) => {
              const selected = draft.offerMode === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      offerMode: o.id,
                      couponId: o.id === "none" ? "" : draft.couponId,
                    })
                  }
                  className={cn(
                    "text-left rounded-[16px] border p-[18px] min-h-[124px] flex flex-col gap-2 transition-colors cursor-pointer",
                    selected
                      ? "bg-[#e8f5fd] border-[#1c3a66]"
                      : "bg-white border-[#dce2ea] hover:border-[#bcc6d3]",
                  )}
                >
                  <span className="font-sans text-[14px] leading-[20px] font-extrabold text-[#0f2340]">
                    {o.title}
                  </span>
                  <span className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                    {o.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Offer rules card */}
        {draft.offerMode !== "none" && (
          <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
                Offer rules
              </h2>
              <RbacGuard roles={COUPON_EDIT_ROLES}>
                <Link
                  href="/marketing/coupons/new"
                  target="_blank"
                  className="text-[13px] font-bold text-[#1c3a66] hover:underline inline-flex items-center gap-1"
                >
                  Create coupon
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </RbacGuard>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-label text-[#0f2340]">Linked coupon</label>
                <div className="relative">
                  <select
                    value={draft.couponId}
                    onChange={(e) => onChange({ couponId: e.target.value })}
                    className={selectCls}
                  >
                    <option value="">Select an active coupon</option>
                    {coupons.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {c.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#3f4b5e] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-label text-[#0f2340]">Planned budget (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.budget}
                  onChange={(e) => onChange({ budget: e.target.value })}
                  placeholder="e.g. 50000"
                  className={inputCls}
                />
                <span className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                  For your planning only. To stop a coupon at an amount, set the budget on the coupon.
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right 400px column */}
      <div className="w-full lg:w-[400px] shrink-0 flex flex-col gap-4">
        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-3">
          <div>
            <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
              Cost forecast
            </h3>
            <p className="text-[12px] font-medium text-[#3f4b5e]">
              Based on {draft.audienceCount.toLocaleString("en-IN")} audience members
            </p>
          </div>
          <div className="divide-y divide-[#f0f2f5] text-[14px]">
            <div className="py-2 flex justify-between">
              <span className="text-[#3f4b5e]">Planned budget</span>
              <span className="font-bold text-[#0f2340] tnum">
                {draft.budget ? `₹${Number(draft.budget).toLocaleString("en-IN")}` : "None"}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-[#3f4b5e]">Push + In-app cost</span>
              <span className="font-bold text-[#0f2340]">₹0 (free)</span>
            </div>
          </div>
        </div>

        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-2">
          <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
            Shown to customers
          </h3>
          <div className="rounded-[12px] bg-[#f5f7fa] border border-[#dce2ea] p-3.5">
            <p className="text-label text-[#0f2340]">
              {selectedCoupon
                ? `${selectedCoupon.code} · ${selectedCoupon.title}`
                : draft.offerMode === "none"
                  ? "Message-only campaign"
                  : "No coupon selected yet"}
            </p>
            <p className="text-[12px] font-medium text-[#3f4b5e] mt-0.5">
              {draft.budget
                ? `Planned budget ₹${Number(draft.budget).toLocaleString("en-IN")}`
                : "No planned budget"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
