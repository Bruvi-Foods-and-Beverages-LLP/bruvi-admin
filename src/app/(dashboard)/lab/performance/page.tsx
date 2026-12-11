"use client";

import * as React from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchLabPerformance } from "@/store/slices/lab-slice";
import { LabHeader } from "@/components/lab/lab-header";
import { BatchesComparisonTable } from "@/components/lab/batches-comparison-table";
import { ConversionFunnelCard } from "@/components/lab/conversion-funnel-card";
import { GraduationDecisionCard } from "@/components/lab/graduation-decision-card";
import {
  PromoteToMenuModal,
  ExtendWindowDialog,
} from "@/components/lab/batch-actions-dialogs";
import { Download, Award, Loader2 } from "lucide-react";

/**
 * A093 Lab Performance Analytics Page (Figma 474:245363)
 * Cross-batch comparison, 4-stage conversion funnel, and graduation checklist.
 */
export default function LabPerformancePage() {
  const dispatch = useAppDispatch();
  const { performance, isLoading, error } = useAppSelector((state) => state.lab);

  const [isPromoteOpen, setIsPromoteOpen] = React.useState(false);
  const [isExtendOpen, setIsExtendOpen] = React.useState(false);

  React.useEffect(() => {
    dispatch(fetchLabPerformance());
  }, [dispatch]);

  const batches = performance?.batches || [];
  const funnel = performance?.conversionFunnel || [];
  const decision = performance?.decision ?? null;
  const targetBatch = performance?.targetBatch ?? null;

  /** CSV of the comparison table exactly as the API returned it. */
  const exportCsv = () => {
    const cell = (v: string | number | null | undefined) => {
      const text = v === null || v === undefined ? "" : String(v);
      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const rows = [
      ["Batch", "Name", "Status", "Stores", "Cups sold", "Cups/store/day", "Avg rating", "Would buy again %", "Margin %", "Reorder rate %"],
      ...batches.map((b) => [
        b.batchNumber, b.name, b.status, b.storesCount, b.cupsSold, b.cupsPerStorePerDay,
        b.avgRating, b.wouldBuyAgainPct, b.marginPct, b.reorderRatePct,
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bruvi_lab_performance_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-16">
      {/* 1. Header with Export CSV & Promote Actions */}
      <LabHeader
        backHref="/lab"
        overline="BRUVI LAB · SENSORY ANALYTICS"
        title="Lab Performance"
        description="Compare cross-batch performance, conversion funnels, and graduation readiness to permanent menu."
        actions={
          <>
            <button
              type="button"
              onClick={exportCsv}
              disabled={batches.length === 0}
              className="h-9 px-4 rounded-[12px] border border-[#dce2ea] bg-white hover:bg-[#f5f7fa] text-label text-[#0F2340] flex items-center gap-2 transition-colors cursor-pointer shadow-2xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download className="h-4 w-4 text-[#55647A]" />
              <span>Export CSV</span>
            </button>
            {targetBatch && (
              <button
                type="button"
                onClick={() => setIsPromoteOpen(true)}
                className="h-9 px-4 rounded-[12px] bg-[#1C3A66] hover:bg-[#0F2340] text-label text-white flex items-center gap-2 transition-colors cursor-pointer shadow-2xs"
              >
                <Award className="h-4 w-4 text-white" />
                <span>Promote Batch {targetBatch.batchNumber}</span>
              </button>
            )}
          </>
        }
      />

      {error && (
        <div className="p-4 rounded-[12px] bg-[#FEE2E2] border border-[#FCA5A5] text-body-s text-[#B91C1C]">
          {error}
        </div>
      )}

      {isLoading && !performance ? (
        <div className="py-20 flex flex-col items-center justify-center text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#1C3A66] mb-3" />
          <p className="text-label text-[#55647A]">Loading cross-batch sensory analytics...</p>
        </div>
      ) : (
        <>
          {/* 2. Last 3 Batches Comparison Table (Figma 474:245380) */}
          <BatchesComparisonTable batches={batches} />

          {/* 3. 2-Column Funnel & Decision Checklist (Figma 474:245450) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
            {/* Left Column (7 cols ~ 660px) */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <ConversionFunnelCard
                stages={funnel}
                batchName={targetBatch ? `Batch ${targetBatch.batchNumber}` : undefined}
              />
            </div>

            {/* Right Column (5 cols ~ 450px) */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {decision && (
                <GraduationDecisionCard
                  decision={decision}
                  onPromoteClick={targetBatch ? () => setIsPromoteOpen(true) : undefined}
                  onExtendClick={targetBatch ? () => setIsExtendOpen(true) : undefined}
                />
              )}
            </div>
          </div>
        </>
      )}

      {/* Action Modals — act on the batch the decision is about */}
      {targetBatch && (
        <>
          <PromoteToMenuModal
            key={`promote-${targetBatch.id}`}
            batch={targetBatch}
            isOpen={isPromoteOpen}
            onClose={() => setIsPromoteOpen(false)}
            onSuccess={() => dispatch(fetchLabPerformance())}
          />

          <ExtendWindowDialog
            batch={targetBatch}
            isOpen={isExtendOpen}
            onClose={() => setIsExtendOpen(false)}
            onSuccess={() => dispatch(fetchLabPerformance())}
          />
        </>
      )}
    </div>
  );
}

