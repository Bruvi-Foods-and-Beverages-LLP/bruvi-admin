"use client";

import React, { useState } from "react";
import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { MarketingOptionsResponse } from "@/lib/api/marketing";
import { SegmentBuilderModal } from "@/components/customers/segments/segment-builder-modal";
import type { NewCampaignDraft } from "./types";

interface StepAudienceProps {
  draft: NewCampaignDraft;
  onChange: (patch: Partial<NewCampaignDraft>) => void;
  options: MarketingOptionsResponse | null;
  reachableDevices: number;
  onRefreshOptions: () => void;
}

export function StepAudience({
  draft,
  onChange,
  options,
  reachableDevices,
  onRefreshOptions,
}: StepAudienceProps) {
  const [builderOpen, setBuilderOpen] = useState(false);

  const segments = options?.segments ?? [];
  const selectedSeg = segments.find((s) => s.id === draft.segmentId);
  const baseCount =
    draft.segmentId === "ALL"
      ? segments.reduce((max, s) => Math.max(max, s.memberCount), reachableDevices)
      : selectedSeg?.memberCount ?? draft.audienceCount;

  const holdoutDeduction =
    draft.holdoutPct > 0 ? Math.round((baseCount * draft.holdoutPct) / 100) : 0;
  const estimatedSend = Math.max(0, baseCount - holdoutDeduction);

  return (
    <>
      <div className="w-full flex flex-col lg:flex-row items-start gap-4">
        {/* Left 720px column */}
        <div className="w-full lg:w-[720px] shrink-0 flex flex-col gap-4">
          {/* Who gets it (Full-bleed table card, r=16px) */}
          <div className="rounded-[16px] bg-white border border-[#dce2ea] overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
                  Who gets it
                </h2>
                <p className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                  Pick a saved segment or build a new one
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBuilderOpen(true)}
                className="h-9 px-2 rounded-[12px] text-[14px] font-bold text-[#1c3a66] hover:bg-[#f5f7fa] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Build new segment
              </button>
            </div>

            {/* Full-bleed #f5f7fa column header bar */}
            <div className="h-9 px-5 bg-[#f5f7fa] border-y border-[#dce2ea] grid grid-cols-[20px_minmax(0,1fr)_96px_120px] gap-4 items-center text-[11px] font-bold uppercase tracking-[0.4px] text-[#3f4b5e]">
              <span />
              <span>Segment</span>
              <span className="text-right">Size</span>
              <span className="text-right">Type</span>
            </div>

            <div className="divide-y divide-[#dce2ea]">
              {/* Default: All Active Customers */}
              <button
                type="button"
                onClick={() =>
                  onChange({
                    segmentId: "ALL",
                    audienceLabel: "All Active Customers",
                    audienceCount: baseCount,
                  })
                }
                className={cn(
                  "w-full h-[56px] px-5 grid grid-cols-[20px_minmax(0,1fr)_96px_120px] gap-4 items-center text-left transition-colors cursor-pointer",
                  draft.segmentId === "ALL" ? "bg-[#e8f5fd]" : "bg-white hover:bg-[#f5f7fa]/60",
                )}
              >
                <span
                  className={cn(
                    "w-5 h-5 rounded-full border-2 flex items-center justify-center",
                    draft.segmentId === "ALL" ? "border-[#1c3a66]" : "border-[#7f8ca0]",
                  )}
                >
                  {draft.segmentId === "ALL" && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1c3a66]" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="text-label text-[#0f2340] truncate">All Active Customers</div>
                  <div className="text-[12px] leading-[16px] font-medium text-[#3f4b5e] truncate">
                    All registered customers matching active preferences
                  </div>
                </div>
                <span className="text-[14px] font-extrabold text-[#0f2340] text-right tnum">
                  {baseCount.toLocaleString("en-IN")}
                </span>
                <span className="text-[12px] font-medium text-[#3f4b5e] text-right">Default</span>
              </button>

              {segments.map((seg) => {
                const selected = draft.segmentId === seg.id;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        segmentId: seg.id,
                        audienceLabel: seg.name,
                        audienceCount: seg.memberCount,
                      })
                    }
                    className={cn(
                      "w-full h-[56px] px-5 grid grid-cols-[20px_minmax(0,1fr)_96px_120px] gap-4 items-center text-left transition-colors cursor-pointer",
                      selected ? "bg-[#e8f5fd]" : "bg-white hover:bg-[#f5f7fa]/60",
                    )}
                  >
                    <span
                      className={cn(
                        "w-5 h-5 rounded-full border-2 flex items-center justify-center",
                        selected ? "border-[#1c3a66]" : "border-[#7f8ca0]",
                      )}
                    >
                      {selected && <span className="w-2.5 h-2.5 rounded-full bg-[#1c3a66]" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-label text-[#0f2340] truncate">{seg.name}</div>
                      <div className="text-[12px] leading-[16px] font-medium text-[#3f4b5e] truncate">
                        {seg.description || "Dynamic SQL segment"}
                      </div>
                    </div>
                    <span className="text-[14px] font-extrabold text-[#0f2340] text-right tnum">
                      {seg.memberCount.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[12px] font-medium text-[#3f4b5e] text-right">
                      {seg.isBuiltIn ? "Built-in" : "Custom"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Leave out */}
          <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-3">
            <div>
              <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
                Leave out
              </h2>
              <p className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                Removed after the segment is counted.
              </p>
            </div>

            <div className="divide-y divide-[#f0f2f5]">
              {(
                [
                  ["excludeStaff", "Staff and test accounts"],
                  ["excludeRecentBuyers", "Customers at daily marketing limit"],
                  ["excludeActiveCampaigns", `Frequency cap (${draft.frequencyCapHours}h cooldown)`],
                ] as const
              ).map(([key, label]) => {
                const checked = draft[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChange({ [key]: !checked })}
                    className="w-full h-10 flex items-center gap-3 text-left cursor-pointer"
                  >
                    <span
                      className={cn(
                        "h-5 w-5 rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0",
                        checked ? "bg-[#1c3a66] border-[#1c3a66]" : "bg-white border-[#7f8ca0]",
                      )}
                    >
                      {checked && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                    </span>
                    <span className="text-label text-[#0f2340]">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 400px column */}
        <div className="w-full lg:w-[400px] shrink-0 flex flex-col gap-4">
          <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
                Audience size
              </h3>
              <span className="text-[12px] font-medium text-[#3f4b5e]">Live estimate</span>
            </div>

            <div>
              <div className="text-[32px] leading-[38px] font-archivo font-extrabold text-[#0f2340] tracking-[-0.96px] tnum">
                {estimatedSend.toLocaleString("en-IN")}
              </div>
              <p className="text-[12px] font-medium text-[#3f4b5e] mt-0.5">
                customers will be sent to
              </p>
            </div>

            <div className="border-t border-[#dce2ea] pt-3 space-y-2 text-[14px]">
              <div className="flex justify-between">
                <span className="text-[#3f4b5e]">{draft.audienceLabel}</span>
                <span className="font-bold text-[#0f2340] tnum">
                  {baseCount.toLocaleString("en-IN")}
                </span>
              </div>
              {holdoutDeduction > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#3f4b5e]">− Holdout {draft.holdoutPct}%</span>
                  <span className="font-bold text-[#0f2340] tnum">
                    {holdoutDeduction.toLocaleString("en-IN")}
                  </span>
                </div>
              )}
            </div>

            <div className="border-t border-[#dce2ea] pt-3 space-y-2 text-[14px]">
              <span className="text-[12px] font-bold uppercase tracking-[0.4px] text-[#3f4b5e]">
                Reach by channel
              </span>
              <div className="flex justify-between">
                <span className="text-[#3f4b5e]">Push · valid token</span>
                <span className="font-bold text-[#0f2340] tnum">
                  {reachableDevices.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#3f4b5e]">Reachable by at least one</span>
                <span className="font-bold text-[#0f2340] tnum">
                  {estimatedSend.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <SegmentBuilderModal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        onCreated={() => onRefreshOptions()}
      />
    </>
  );
}
