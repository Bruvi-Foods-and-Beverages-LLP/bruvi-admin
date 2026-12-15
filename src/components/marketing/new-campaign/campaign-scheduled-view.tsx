"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Check, CheckCircle2 } from "lucide-react";
import type { MarketingCampaignDetail } from "@/lib/api/marketing";

interface CampaignScheduledViewProps {
  campaign: MarketingCampaignDetail;
}

export function CampaignScheduledView({ campaign }: CampaignScheduledViewProps) {
  // An active always-on campaign is SCHEDULED for its next check; startedAt says it has run
  const isSending = campaign.status === "SENDING";
  const failed = campaign.status === "FAILED";
  const isSent = campaign.status === "SENT" || (campaign.isAlwaysOn && campaign.status === "SCHEDULED" && !!campaign.startedAt);
  const launched = isSent || isSending || failed;

  const timelineSteps = [
    {
      done: true,
      title: launched ? "Approved and launched" : "Approved and scheduled",
      sub: `${campaign.code} · saved to database`,
    },
    {
      done: isSent,
      title: "Audience evaluated",
      sub: `${campaign.metrics.targeted.toLocaleString("en-IN")} customers in ${campaign.audienceLabel}`,
    },
    {
      done: isSent,
      title: `Dispatch · ${campaign.channels.join(" + ")}`,
      sub: isSent
        ? `${campaign.metrics.sent.toLocaleString("en-IN")} customers reached`
        : isSending
          ? `Sending now · ${campaign.metrics.sent.toLocaleString("en-IN")} reached so far`
          : failed
            ? "Did not go out"
            : "Queued for scheduled start time",
    },
    {
      done: false,
      title: "Attribution tracking",
      sub: "7-day last-touch revenue and coupon redemptions",
    },
  ];

  return (
    <div className="w-full flex flex-col gap-6 pb-12 font-manrope">
      {/* Header (1136x115) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div>
          <div className="text-[14px] text-[#3f4b5e]">
            <Link href="/marketing" className="hover:underline">
              Marketing
            </Link>{" "}
            / Campaigns
          </div>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="text-display-s font-archivo font-black text-[#0f2340] tracking-[-1.05px]">
              {campaign.name}
            </h1>
            <span className="h-6 px-2.5 rounded-[12px] bg-[#e8f5fd] text-[#22629e] text-[12px] font-bold inline-flex items-center">
              {campaign.tableStatus}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/marketing"
            className="h-9 px-4 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] font-bold text-[#0f2340] hover:bg-[#f5f7fa] inline-flex items-center"
          >
            Back to campaigns
          </Link>
          <Link
            href={`/marketing/${campaign.id}`}
            className="h-9 px-4 rounded-[12px] bg-[#1c3a66] hover:bg-[#0f2340] text-white text-[14px] font-bold inline-flex items-center gap-1.5"
          >
            View campaign
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* 2-column Figma A082.7 layout: 720px + 16px gap + 400px */}
      <div className="w-full flex flex-col lg:flex-row items-start gap-4">
        {/* Left 720px */}
        <div className="w-full lg:w-[720px] shrink-0 flex flex-col gap-4">
          {/* Card 1: Confirmation + 3 KPI sub-cards (p=25px, gap=20px) */}
          <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[25px] flex flex-col gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-[#e3f4ea] text-[#1f7a4d] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="font-sans text-[24px] leading-[30px] font-extrabold text-[#0f2340]">
                  {failed ? "Campaign could not be sent" : isSending ? "Campaign is being sent" : isSent ? "Campaign launched" : "Campaign scheduled"}
                </h2>
                <p className="text-[14px] text-[#3f4b5e]">
                  {failed
                    ? campaign.failureReason
                    : `${campaign.code} is saved and visible on the Marketing calendar.`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="h-[104px] rounded-[16px] border border-[#dce2ea] bg-white p-[17px] flex flex-col justify-between">
                <span className="text-[12px] font-bold text-[#3f4b5e]">Audience</span>
                <div className="text-[24px] leading-[28px] font-archivo font-extrabold text-[#0f2340] tnum">
                  {campaign.metrics.targeted.toLocaleString("en-IN")}
                </div>
                <span className="text-[12px] font-medium text-[#3f4b5e] truncate">
                  {campaign.audienceLabel}
                </span>
              </div>
              <div className="h-[104px] rounded-[16px] border border-[#dce2ea] bg-white p-[17px] flex flex-col justify-between">
                <span className="text-[12px] font-bold text-[#3f4b5e]">Delivered</span>
                <div className="text-[24px] leading-[28px] font-archivo font-extrabold text-[#0f2340] tnum">
                  {campaign.metrics.sent.toLocaleString("en-IN")}
                </div>
                <span className="text-[12px] font-medium text-[#3f4b5e] truncate">
                  {campaign.channels.join(", ")}
                </span>
              </div>
              <div className="h-[104px] rounded-[16px] border border-[#dce2ea] bg-white p-[17px] flex flex-col justify-between">
                <span className="text-[12px] font-bold text-[#3f4b5e]">Budget</span>
                <div className="text-[24px] leading-[28px] font-archivo font-extrabold text-[#0f2340] tnum">
                  {campaign.budget != null ? `₹${campaign.budget.toLocaleString("en-IN")}` : "None"}
                </div>
                <span className="text-[12px] font-medium text-[#3f4b5e]">7-day attribution</span>
              </div>
            </div>
          </div>

          {/* Card 2: What happens next */}
          <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-4">
            <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
              What happens next
            </h3>
            <div className="divide-y divide-[#f0f2f5]">
              {timelineSteps.map((s, i) => (
                <div key={i} className="h-[56px] flex items-center gap-3">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0 ${
                      s.done
                        ? "bg-[#1f7a4d] text-white"
                        : "border border-[#bcc6d3] text-[#3f4b5e] bg-white"
                    }`}
                  >
                    {s.done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : i + 1}
                  </div>
                  <div className="min-w-0">
                    <p className="text-label text-[#0f2340] truncate">{s.title}</p>
                    <p className="text-[12px] font-medium text-[#3f4b5e] truncate">{s.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 400px */}
        <div className="w-full lg:w-[400px] shrink-0 flex flex-col gap-4">
          <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-3">
            <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
              Also set up
            </h3>
            <div className="space-y-3 text-[13px]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1f7a4d] mt-0.5 shrink-0" />
                <div>
                  <p className="text-label text-[#0f2340]">Anti-duplication guard</p>
                  <p className="text-[12px] text-[#3f4b5e]">
                    Per-user dedupe key prevents repeat sends
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1f7a4d] mt-0.5 shrink-0" />
                <div>
                  <p className="text-label text-[#0f2340]">Frequency cap active</p>
                  <p className="text-[12px] text-[#3f4b5e]">
                    {campaign.frequencyCapHours}h cooldown enforced
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-2">
            <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
              Shortcuts
            </h3>
            <Link
              href="/marketing"
              className="h-9 px-3 rounded-[12px] border border-[#dce2ea] bg-[#f5f7fa] hover:bg-white text-[14px] font-bold text-[#0f2340] inline-flex items-center gap-2"
            >
              <Calendar className="w-4 h-4 text-[#1c3a66]" />
              Open campaign calendar
            </Link>
            <Link
              href="/marketing"
              className="h-9 px-3 rounded-[12px] text-[14px] font-bold text-[#1c3a66] hover:underline inline-flex items-center"
            >
              Back to campaigns
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
