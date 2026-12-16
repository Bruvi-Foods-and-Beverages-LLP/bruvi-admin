"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bell, ChevronDown, RefreshCw, Send, Smartphone } from "lucide-react";
import {
  MarketingApi,
  type MarketingOptionsResponse,
  type PushDashboardResponse,
} from "@/lib/api/marketing";
import { ActionStatusModal, type ActionStatusType } from "@/components/feedback/action-status-modal";
import { cn } from "@/lib/utils/cn";

const inputCls =
  "h-9 px-3 rounded-[12px] border border-[#BCC6D3] bg-white text-[14px] font-sans text-[#0F2340] placeholder:text-[#7F8CA0] outline-none focus:border-[#1C3A66] w-full";
const selectCls =
  "h-9 pl-3 pr-9 rounded-[12px] border border-[#BCC6D3] bg-white text-[14px] font-sans text-[#0F2340] outline-none focus:border-[#1C3A66] w-full appearance-none cursor-pointer";

export function PushDispatchView() {
  const [dashboard, setDashboard] = useState<PushDashboardResponse | null>(null);
  const [options, setOptions] = useState<MarketingOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [segmentId, setSegmentId] = useState("ALL");
  const [link, setLink] = useState("/menu");
  const [couponId, setCouponId] = useState("");
  const [frequencyCapHours, setFrequencyCapHours] = useState("24");
  const [scheduledAt, setScheduledAt] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => `push_${Date.now()}`);
  const [submitting, setSubmitting] = useState(false);

  const [statusModal, setStatusModal] = useState<{
    open: boolean;
    status: ActionStatusType;
    title: string;
    message: string;
  }>({ open: false, status: "idle", title: "", message: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, opts] = await Promise.all([
        MarketingApi.getPushDashboard(),
        MarketingApi.getOptions(),
      ]);
      setDashboard(dash);
      setOptions(opts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSubmitting(true);
    try {
      await MarketingApi.dispatchPush({
        title: title.trim(),
        body: body.trim(),
        segmentId: segmentId === "ALL" ? null : segmentId,
        channels: ["push", "in_app"],
        link: link.trim() || null,
        couponId: couponId || null,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
        frequencyCapHours: frequencyCapHours === "" ? 24 : Number(frequencyCapHours),
        idempotencyKey,
      });
      setTitle("");
      setBody("");
      setScheduledAt("");
      setIdempotencyKey(`push_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      await load();
      setStatusModal({
        open: true,
        status: "success",
        title: scheduledAt ? "Push scheduled" : "Push dispatched",
        message: scheduledAt
          ? "Scheduled push broadcast saved."
          : "FCM multicast + in-app inbox dispatch queued with frequency-cap & anti-duplication.",
      });
    } catch (err) {
      setStatusModal({
        open: true,
        status: "error",
        title: "Dispatch failed",
        message: err instanceof Error ? err.message : "Failed to dispatch push notification.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="w-full flex flex-col gap-5">
        {/* Status strip */}
        <div className="rounded-[16px] bg-white border border-[#DCE2EA] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-[#EEF4FF] text-[#1C3A66] flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-label text-[#0F2340]">FCM Push Infrastructure</span>
                <span
                  className={cn(
                    "h-5 px-2 rounded-[4px] text-[11px] font-bold inline-flex items-center",
                    dashboard?.pushConfigured
                      ? "bg-[#E3F4EA] text-[#1F7A4D]"
                      : "bg-[#FDF3DF] text-[#945D0A]",
                  )}
                >
                  {dashboard?.pushConfigured ? "Connected" : "In-app fallback active"}
                </span>
              </div>
              <p className="text-[12px] text-[#55647A]">
                {dashboard
                  ? `${dashboard.reachableDevices.toLocaleString("en-IN")} reachable customer devices with active push tokens`
                  : "Checking registered customer devices..."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="h-9 px-3 rounded-[12px] border border-[#DCE2EA] bg-white text-[13px] font-bold text-[#0F2340] hover:bg-[#F5F7FA] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Composer */}
          <form
            onSubmit={handleDispatch}
            className="lg:col-span-5 rounded-[16px] bg-white border border-[#DCE2EA] p-5 space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-[#DCE2EA] pb-3">
              <Bell className="w-4 h-4 text-[#1C3A66]" />
              <h3 className="font-sans text-[16px] font-extrabold text-[#0F2340]">
                New push + in-app blast
              </h3>
            </div>

            <div>
              <label className="block text-label text-[#0F2340] mb-1">Audience segment</label>
              <div className="relative">
                <select
                  value={segmentId}
                  onChange={(e) => setSegmentId(e.target.value)}
                  className={selectCls}
                >
                  <option value="ALL">All Active Customers</option>
                  {(options?.segments ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.memberCount.toLocaleString("en-IN")})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#55647A] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-label text-[#0F2340] mb-1">Notification title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value.slice(0, 140))}
                placeholder="Fresh batch just dropped"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-label text-[#0F2340] mb-1">Message body</label>
              <textarea
                required
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value.slice(0, 1000))}
                placeholder="Order in the BRUVI app before 6 pm..."
                className="w-full p-3 rounded-[12px] border border-[#BCC6D3] bg-white text-[14px] text-[#0F2340] placeholder:text-[#7F8CA0] outline-none focus:border-[#1C3A66] resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-label text-[#0F2340] mb-1">Deep link</label>
                <input value={link} onChange={(e) => setLink(e.target.value)} className={inputCls} />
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-label text-[#0F2340] mb-1">Linked coupon</label>
                <div className="relative">
                  <select value={couponId} onChange={(e) => setCouponId(e.target.value)} className={selectCls}>
                    <option value="">None</option>
                    {(options?.coupons ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#55647A] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-label text-[#0F2340] mb-1">Schedule (optional)</label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !title.trim() || !body.trim()}
              className="w-full h-10 rounded-[12px] bg-[#1C3A66] text-[14px] font-bold text-white hover:bg-[#152D4F] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Sending..." : scheduledAt ? "Schedule push blast" : "Send push blast now"}
            </button>
          </form>

          {/* Dispatch History */}
          <div className="lg:col-span-7 rounded-[16px] bg-white border border-[#DCE2EA] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DCE2EA] flex items-center justify-between">
              <h3 className="text-label text-[#0F2340]">Recent push dispatches</h3>
              <span className="text-[12px] text-[#55647A]">
                {dashboard?.dispatches.length ?? 0} records
              </span>
            </div>
            {loading ? (
              <div className="p-6 text-[13px] text-[#55647A]">Loading dispatches...</div>
            ) : !dashboard || dashboard.dispatches.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#55647A]">
                No push dispatches yet. Send your first targeted push blast on the left.
              </div>
            ) : (
              <div className="divide-y divide-[#DCE2EA]">
                {dashboard.dispatches.map((d) => (
                  <div key={d.id} className="px-5 py-3.5 flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-bold text-[#0F2340] truncate">{d.title}</span>
                        <span className="h-5 px-2 rounded-[4px] bg-[#F5F7FA] text-[#3F4B5E] text-[11px] font-bold">
                          {d.status}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#55647A] line-clamp-1">{d.body}</p>
                      <p className="text-[11px] text-[#7F8CA0]">
                        {d.code} · {d.audience}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tnum">
                      <p className="text-[13px] font-bold text-[#0F2340]">
                        {d.sent.toLocaleString("en-IN")} sent
                      </p>
                      <p className="text-[12px] text-[#1F7A4D] font-bold">{d.openRate} open</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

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
