"use client";

import * as React from "react";
import { Plus, Ticket } from "lucide-react";
import type { CustomerCouponItem } from "@/types/customers";
import { cn } from "@/lib/utils/cn";

interface CustomerCouponsCardProps {
  coupons?: CustomerCouponItem[];
  onIssueCoupon: () => void;
}

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: "Active", cls: "bg-[#E3F4EA] text-[#1F7A4D]" },
  SCHEDULED: { label: "Scheduled", cls: "bg-[#EEF4FF] text-[#1C3A66]" },
  PAUSED: { label: "Paused", cls: "bg-[#FDF3DF] text-[#945D0A]" },
  EXHAUSTED: { label: "Redeemed", cls: "bg-[#F5F7FA] text-[#55647A]" },
  EXPIRED: { label: "Expired", cls: "bg-[#FCE8E6] text-[#C0352B]" },
  ARCHIVED: { label: "Archived", cls: "bg-[#F5F7FA] text-[#7F8CA0]" },
};

function formatShortDate(iso: string | null): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

export function CustomerCouponsCard({ coupons = [], onIssueCoupon }: CustomerCouponsCardProps) {
  return (
    <div className="bg-white rounded-[16px] border border-[#DCE2EA] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#DCE2EA] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-label text-[#0F2340]">Issued coupons</h3>
          {coupons.length > 0 && (
            <span className="h-5 min-w-[20px] px-1.5 rounded-[4px] bg-[#F5F7FA] text-[#55647A] text-[11px] font-bold tnum inline-flex items-center justify-center">
              {coupons.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onIssueCoupon}
          className="h-7 px-2.5 rounded-[10px] border border-[#DCE2EA] bg-white hover:bg-[#F5F7FA] text-[12px] font-bold text-[#1C3A66] inline-flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Issue
        </button>
      </div>

      {coupons.length === 0 ? (
        <div className="px-5 py-6 flex flex-col items-center text-center gap-2">
          <div className="h-9 w-9 rounded-[12px] bg-[#F5F7FA] text-[#7F8CA0] flex items-center justify-center">
            <Ticket className="w-4 h-4" />
          </div>
          <p className="text-[13px] text-[#55647A]">No personal coupons issued yet</p>
        </div>
      ) : (
        <div className="divide-y divide-[#DCE2EA]">
          {coupons.map((c) => {
            const badge = STATUS_STYLE[c.status] ?? STATUS_STYLE.ACTIVE;
            const until = formatShortDate(c.endsAt);
            const usageText =
              c.maxRedemptions != null
                ? `${c.customerRedemptions}/${c.maxRedemptions} used`
                : `${c.customerRedemptions} used`;

            return (
              <div key={c.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#F5F7FA] border border-[#DCE2EA] text-[12px] font-archivo font-extrabold tracking-[0.4px] text-[#0F2340]">
                      {c.code}
                    </span>
                    <span
                      className={cn(
                        "h-5 px-2 rounded-[4px] text-[11px] font-bold inline-flex items-center",
                        badge.cls,
                      )}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-[13px] font-bold text-[#0F2340] truncate">{c.title}</p>
                  <p className="text-[12px] text-[#55647A]">
                    {c.offerText} · {c.redemptionMode === "AUTO" ? "Auto-apply" : "Code entry"}
                    {until ? ` · till ${until}` : ""}
                  </p>
                </div>
                <span className="text-[12px] font-bold tnum text-[#3F4B5E] shrink-0 pt-0.5">
                  {usageText}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
