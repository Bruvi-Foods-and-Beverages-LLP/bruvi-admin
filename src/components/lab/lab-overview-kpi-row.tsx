"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { LabOverviewStats, LabBatchItem } from "@/types/lab";

interface LabOverviewKpiRowProps {
  stats?: LabOverviewStats;
  liveBatch?: LabBatchItem | null;
}

export function LabOverviewKpiRow({ stats, liveBatch }: LabOverviewKpiRowProps) {
  const soldCount = stats?.batchSold ?? liveBatch?.cupsSold ?? 0;
  const avgRating = stats?.avgRating ?? liveBatch?.rating ?? 0;
  const totalRatings = stats?.totalRatings ?? liveBatch?.ratingCount ?? 0;
  const wouldBuyAgain = stats?.wouldBuyAgainPct ?? liveBatch?.wouldBuyAgainPct ?? 0;
  const vsPreviousPct = stats?.vsPreviousPct ?? 0;
  const promoteBar = stats?.promoteBarPct ?? 60;

  // Resolve image for live batch card
  const rawImage = liveBatch?.imagePath || "/images/bruvi_lab_tonic.png";
  const imageSrc = rawImage.startsWith("assets/")
    ? rawImage.replace(/^assets\//, "/")
    : rawImage.startsWith("/")
    ? rawImage
    : `/images/${rawImage}`;

  return (
    <div className="flex flex-col lg:flex-row gap-4 w-full">
      {/* 1. Live Now Featured Card */}
      {liveBatch ? (
        <Link
          href={`/lab/${liveBatch.id}`}
          className="w-full lg:w-[333px] shrink-0 rounded-[16px] bg-[#EBF1DE] p-[16px_20px] flex items-center gap-4 transition-transform hover:scale-[1.01] shadow-2xs group"
        >
          <div className="h-14 w-14 rounded-[12px] bg-white/70 overflow-hidden shrink-0 flex items-center justify-center border border-[#566F2C]/20 relative">
            <Image
              src={imageSrc}
              alt={liveBatch.name}
              width={56}
              height={56}
              className="object-contain w-full h-full p-1"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/images/menu/matcha_latte.jpg";
              }}
            />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <span className="text-label font-bold text-[#566F2C] whitespace-nowrap">
              {`Live now · Batch ${liveBatch.batchNumber}`}
            </span>
            <span className="text-heading-s font-extrabold text-[#0F2340] leading-tight truncate">
              {liveBatch.name}
            </span>
            <span className="text-caption font-medium text-[#3F4B5E] whitespace-nowrap truncate">
              {liveBatch.windowLabel || liveBatch.statusLabel} · {liveBatch.storesCount} stores
            </span>
          </div>
        </Link>
      ) : (
        <Link
          href="/lab/new"
          className="w-full lg:w-[333px] shrink-0 rounded-[16px] bg-[#F5F7FA] border border-dashed border-[#BCC6D3] p-[16px_20px] flex flex-col justify-center gap-1 hover:bg-[#EBEFF4] transition-colors"
        >
          <span className="text-label font-bold text-[#55647A]">No live Lab batch</span>
          <span className="text-caption text-[#7F8CA0]">
            Launch a pilot batch to show it live on the app home screen.
          </span>
        </Link>
      )}

      {/* 2. Batch Sold KPI */}
      <div className="flex-1 min-w-0 rounded-[16px] border border-[#DCE2EA] bg-white p-[17px_21px] flex flex-col justify-between shadow-2xs">
        <span className="text-label font-bold text-[#3F4B5E]">
          {liveBatch ? `Batch ${liveBatch.batchNumber} sold` : "Batch sold"}
        </span>
        <div className="text-price-l text-[#0F2340] tracking-[-0.96px] leading-[38px] my-0.5">
          {liveBatch ? soldCount.toLocaleString() : "—"}
        </div>
        <div className={`text-caption font-bold ${vsPreviousPct >= 0 ? "text-[#1F7A4D]" : "text-[#B45309]"}`}>
          {liveBatch ? `${vsPreviousPct >= 0 ? "▲" : "▼"} ${Math.abs(vsPreviousPct)}% vs previous batch` : "No active pilot"}
        </div>
      </div>

      {/* 3. Avg Rating KPI */}
      <div className="flex-1 min-w-0 rounded-[16px] border border-[#DCE2EA] bg-white p-[17px_21px] flex flex-col justify-between shadow-2xs">
        <span className="text-label font-bold text-[#3F4B5E]">Avg rating</span>
        <div className="text-price-l text-[#0F2340] tracking-[-0.96px] leading-[38px] my-0.5">
          {liveBatch && totalRatings > 0 ? avgRating.toFixed(1) : "—"}
        </div>
        <div className="text-caption font-medium text-[#3F4B5E]">
          {liveBatch ? `${totalRatings.toLocaleString()} ratings` : "No active ratings"}
        </div>
      </div>

      {/* 4. Would Buy Again KPI */}
      <div className="flex-1 min-w-0 rounded-[16px] border border-[#DCE2EA] bg-white p-[17px_21px] flex flex-col justify-between shadow-2xs">
        <span className="text-label font-bold text-[#3F4B5E]">Would buy again</span>
        <div className="text-price-l text-[#0F2340] tracking-[-0.96px] leading-[38px] my-0.5">
          {liveBatch && totalRatings > 0 ? `${wouldBuyAgain}%` : "—"}
        </div>
        <div className="text-caption font-medium text-[#3F4B5E]">
          Promote bar: {promoteBar}%
        </div>
      </div>
    </div>
  );
}

