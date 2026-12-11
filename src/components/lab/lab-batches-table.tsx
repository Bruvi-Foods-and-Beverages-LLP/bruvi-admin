"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { LabBatchItem } from "@/types/lab";
import { InventoryEmptyState } from "@/components/inventory/inventory-query-state";
import {
  LAB_IMAGE_FALLBACK,
  formatCount,
  formatLabPrice,
  formatPct,
  formatRating,
  labStatusStyle,
  resolveLabImage,
} from "@/lib/lab/format";

interface LabBatchesTableProps {
  batches: LabBatchItem[];
  /** Every numbered batch on record (the table may show a subset). */
  totalBatches?: number;
  backlogIdeasCount?: number;
  onPromoteClick?: (batch: LabBatchItem) => void;
}

/** Batches table (Figma 474:244485), rendered from GET /admin/lab/overview. */
export function LabBatchesTable({ batches, totalBatches, backlogIdeasCount }: LabBatchesTableProps) {
  const total = totalBatches ?? batches.length;
  const footer = [
    `Showing ${batches.length} of ${total} numbered batch${total === 1 ? "" : "es"}`,
    backlogIdeasCount !== undefined
      ? `${backlogIdeasCount} idea${backlogIdeasCount === 1 ? "" : "s"} in backlog`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="w-full rounded-[16px] border border-[#DCE2EA] bg-white overflow-hidden shadow-2xs flex flex-col">
      {/* Table Header Row (Figma 474:244486) */}
      <div className="h-9 bg-[#F5F7FA] border-b border-[#DCE2EA] px-5 flex items-center gap-4 text-[#3F4B5E] text-caption-bold uppercase tracking-wider text-[11px]">
        <div className="flex-1 min-w-[260px]">Batch</div>
        <div className="w-[140px] shrink-0">Status</div>
        <div className="w-[120px] shrink-0">Window</div>
        <div className="w-[64px] shrink-0 text-right">Stores</div>
        <div className="w-[80px] shrink-0 text-right">Sold</div>
        <div className="w-[64px] shrink-0 text-right">Rating</div>
        <div className="w-[96px] shrink-0 text-right">Buy again</div>
        <div className="w-[80px] shrink-0 text-right">Margin</div>
      </div>

      {/* Table Rows (Figma 474:244495, 474:244511, 474:244527) */}
      <div className="divide-y divide-[#DCE2EA] flex flex-col">
        {batches.length === 0 && (
          <InventoryEmptyState
            icon="flask"
            title="No Lab batches yet"
            description="Numbered batches appear here once you create one and schedule its pilot."
            actionLabel="New Lab product"
            actionHref="/lab/new"
          />
        )}
        {batches.map((item) => {
          const style = labStatusStyle(item.status);
          const buyAgainIsHigh = (item.wouldBuyAgainPct ?? 0) >= 60;
          return (
          <Link
            key={item.id}
            href={`/lab/${item.id}`}
            className="h-14 px-5 flex items-center gap-4 hover:bg-[#F5F7FA] transition-colors group cursor-pointer"
          >
            {/* Batch Info */}
            <div className="flex-1 min-w-[260px] flex items-center gap-3 overflow-hidden">
              <div className="h-10 w-10 rounded-[8px] bg-[#F5F7FA] border border-[#DCE2EA] overflow-hidden shrink-0 flex items-center justify-center">
                <Image
                  src={resolveLabImage(item.imagePath)}
                  alt={item.name}
                  width={40}
                  height={40}
                  className="object-cover w-full h-full"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = LAB_IMAGE_FALLBACK;
                  }}
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-body-s font-bold text-[#0F2340] group-hover:text-[#1C3A66] transition-colors truncate">
                  Batch {item.batchNumber} · {item.name}
                </span>
                <span className="text-caption font-medium text-[#3F4B5E]">
                  {`LAB-${item.batchNumber} · ${formatLabPrice(item.pricePaise)}`}
                </span>
              </div>
            </div>

            {/* Status Pill */}
            <div className="w-[140px] shrink-0">
              <span
                className="h-6 px-2.5 rounded-[12px] inline-flex items-center gap-1.5 text-caption font-bold whitespace-nowrap"
                style={{ backgroundColor: style.bg, color: style.color }}
              >
                <span
                  className="w-2 h-2 rounded-[4px] shrink-0"
                  style={{ backgroundColor: style.dot }}
                />
                <span>{item.statusLabel}</span>
              </span>
            </div>

            {/* Window */}
            <div className="w-[120px] text-body-s font-normal text-[#0F2340] shrink-0 truncate">
              {item.windowLabel}
            </div>

            {/* Stores */}
            <div className="w-[64px] text-right text-body-s font-semibold text-[#0F2340] shrink-0">
              {formatCount(item.storesCount)}
            </div>

            {/* Sold */}
            <div className="w-[80px] text-right text-body-s font-semibold text-[#0F2340] shrink-0">
              {item.cupsSold > 0 ? formatCount(item.cupsSold) : "—"}
            </div>

            {/* Rating */}
            <div className="w-[64px] text-right text-body-s font-bold text-[#0F2340] shrink-0">
              {formatRating(item.rating)}
            </div>

            {/* Buy Again */}
            <div
              className={`w-[96px] text-right text-body-s font-bold shrink-0 ${
                buyAgainIsHigh ? "text-[#1F7A4D]" : "text-[#3F4B5E]"
              }`}
            >
              {formatPct(item.wouldBuyAgainPct)}
            </div>

            {/* Margin */}
            <div className="w-[80px] text-right text-body-s font-semibold text-[#0F2340] shrink-0">
              {formatPct(item.marginPct)}
            </div>
          </Link>
          );
        })}
      </div>

      {/* Table Footer Row (Figma 474:244543) */}
      <div className="p-[12px_20px] flex items-center justify-between border-t border-[#DCE2EA] bg-white">
        <span className="text-body-s font-normal text-[#3F4B5E]">
          {footer}
        </span>
        <Link
          href="/lab"
          className="text-body-s font-bold text-[#1C3A66] hover:underline"
        >
          View batch archive →
        </Link>
      </div>
    </div>
  );
}

