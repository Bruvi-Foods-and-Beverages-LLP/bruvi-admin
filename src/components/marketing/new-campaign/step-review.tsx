"use client";

import React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { CampaignStep } from "@/components/marketing/detail/campaign-progress-stepper";
import type { MarketingOptionsResponse } from "@/lib/api/marketing";
import { GOAL_OPTIONS, type NewCampaignDraft } from "./types";

interface StepReviewProps {
  draft: NewCampaignDraft;
  onChange: (patch: Partial<NewCampaignDraft>) => void;
  onJumpToStep: (step: CampaignStep) => void;
  options: MarketingOptionsResponse | null;
}

function SummaryCard({
  title,
  step,
  rows,
  onJumpToStep,
}: {
  title: string;
  step: CampaignStep;
  rows: [string, string][];
  onJumpToStep: (step: CampaignStep) => void;
}) {
  return (
    <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-2">
      <div className="h-9 flex items-center justify-between gap-3">
        <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
          {title}
        </h3>
        <button
          type="button"
          onClick={() => onJumpToStep(step)}
          className="h-9 px-2 rounded-[12px] text-[14px] font-bold text-[#1c3a66] hover:bg-[#f5f7fa] cursor-pointer"
        >
          Edit
        </button>
      </div>
      <div className="divide-y divide-[#f0f2f5]">
        {rows.map(([k, v]) => (
          <div key={k} className="min-h-[36px] py-2 flex items-center justify-between gap-3 text-[14px]">
            <span className="text-[#3f4b5e] shrink-0">{k}</span>
            <span className="font-bold text-[#0f2340] text-right truncate">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StepReview({ draft, onChange, onJumpToStep, options }: StepReviewProps) {
  const goal = GOAL_OPTIONS.find((g) => g.id === draft.goal);
  const coupon = options?.coupons.find((c) => c.id === draft.couponId);

  const checks = [
    {
      ok: !!draft.name.trim(),
      label: "Campaign name configured",
      sub: draft.name || "Missing campaign name",
    },
    {
      ok: !!(draft.title.trim() && draft.body.trim()),
      label: "Message title & body ready",
      sub: draft.title ? `Title: ${draft.title}` : "Add notification title and body in Step 3",
    },
    {
      ok: draft.channels.length > 0,
      label: `Channels selected (${draft.channels.join(", ")})`,
      sub: "Each customer gets it once",
    },
    {
      ok: draft.scheduleMode !== "schedule" || !!draft.startDate,
      label:
        draft.scheduleMode === "now"
          ? "Immediate launch selected"
          : draft.scheduleMode === "always_on"
            ? "Always-on mode selected"
            : `Scheduled for ${draft.startDate || "—"} ${draft.startTime}`,
      sub: `Cooldown: ${draft.frequencyCapHours}h`,
    },
  ];

  return (
    <div className="w-full flex flex-col lg:flex-row items-start gap-4">
      {/* Left 720px column */}
      <div className="w-full lg:w-[720px] shrink-0 flex flex-col gap-4">
        <SummaryCard
          title="Goal & channels"
          step="goal"
          onJumpToStep={onJumpToStep}
          rows={[
            ["Goal", `${goal?.title ?? "Campaign"} · ${draft.successMetric}`],
            ["Channels", draft.channels.join(" · ")],
            ["Owner", draft.owner],
          ]}
        />
        <SummaryCard
          title="Audience"
          step="audience"
          onJumpToStep={onJumpToStep}
          rows={[
            ["Segment", `${draft.audienceLabel} · ${draft.audienceCount.toLocaleString("en-IN")}`],
            ["Holdout", draft.holdoutPct > 0 ? `${draft.holdoutPct}%` : "None"],
            [
              "Left out",
              [
                draft.excludeStaff && "Staff",
                draft.excludeRecentBuyers && "Bought in 7 days",
                draft.excludeActiveCampaigns && "Other running campaigns",
              ].filter(Boolean).join(" · ") || "Nobody",
            ],
            ["Frequency cap", `${draft.frequencyCapHours}h cooldown`],
          ]}
        />
        <SummaryCard
          title="Message"
          step="message"
          onJumpToStep={onJumpToStep}
          rows={[
            ["Push title", draft.title || "—"],
            ["Message body", draft.body || "—"],
            ["Deep link", draft.deepLink || "—"],
          ]}
        />
        <SummaryCard
          title="Offer & schedule"
          step="schedule"
          onJumpToStep={onJumpToStep}
          rows={[
            ["Offer", coupon ? `${coupon.code} · ${coupon.title}` : "No coupon attached"],
            ["Planned budget", draft.budget ? `₹${Number(draft.budget).toLocaleString("en-IN")}` : "None"],
            [
              "Timing",
              draft.scheduleMode === "now"
                ? "Send immediately"
                : draft.scheduleMode === "always_on"
                  ? "Always-on"
                  : `${draft.startDate} ${draft.startTime}${draft.endDate ? ` – ${draft.endDate}` : ""}`,
            ],
          ]}
        />
      </div>

      {/* Right 400px column */}
      <div className="w-full lg:w-[400px] shrink-0 flex flex-col gap-4">
        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-4">
          <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
            Checks
          </h3>
          <div className="space-y-3">
            {checks.map((c, idx) => (
              <div key={idx} className="flex items-start gap-2.5">
                {c.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-[#1f7a4d] mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#9a5b00] mt-0.5 shrink-0" />
                )}
                <div>
                  <p className="text-label text-[#0f2340]">{c.label}</p>
                  <p className="text-[12px] font-medium text-[#3f4b5e]">{c.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-3">
          <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
            Campaign note
          </h3>
          <textarea
            rows={3}
            value={draft.notes}
            onChange={(e) => onChange({ notes: e.target.value })}
            placeholder="Optional audit note for operations & marketing team..."
            className="w-full p-3 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] text-[#0f2340] placeholder:text-[#7f8ca0] outline-none focus:border-[#1c3a66] resize-none"
          />
        </div>
      </div>
    </div>
  );
}
