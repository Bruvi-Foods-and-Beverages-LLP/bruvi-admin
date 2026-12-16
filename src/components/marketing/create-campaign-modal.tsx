"use client";

import React, { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  setIsCreateCampaignOpen,
  createMarketingCampaign,
} from "@/store/slices/marketing-slice";
import {
  MarketingApi,
  type MarketingOptionsResponse,
} from "@/lib/api/marketing";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { ActionStatusModal, type ActionStatusType } from "@/components/feedback/action-status-modal";
import { Check, ChevronDown, Send } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type BackendChannel = "push" | "in_app" | "whatsapp" | "sms" | "email";

const inputCls =
  "h-9 px-3 rounded-[12px] border border-[#BCC6D3] bg-white text-[14px] font-sans text-[#0F2340] placeholder:text-[#7F8CA0] outline-none focus:border-[#1C3A66] w-full";
const selectCls =
  "h-9 pl-3 pr-9 rounded-[12px] border border-[#BCC6D3] bg-white text-[14px] font-sans text-[#0F2340] outline-none focus:border-[#1C3A66] w-full appearance-none cursor-pointer";

export function CreateCampaignModal() {
  const dispatch = useAppDispatch();
  const { isCreateCampaignOpen, createCampaignSegment } = useAppSelector((state) => state.marketing);

  const [options, setOptions] = useState<MarketingOptionsResponse | null>(null);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("/menu");
  const [segmentId, setSegmentId] = useState("ALL");
  const [couponId, setCouponId] = useState("");
  const [channels, setChannels] = useState<BackendChannel[]>(["push", "in_app"]);
  const [launchMode, setLaunchMode] = useState<"now" | "schedule" | "draft">("now");
  const [scheduledAt, setScheduledAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [budget, setBudget] = useState("");
  const [frequencyCapHours, setFrequencyCapHours] = useState("24");
  const [idempotencyKey, setIdempotencyKey] = useState(() => `cmp_${Date.now()}`);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [statusModal, setStatusModal] = useState<{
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

  useEffect(() => {
    if (!isCreateCampaignOpen) return;
    setIdempotencyKey(`cmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    setSegmentId(createCampaignSegment?.id ?? "ALL");
    let cancelled = false;
    MarketingApi.getOptions()
      .then((res) => {
        if (!cancelled) setOptions(res);
      })
      .catch(() => {
        if (!cancelled) setOptions(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isCreateCampaignOpen, createCampaignSegment]);

  const toggleChannel = (ch: BackendChannel) => {
    setChannels((prev) =>
      prev.includes(ch)
        ? prev.length > 1
          ? prev.filter((x) => x !== ch)
          : prev
        : [...prev, ch],
    );
  };

  // The targeted segment is offered even before (or without) the options from the server
  const segments: { id: string; name: string; memberCount?: number }[] = [...(options?.segments ?? [])];
  if (createCampaignSegment && !segments.some((s) => s.id === createCampaignSegment.id)) {
    segments.unshift(createCampaignSegment);
  }
  const selectedSegment = segments.find((s) => s.id === segmentId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (launchMode === "schedule" && !scheduledAt) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Schedule required",
        message: "Pick a start date & time or switch to Send now / Save as draft.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await dispatch(
        createMarketingCampaign({
          name: name.trim(),
          title: (title || name).trim(),
          body: (body || name).trim(),
          link: link.trim() || null,
          segmentId: segmentId === "ALL" ? null : segmentId,
          audienceLabel: selectedSegment?.name ?? "All Active Customers",
          couponId: couponId || null,
          channels,
          budget: budget ? Number(budget) : null,
          frequencyCapHours: frequencyCapHours === "" ? 24 : Number(frequencyCapHours),
          scheduledAt:
            launchMode === "schedule" && scheduledAt
              ? new Date(scheduledAt).toISOString()
              : null,
          endsAt: endsAt ? new Date(`${endsAt}T23:59:59+05:30`).toISOString() : null,
          idempotencyKey,
          sendNow: launchMode === "now",
        }),
      ).unwrap();

      setName("");
      setTitle("");
      setBody("");
      setCouponId("");
      setBudget("");
      setStatusModal({
        open: true,
        status: "success",
        title:
          launchMode === "now"
            ? "Campaign launched"
            : launchMode === "schedule"
              ? "Campaign scheduled"
              : "Draft saved",
        message:
          launchMode === "now"
            ? "Notifications queued with anti-duplication & frequency-cap protection."
            : "Campaign saved to the database.",
      });
    } catch (err) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Campaign creation failed",
        message: err instanceof Error ? err.message : "Unable to create campaign.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <SlideOverDrawer
        open={isCreateCampaignOpen}
        onClose={() => dispatch(setIsCreateCampaignOpen(false))}
        title="Create campaign"
        subtitle="Backed by segments, coupons & FCM multi-push dispatcher"
        widthClassName="max-w-[540px]"
        onSubmit={handleSubmit}
        footer={
          <>
            <button
              type="button"
              onClick={() => dispatch(setIsCreateCampaignOpen(false))}
              disabled={isSubmitting}
              className="h-9 px-4 rounded-[12px] border border-[#DCE2EA] bg-white text-[13px] font-bold text-[#0F2340] hover:bg-[#F5F7FA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="h-9 px-4 rounded-[12px] bg-[#1C3A66] text-[13px] font-bold text-white hover:bg-[#152D4F] inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {isSubmitting
                ? "Processing..."
                : launchMode === "now"
                  ? "Create & Launch"
                  : launchMode === "schedule"
                    ? "Schedule Campaign"
                    : "Save Draft"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-label text-[#0F2340] mb-1">Campaign name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Weekend Matcha Drop"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-label text-[#0F2340] mb-1">Audience segment</label>
              <div className="relative">
                <select
                  value={segmentId}
                  onChange={(e) => setSegmentId(e.target.value)}
                  className={selectCls}
                >
                  <option value="ALL">All Active Customers</option>
                  {segments.map((seg) => (
                    <option key={seg.id} value={seg.id}>
                      {seg.name}{seg.memberCount !== undefined && ` (${seg.memberCount.toLocaleString("en-IN")})`}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#55647A] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-label text-[#0F2340] mb-1">Linked coupon (optional)</label>
              <div className="relative">
                <select
                  value={couponId}
                  onChange={(e) => setCouponId(e.target.value)}
                  className={selectCls}
                >
                  <option value="">No coupon</option>
                  {(options?.coupons ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.title}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#55647A] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-label text-[#0F2340] mb-1.5">Delivery channels</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: "push", label: "Push", live: options?.channels.push ?? true },
                  { id: "in_app", label: "In-app", live: true },
                  { id: "whatsapp", label: "WhatsApp", live: options?.channels.whatsapp ?? false },
                  { id: "sms", label: "SMS", live: options?.channels.sms ?? false },
                ] as const
              ).map((ch) => {
                const active = channels.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    disabled={!ch.live}
                    title={ch.live ? undefined : "Not set up"}
                    onClick={() => toggleChannel(ch.id)}
                    className={cn(
                      "disabled:opacity-50 disabled:cursor-not-allowed",
                      "h-10 px-2.5 rounded-[12px] border text-[12px] font-bold flex items-center justify-between transition-colors cursor-pointer",
                      active
                        ? "bg-[#E8F5FD] border-[#1C3A66] text-[#1C3A66]"
                        : "bg-white border-[#DCE2EA] text-[#55647A]",
                    )}
                  >
                    <span className="truncate">{ch.label}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-label text-[#0F2340] mb-1">Notification title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 140))}
              placeholder={name || "Headline customers see on lockscreen"}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-label text-[#0F2340] mb-1">Message body</label>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value.slice(0, 1000))}
              placeholder="Write the push & in-app notification message..."
              className="w-full p-3 rounded-[12px] border border-[#BCC6D3] bg-white text-[14px] font-sans text-[#0F2340] placeholder:text-[#7F8CA0] outline-none focus:border-[#1C3A66] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-label text-[#0F2340] mb-1">Deep link</label>
              <input
                type="text"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="/menu"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-label text-[#0F2340] mb-1">Budget (₹)</label>
              <input
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="Optional"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-label text-[#0F2340] mb-1">Freq. cap (hrs)</label>
              <input
                type="number"
                min={0}
                max={720}
                value={frequencyCapHours}
                onChange={(e) => setFrequencyCapHours(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-1 border-t border-[#DCE2EA]">
            <label className="block text-label text-[#0F2340]">Launch timing</label>
            <div className="inline-flex gap-[2px] p-[3px] rounded-[12px] bg-[#F5F7FA] border border-[#DCE2EA]">
              {(
                [
                  { id: "now", label: "Send now" },
                  { id: "schedule", label: "Schedule" },
                  { id: "draft", label: "Save draft" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setLaunchMode(m.id)}
                  className={cn(
                    "h-8 px-3 rounded-[10px] text-[13px] font-bold transition-colors cursor-pointer",
                    launchMode === m.id
                      ? "bg-white text-[#0F2340] shadow-2xs"
                      : "text-[#3F4B5E] hover:text-[#0F2340]",
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {launchMode === "schedule" && (
                <div>
                  <label className="block text-caption-bold text-[#55647A] mb-1">Start date &amp; time</label>
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className={inputCls}
                  />
                </div>
              )}
              <div>
                <label className="block text-caption-bold text-[#55647A] mb-1">End date (optional)</label>
                <input
                  type="date"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>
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
