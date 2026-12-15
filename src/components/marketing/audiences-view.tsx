"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Users, Megaphone } from "lucide-react";
import { SegmentsApi, type SegmentSummary } from "@/lib/api/segments";
import { SegmentBuilderModal } from "@/components/customers/segments/segment-builder-modal";
import { useAppDispatch } from "@/store";
import { targetSegment } from "@/store/slices/marketing-slice";

export function AudiencesView() {
  const dispatch = useAppDispatch();
  const [segments, setSegments] = useState<SegmentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await SegmentsApi.list();
      setSegments(res.segments ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load audience segments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="w-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-[#0F2340]">
            Audience segments
          </h2>
          <p className="text-[13px] text-[#55647A]">
            Live customer cohorts evaluated from orders, wallet, loyalty &amp; BRUVI Club
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="h-9 px-3 rounded-[12px] border border-[#DCE2EA] bg-white text-[13px] font-bold text-[#0F2340] hover:bg-[#F5F7FA] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setBuilderOpen(true)}
            className="h-9 px-3.5 rounded-[12px] bg-[#1C3A66] text-[13px] font-bold text-white hover:bg-[#152D4F] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New segment
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[140px] rounded-[16px] bg-white border border-[#DCE2EA] animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-[16px] bg-white border border-[#DCE2EA] p-8 text-center">
          <p className="text-[14px] text-[#C0352B] font-bold">{error}</p>
        </div>
      ) : segments.length === 0 ? (
        <div className="rounded-[16px] bg-white border border-[#DCE2EA] p-10 text-center flex flex-col items-center gap-1.5">
          <Users className="w-6 h-6 text-[#7F8CA0]" />
          <p className="text-[14px] font-bold text-[#0F2340]">No data record</p>
          <p className="text-[13px] text-[#55647A]">No audience segments configured yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {segments.map((seg) => (
            <div
              key={seg.id}
              className="rounded-[16px] bg-white border border-[#DCE2EA] p-5 flex flex-col justify-between gap-4 hover:border-[#BCC6D3] transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-extrabold text-[#0F2340] truncate">{seg.name}</span>
                  <span className="h-5 px-2 rounded-[4px] bg-[#F5F7FA] text-[#55647A] text-[11px] font-bold shrink-0">
                    {seg.builtIn ? "Built-in" : "Custom"}
                  </span>
                </div>
                <p className="text-[13px] text-[#55647A] line-clamp-2">{seg.description}</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#F0F2F5]">
                <div className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0F2340] tnum">
                  <Users className="w-4 h-4 text-[#1C3A66]" />
                  {seg.memberCount.toLocaleString("en-IN")} customers
                </div>
                <button
                  type="button"
                  onClick={() => dispatch(targetSegment({ id: seg.id, name: seg.name }))}
                  className="h-7 px-2.5 rounded-[10px] border border-[#DCE2EA] bg-white hover:bg-[#F5F7FA] text-[12px] font-bold text-[#1C3A66] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Megaphone className="w-3.5 h-3.5" />
                  Target
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <SegmentBuilderModal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        onCreated={() => void load()}
      />
    </div>
  );
}
