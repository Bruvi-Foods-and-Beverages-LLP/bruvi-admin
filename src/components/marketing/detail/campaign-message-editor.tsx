"use client";

import React from "react";
import { APP_SCREENS } from "./app-screens";

interface CampaignMessageEditorProps {
  audienceLabel?: string;
  audienceCount?: number;
  title: string;
  onTitleChange: (title: string) => void;
  body: string;
  onBodyChange: (body: string) => void;
  deepLink: string;
  onDeepLinkChange: (deepLink: string) => void;
  imageUrl: string;
  onImageUrlChange: (imageUrl: string) => void;
  onInsertToken: (token: string) => void;
}

/**
 * Campaign Message Editor (Figma 474:242213, 712x575px)
 * The one message a campaign sends on all its channels: title and body with counters, customer
 * tokens, the app screen it opens and an optional image.
 */
export function CampaignMessageEditor({
  audienceLabel,
  audienceCount,
  title,
  onTitleChange,
  body,
  onBodyChange,
  deepLink,
  onDeepLinkChange,
  imageUrl,
  onImageUrlChange,
  onInsertToken,
}: CampaignMessageEditorProps) {
  const tokens = [
    "{first_name}",
    "{home_store}",
    "{favourite_drink}",
    "{points_balance}",
  ];

  return (
    <div className="w-full lg:w-[712px] bg-white border border-[#dce2ea] rounded-[16px] p-6 flex flex-col gap-5 shadow-2xs">
      {/* 1. Header Row (Figma 474:242214, 662x42px) */}
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-1 border-b border-[#f1f5f9]">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[18px] leading-[26px] font-bold text-[#0f2340] font-manrope">
            Message
          </h2>
          <span className="text-[12px] leading-[16px] font-medium text-[#55647a] font-manrope">
            Same message on every channel
            {audienceLabel ? ` · ${audienceLabel}` : ""}
            {audienceLabel && audienceCount !== undefined ? ` · ${audienceCount.toLocaleString("en-IN")} customers` : ""}
          </span>
        </div>
      </div>

      {/* 2. Title Field with Character Counter (Figma 474:242226, 662x72px) */}
      <div className="w-full flex flex-col gap-1.5">
        <div className="w-full flex items-center justify-between">
          <label className="text-[14px] leading-[20px] font-bold text-[#0f2340] font-manrope">
            Title
          </label>
          <span className="text-[12px] leading-[16px] font-medium text-[#55647a] font-manrope">
            {title.length} / 50
          </span>
        </div>
        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          maxLength={50}
          placeholder="Title customers see first"
          className="w-full h-9 px-3 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] text-[#0f2340] focus:outline-none focus:border-[#1c3a66] shadow-2xs font-manrope transition-colors"
        />
      </div>

      {/* 3. Body Textarea & Token Insertion Bar (Figma 474:242232, 662x132px) */}
      <div className="w-full flex flex-col gap-1.5">
        <div className="w-full flex items-center justify-between">
          <label className="text-[14px] leading-[20px] font-bold text-[#0f2340] font-manrope">
            Body
          </label>
          <span className="text-[12px] leading-[16px] font-medium text-[#55647a] font-manrope">
            {body.length} / 120 · iOS truncates after ~110
          </span>
        </div>
        <textarea
          rows={3}
          value={body}
          onChange={(e) => onBodyChange(e.target.value)}
          maxLength={120}
          placeholder="What is new, and why they should open the app"
          className="w-full p-3 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] leading-[20px] text-[#0f2340] focus:outline-none focus:border-[#1c3a66] shadow-2xs font-manrope transition-colors resize-none"
        />

        {/* Tokens Row (Figma 474:242237) */}
        <div className="w-full flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[12px] leading-[16px] font-medium text-[#55647a] font-manrope">
            Insert token:
          </span>
          {tokens.map((token) => (
            <button
              key={token}
              type="button"
              onClick={() => onInsertToken(token)}
              className="h-6 px-2 rounded-[8px] bg-[#f5f7fa] border border-[#dce2ea] text-[12px] font-mono text-[#0f2340] hover:bg-[#e8f5fd] hover:border-[#1c3a66] hover:text-[#1c3a66] transition-colors cursor-pointer select-none"
            >
              {token}
            </button>
          ))}
          <span className="ml-auto text-[12px] leading-[16px] font-medium text-[#7f8ca0] font-manrope">
            {"{first_name}"} falls back to “there”
          </span>
        </div>
      </div>

      {/* 4. Tap target & image (Figma 474:242249, 662x92px) */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="campaign-link" className="text-[14px] leading-[20px] font-bold text-[#0f2340] font-manrope">
            Opens in the app
          </label>
          <input
            id="campaign-link"
            type="text"
            list="campaign-app-screens"
            value={deepLink}
            onChange={(e) => onDeepLinkChange(e.target.value)}
            placeholder="/menu"
            className="w-full h-9 px-3 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] font-mono text-[#0f2340] focus:outline-none focus:border-[#1c3a66] shadow-2xs transition-colors"
          />
          <datalist id="campaign-app-screens">
            {APP_SCREENS.map((s) => (
              <option key={s.path} value={s.path}>
                {s.label}
              </option>
            ))}
          </datalist>
          <span className="text-[11px] leading-[14px] font-medium text-[#55647a] font-manrope">
            The app screen a tap opens, such as /menu or /cart.
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="campaign-image" className="text-[14px] leading-[20px] font-bold text-[#0f2340] font-manrope">
            Image address
          </label>
          <input
            id="campaign-image"
            type="url"
            value={imageUrl}
            onChange={(e) => onImageUrlChange(e.target.value)}
            placeholder="https://…"
            className="w-full h-9 px-3 rounded-[12px] border border-[#bcc6d3] bg-white text-[14px] text-[#0f2340] focus:outline-none focus:border-[#1c3a66] shadow-2xs transition-colors"
          />
          <span className="text-[11px] leading-[14px] font-medium text-[#55647a] font-manrope">
            Optional, https only. Shown on Android and in the app inbox, not on the iPhone lock screen.
          </span>
        </div>
      </div>
    </div>
  );
}
