"use client";

import React from "react";
import { X } from "lucide-react";
import type { NewCampaignDraft } from "./types";

interface ScheduleConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  draft: NewCampaignDraft;
  submitting: boolean;
}

export function ScheduleConfirmModal({
  open,
  onClose,
  onConfirm,
  draft,
  submitting,
}: ScheduleConfirmModalProps) {
  if (!open) return null;

  const isImmediate = draft.scheduleMode === "now";
  const isAlwaysOn = draft.scheduleMode === "always_on";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2340]/40 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-[520px] rounded-[16px] bg-white border border-[#DCE2EA] shadow-[0_16px_48px_rgba(15,35,64,0.18)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE2EA] flex items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-medium text-[#3F4B5E]">
              {draft.name} · {draft.code}
            </span>
            <h2 className="font-sans text-[22px] leading-[28px] font-extrabold text-[#0F2340] mt-0.5">
              {isImmediate
                ? "Launch campaign now?"
                : isAlwaysOn
                  ? "Start always-on campaign?"
                  : `Schedule for ${draft.startDate} ${draft.startTime}?`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="w-8 h-8 rounded-[10px] hover:bg-[#F5F7FA] flex items-center justify-center text-[#55647A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <p className="text-[14px] text-[#3F4B5E]">
            {isImmediate
              ? "Notifications will be queued immediately with per-user anti-duplication and frequency-cap protection."
              : isAlwaysOn
                ? `Everyone in ${draft.audienceLabel} gets this message once. Customers who qualify later are checked for every hour and get it once too, until ${draft.endDate || "you stop the campaign"}.`
              : "Once scheduled, the campaign will be queued automatically at the target time."}
          </p>

          <div className="rounded-[12px] bg-[#F5F7FA] border border-[#DCE2EA] p-4 space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[#3F4B5E]">Audience</span>
              <span className="font-bold text-[#0F2340]">
                {draft.audienceLabel} · {draft.audienceCount.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#3F4B5E]">Channels</span>
              <span className="font-bold text-[#0F2340]">{draft.channels.join(", ")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#3F4B5E]">Frequency cap</span>
              <span className="font-bold text-[#0F2340]">{draft.frequencyCapHours}h cooldown</span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#DCE2EA] bg-[#F5F7FA] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="h-9 px-4 rounded-[12px] border border-[#BCC6D3] bg-white text-[14px] font-bold text-[#0F2340] hover:bg-gray-50 cursor-pointer"
          >
            Back
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="h-9 px-4 rounded-[12px] bg-[#1C3A66] hover:bg-[#0F2340] text-white text-[14px] font-bold disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? "Processing..."
              : isImmediate
                ? "Launch campaign"
                : isAlwaysOn
                  ? "Start campaign"
                  : "Schedule campaign"}
          </button>
        </div>
      </div>
    </div>
  );
}
