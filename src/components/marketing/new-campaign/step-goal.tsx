"use client";

import React, { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { MarketingOptionsResponse } from "@/lib/api/marketing";
import { GOAL_OPTIONS, type NewCampaignDraft } from "./types";

interface StepGoalProps {
  draft: NewCampaignDraft;
  onChange: (patch: Partial<NewCampaignDraft>) => void;
  options: MarketingOptionsResponse | null;
  reachableDevices: number;
}

const inputCls =
  "h-9 px-3 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] leading-5 font-sans text-[#0f2340] placeholder:text-[#7f8ca0] outline-none focus:border-[#1c3a66] w-full";

export function StepGoal({ draft, onChange, options, reachableDevices }: StepGoalProps) {
  const [tagInput, setTagInput] = useState("");
  const [addingTag, setAddingTag] = useState(false);

  const toggleChannel = (ch: "push" | "in_app" | "whatsapp" | "sms") => {
    const next = draft.channels.includes(ch)
      ? draft.channels.length > 1
        ? draft.channels.filter((x) => x !== ch)
        : draft.channels
      : [...draft.channels, ch];
    onChange({ channels: next });
  };

  const addTag = () => {
    const clean = tagInput.trim();
    if (clean && !draft.tags.includes(clean)) {
      onChange({ tags: [...draft.tags, clean] });
    }
    setTagInput("");
    setAddingTag(false);
  };

  return (
    <div className="w-full flex flex-col lg:flex-row items-start gap-4">
      {/* Left 720px column */}
      <div className="w-full lg:w-[720px] shrink-0 flex flex-col gap-4">
        {/* 1. What is this campaign for? (3x2 grid, r=16px, p=21px) */}
        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-4">
          <div>
            <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
              What is this campaign for?
            </h2>
            <p className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
              The goal sets the default metric, attribution window and the offer types you can add.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {GOAL_OPTIONS.map((g) => {
              const selected = draft.goal === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      goal: g.id,
                      successMetric: g.defaultMetric,
                      holdoutPct: g.id === "win_back" || g.id === "engagement" ? 10 : 0,
                    })
                  }
                  className={cn(
                    "text-left rounded-[16px] border p-[18px] min-h-[108px] flex flex-col gap-2 transition-colors cursor-pointer",
                    selected
                      ? "bg-[#e8f5fd] border-[#1c3a66]"
                      : "bg-white border-[#dce2ea] hover:border-[#bcc6d3]",
                  )}
                >
                  <span className="font-sans text-[14px] leading-[20px] font-extrabold text-[#0f2340]">
                    {g.title}
                  </span>
                  <span className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                    {g.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Details Card (r=16px, p=21px) */}
        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-4">
          <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
            Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-label text-[#0f2340]">Campaign name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => onChange({ name: e.target.value })}
                placeholder="e.g. Diwali Gift Cards"
                className={inputCls}
              />
              <span className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                Customers never see this name.
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-label text-[#0f2340]">Campaign ID</label>
              <input
                type="text"
                value={draft.code}
                readOnly
                className={cn(inputCls, "bg-[#f5f7fa] text-[#3f4b5e]")}
              />
              <span className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                Given automatically.
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-label text-[#0f2340]">Success metric</label>
              <input
                type="text"
                value={draft.successMetric}
                onChange={(e) => onChange({ successMetric: e.target.value })}
                className={inputCls}
              />
              <span className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
                Attributed last-touch within 7 days.
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-label text-[#0f2340]">Owner</label>
              <input
                type="text"
                value={draft.owner}
                onChange={(e) => onChange({ owner: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          {/* Tags */}
          <div className="flex flex-col gap-1">
            <label className="text-label text-[#0f2340]">Tags</label>
            <div className="flex flex-wrap items-center gap-2">
              {draft.tags.map((tag) => (
                <span
                  key={tag}
                  className="h-9 px-3 rounded-[12px] bg-[#1c3a66] text-white text-[14px] font-bold inline-flex items-center gap-1.5"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => onChange({ tags: draft.tags.filter((t) => t !== tag) })}
                    className="hover:opacity-80 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
              {addingTag ? (
                <div className="inline-flex items-center gap-1.5">
                  <input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                    placeholder="Tag name"
                    className="h-9 px-3 rounded-[12px] border border-[#1c3a66] text-[14px] outline-none w-32"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    className="h-9 px-3 rounded-[12px] bg-[#1c3a66] text-white text-[14px] font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingTag(true)}
                  className="h-9 px-3 rounded-[12px] border border-[#dce2ea] bg-white text-[14px] font-bold text-[#0f2340] hover:bg-[#f5f7fa] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add tag
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 3. Channels Card (2x2 grid, h=62px, r=12px, p=13px) */}
        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-4">
          <div>
            <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
              Channels
            </h2>
            <p className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
              You write one message in step 3. It goes out on every channel you pick.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                {
                  id: "push" as const,
                  title: "Push",
                  sub: `${reachableDevices.toLocaleString("en-IN")} opted in · free`,
                },
                {
                  id: "in_app" as const,
                  title: "In-app inbox",
                  sub: "Notifications screen · free",
                },
                {
                  id: "whatsapp" as const,
                  title: "WhatsApp",
                  sub: options?.channels.whatsapp ? "Configured" : "Not configured",
                },
                {
                  id: "sms" as const,
                  title: "SMS",
                  sub: options?.channels.sms ? "Configured" : "Not configured",
                },
              ]
            ).map((ch) => {
              const checked = draft.channels.includes(ch.id);
              const available = (ch.id !== "whatsapp" && ch.id !== "sms") || !!options?.channels[ch.id];
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={!available}
                  onClick={() => toggleChannel(ch.id)}
                  className={cn(
                    "disabled:opacity-50 disabled:cursor-not-allowed",
                    "h-[62px] rounded-[12px] border p-[13px] flex items-center gap-3 text-left transition-colors cursor-pointer",
                    checked
                      ? "bg-[#e8f5fd] border-[#1c3a66]"
                      : "bg-white border-[#dce2ea] hover:border-[#bcc6d3]",
                  )}
                >
                  <span
                    className={cn(
                      "h-5 w-5 rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0",
                      checked ? "bg-[#1c3a66] border-[#1c3a66]" : "bg-white border-[#7f8ca0]",
                    )}
                  >
                    {checked && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-label text-[#0f2340]">{ch.title}</div>
                    <div className="text-[12px] leading-[16px] font-medium text-[#3f4b5e] truncate">
                      {ch.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right 400px column */}
      <div className="w-full lg:w-[400px] shrink-0 flex flex-col gap-4">
        <div className="rounded-[16px] bg-white border border-[#dce2ea] p-[21px] flex flex-col gap-4">
          <div>
            <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0f2340]">
              Attribution &amp; holdout
            </h3>
            <p className="text-[12px] leading-[16px] font-medium text-[#3f4b5e]">
              Default measurement for {draft.successMetric}
            </p>
          </div>

          <div className="divide-y divide-[#f0f2f5] text-[14px]">
            <div className="py-2 flex items-center justify-between">
              <span className="text-[#3f4b5e]">Success metric</span>
              <span className="font-bold text-[#0f2340]">{draft.successMetric}</span>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span className="text-[#3f4b5e]">Attribution window</span>
              <span className="font-bold text-[#0f2340]">Last-touch · 7 days</span>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span className="text-[#3f4b5e]">Channels</span>
              <span className="font-bold text-[#0f2340]">{draft.channels.join(" + ")}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#dce2ea] flex items-start justify-between gap-3">
            <div>
              <p className="text-label text-[#0f2340]">Keep a 10% holdout</p>
              <p className="text-[12px] leading-[16px] font-medium text-[#3f4b5e] mt-0.5">
                Win-back and seasonal campaigns are measured against customers who did not get the
                message, so you see real lift, not just attributed sales.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChange({ holdoutPct: draft.holdoutPct > 0 ? 0 : 10 })}
              className={cn(
                "h-6 w-10 rounded-[12px] p-[2px] transition-colors shrink-0 cursor-pointer",
                draft.holdoutPct > 0 ? "bg-[#1c3a66]" : "bg-[#bcc6d3]",
              )}
              aria-label="Keep a 10% holdout"
            >
              <span
                className={cn(
                  "block h-5 w-5 rounded-full bg-white transition-transform",
                  draft.holdoutPct > 0 ? "translate-x-4" : "translate-x-0",
                )}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
