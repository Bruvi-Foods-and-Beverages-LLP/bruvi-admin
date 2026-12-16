"use client";

import React from "react";
import { cn } from "@/lib/utils/cn";
import type { CampaignTableItem } from "@/types/marketing";
import type { NewCampaignDraft, ScheduleMode } from "./types";

interface StepScheduleProps {
  draft: NewCampaignDraft;
  onChange: (patch: Partial<NewCampaignDraft>) => void;
  existingCampaigns: CampaignTableItem[];
}

const inputCls =
  "h-9 px-3 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] font-sans text-[#0f2340] outline-none focus:border-[#1c3a66] w-full";

export function StepSchedule({ draft, onChange, existingCampaigns }: StepScheduleProps) {
  const modes: { id: ScheduleMode; title: string; subtitle: string }[] = [
    { id: "now", title: "Send now", subtitle: "As soon as it is approved" },
    { id: "schedule", title: "Schedule", subtitle: "At a set date and time" },
    { id: "always_on", title: "Always-on", subtitle: "Once per customer who qualifies" },
  ];

  return (
    <div className="w-full flex flex-col lg:flex-row items-start gap-4">
      {/* Left 720px column */}
      <div className="w-full lg:w-[720px] shrink-0 flex flex-col gap-4">
        {/* When it goes out (r=16px, p=21px) */}
        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-4">
          <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
            When it goes out
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {modes.map((m) => {
              const selected = draft.scheduleMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChange({ scheduleMode: m.id })}
                  className={cn(
                    "h-[64px] rounded-[12px] border p-[14px] flex flex-col justify-center text-left transition-colors cursor-pointer",
                    selected
                      ? "bg-[#e8f5fd] border-[#1c3a66]"
                      : "bg-white border-[#dce2ea] hover:border-[#bcc6d3]",
                  )}
                >
                  <span className="text-label text-[#0f2340]">{m.title}</span>
                  <span className="text-[12px] leading-[16px] font-medium text-[#3f4b5e] truncate">
                    {m.subtitle}
                  </span>
                </button>
              );
            })}
          </div>

          {draft.scheduleMode !== "now" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-label text-[#0f2340]">Start</label>
                <input
                  type="date"
                  value={draft.startDate}
                  onChange={(e) => onChange({ startDate: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-label text-[#0f2340]">Time</label>
                <input
                  type="time"
                  value={draft.startTime}
                  onChange={(e) => onChange({ startTime: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-label text-[#0f2340]">Ends</label>
                <input
                  type="date"
                  value={draft.endDate}
                  onChange={(e) => onChange({ endDate: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {/* 40x24 toggles matching Figma A082.4 */}
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => onChange({ quietHours: !draft.quietHours })}
              className={cn(
                "h-6 w-10 rounded-[12px] p-[2px] transition-colors shrink-0 cursor-pointer",
                draft.quietHours ? "bg-[#1c3a66]" : "bg-[#bcc6d3]",
              )}
              aria-label="Quiet hours"
            >
              <span
                className={cn(
                  "block h-5 w-5 rounded-full bg-white transition-transform",
                  draft.quietHours ? "translate-x-4" : "translate-x-0",
                )}
              />
            </button>
            <div>
              <p className="text-label text-[#0f2340]">Respect quiet hours</p>
              <p className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                Pushes wait until the hours set in Settings › Notifications end. A customer’s own quiet hours always apply.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-label text-[#0f2340]">Frequency cap cooldown (hours)</p>
              <p className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                Skips customers who already received a marketing notification in this window
              </p>
            </div>
            <input
              type="number"
              min={0}
              max={720}
              value={draft.frequencyCapHours}
              onChange={(e) => onChange({ frequencyCapHours: Number(e.target.value) || 0 })}
              className="h-9 w-24 px-3 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] font-bold text-[#0f2340] text-center"
            />
          </div>
        </div>

        {/* Waves Table Card (Full-bleed table header, r=16px) */}
        <div className="rounded-[16px] bg-white border border-[#dce2ea] overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between">
            <div>
              <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
                Waves
              </h2>
              <p className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                Primary dispatch wave across selected channels
              </p>
            </div>
          </div>
          <div className="h-9 px-5 bg-[#f5f7fa] border-y border-[#dce2ea] grid grid-cols-[48px_120px_minmax(0,1fr)_140px_80px] gap-4 items-center text-[11px] font-bold uppercase tracking-[0.4px] text-[#3f4b5e]">
            <span>Wave</span>
            <span>Channel</span>
            <span>Who</span>
            <span>When</span>
            <span className="text-right">Size</span>
          </div>
          <div className="h-12 px-5 grid grid-cols-[48px_120px_minmax(0,1fr)_140px_80px] gap-4 items-center text-[14px]">
            <span className="font-bold text-[#0f2340]">1</span>
            <span className="text-[#0f2340] truncate">{draft.channels.join(" + ")}</span>
            <span className="text-[#3f4b5e] truncate">{draft.audienceLabel}</span>
            <span className="text-[#3f4b5e] truncate">
              {draft.scheduleMode === "now" ? "Immediate" : `${draft.startDate} ${draft.startTime}`}
            </span>
            <span className="font-bold text-[#0f2340] text-right tnum">
              {draft.audienceCount.toLocaleString("en-IN")}
            </span>
          </div>
        </div>
      </div>

      {/* Right 400px column */}
      <div className="w-full lg:w-[400px] shrink-0 flex flex-col gap-4">
        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-3">
          <div>
            <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
              Around the same days
            </h3>
            <p className="text-[12px] font-medium text-[#3f4b5e]">From the campaign calendar</p>
          </div>

          {existingCampaigns.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#dce2ea] bg-[#f5f7fa]/60 p-4 text-center">
              <p className="text-[13px] font-bold text-[#0f2340]">No overlapping campaigns</p>
              <p className="text-[12px] text-[#55647a]">Calendar is clear around these dates.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#dce2ea]">
              {existingCampaigns.slice(0, 4).map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-label text-[#0f2340] truncate">{c.name}</p>
                    <p className="text-[12px] text-[#3f4b5e] truncate">
                      {c.type} · {c.schedule}
                    </p>
                  </div>
                  <span className="h-6 px-2 rounded-[12px] bg-[#f5f7fa] text-[#3f4b5e] text-[12px] font-bold inline-flex items-center shrink-0">
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
