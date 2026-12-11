"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { LabBatchItem, LabPipelineColumn, LabPipelineItem, LabPipelineStage } from "@/types/lab";
import {
  LAB_IMAGE_FALLBACK,
  daysLeft,
  formatCount,
  formatLabPrice,
  formatRating,
  formatShortDate,
  resolveLabImage,
} from "@/lib/lab/format";

interface LabPipelineKanbanProps {
  columns?: LabPipelineColumn[];
}

const STAGE_ORDER: { stage: LabPipelineStage; title: string }[] = [
  { stage: "IDEA", title: "1 · Idea" },
  { stage: "RD", title: "2 · R&D" },
  { stage: "PILOT", title: "3 · Pilot" },
  { stage: "LIVE", title: "4 · Live" },
  { stage: "ENDED", title: "5 · Ended" },
];

const EMPTY_COPY: Record<LabPipelineStage, string> = {
  IDEA: "No ideas proposed yet",
  RD: "Nothing in R&D",
  PILOT: "No pilots scheduled",
  LIVE: "No batch live right now",
  ENDED: "No batches have ended yet",
};

const COLUMN =
  "flex-1 min-w-0 rounded-[16px] border border-[#DCE2EA] bg-white p-[13px] flex flex-col gap-2 min-h-[254px] shadow-2xs";
const CARD = "rounded-[16px] bg-[#F5F7FA] p-3 flex flex-col gap-0.5";

/**
 * Ideas & pipeline Kanban (Figma 474:244420), rendered from GET /admin/lab/overview → pipeline.
 * Idea and R&D columns hold ideas; Pilot, Live and Ended hold numbered batches.
 */
export function LabPipelineKanban({ columns = [] }: LabPipelineKanbanProps) {
  const byStage = new Map(columns.map((c) => [c.stage, c]));

  return (
    <div className="flex flex-col lg:flex-row gap-3 w-full">
      {STAGE_ORDER.map(({ stage, title }) => {
        const column = byStage.get(stage);
        const count = column?.count ?? 0;
        const isLive = stage === "LIVE";

        return (
          <div
            key={stage}
            className={
              isLive
                ? "w-full lg:w-[262px] shrink-0 rounded-[16px] border-[1.5px] border-[#566F2C] bg-white p-[13.5px] flex flex-col gap-2 min-h-[254px] shadow-2xs"
                : COLUMN
            }
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-caption-bold uppercase tracking-wider ${isLive ? "text-[#566F2C]" : "text-[#3F4B5E]"}`}
              >
                {column?.title ?? title}
              </span>
              <span className="text-caption font-bold text-[#55647A]">{count}</span>
            </div>

            <div className="flex flex-col gap-2">
              {!column || column.items.length === 0 ? (
                <div className="rounded-[16px] border border-dashed border-[#DCE2EA] p-3 text-caption font-medium text-[#55647A]">
                  {EMPTY_COPY[stage]}
                </div>
              ) : column.stage === "IDEA" || column.stage === "RD" ? (
                column.items.map((idea) => <IdeaCard key={idea.id} idea={idea} />)
              ) : column.stage === "PILOT" ? (
                column.items.map((batch) => <PilotCard key={batch.id} batch={batch} />)
              ) : column.stage === "LIVE" ? (
                column.items.map((batch) => <LiveCard key={batch.id} batch={batch} />)
              ) : column.stage === "ENDED" ? (
                column.items.map((batch) => <EndedCard key={batch.id} batch={batch} />)
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function IdeaCard({ idea }: { idea: LabPipelineItem }) {
  const votes = `${idea.votesCount} vote${idea.votesCount === 1 ? "" : "s"}`;
  const tasting = formatShortDate(idea.tastingDate);
  const detail =
    idea.stage === "RD"
      ? [
          typeof idea.recipeCostPaise === "number" ? `cost ${formatLabPrice(idea.recipeCostPaise)}` : null,
          tasting ? `tasting ${tasting}` : null,
        ]
          .filter(Boolean)
          .join(" · ") || votes
      : idea.proposedBy
        ? `Proposed by ${idea.proposedBy} · ${votes}`
        : votes;

  return (
    <div className={CARD}>
      <span className="text-body-s font-bold text-[#0F2340] truncate">{idea.title}</span>
      <span className="text-caption font-medium text-[#3F4B5E] truncate">{detail}</span>
    </div>
  );
}

function BatchThumb({ batch, live = false }: { batch: LabBatchItem; live?: boolean }) {
  return (
    <div
      className={`h-10 w-10 rounded-[8px] overflow-hidden shrink-0 border flex items-center justify-center ${
        live ? "bg-white/80 border-[#566F2C]/30" : "bg-white/70 border-[#DCE2EA]"
      }`}
    >
      <Image
        src={resolveLabImage(batch.imagePath)}
        alt={`Batch ${batch.batchNumber}`}
        width={40}
        height={40}
        className={live ? "object-contain w-full h-full p-0.5" : "object-cover w-full h-full"}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = LAB_IMAGE_FALLBACK;
        }}
      />
    </div>
  );
}

function PilotCard({ batch }: { batch: LabBatchItem }) {
  const stores = `${batch.storesCount} store${batch.storesCount === 1 ? "" : "s"}`;
  return (
    <Link href={`/lab/${batch.id}`} className={`${CARD} gap-2 group`}>
      <div className="flex items-center gap-2">
        <BatchThumb batch={batch} />
        <div className="flex flex-col min-w-0">
          <span className="text-caption font-bold text-[#566F2C]">Batch {batch.batchNumber}</span>
          <span className="text-body-s font-bold text-[#0F2340] group-hover:text-[#1C3A66] transition-colors truncate">
            {batch.name}
          </span>
        </div>
      </div>
      <span className="text-caption font-medium text-[#3F4B5E] truncate">
        Pilot {batch.windowLabel} · {stores}
      </span>
    </Link>
  );
}

function LiveCard({ batch }: { batch: LabBatchItem }) {
  const pct = batch.totalCups > 0 ? Math.min(100, (batch.cupsSold / batch.totalCups) * 100) : 0;
  const left = daysLeft(batch.endDate);
  return (
    <div className="rounded-[16px] bg-[#EBF1DE] p-3 flex flex-col gap-2">
      <Link href={`/lab/${batch.id}`} className="flex items-center gap-2 group">
        <BatchThumb batch={batch} live />
        <div className="flex flex-col min-w-0">
          <span className="text-caption font-bold text-[#566F2C]">
            Batch {batch.batchNumber} · {formatLabPrice(batch.pricePaise)}
          </span>
          <span className="text-body-s font-bold text-[#0F2340] group-hover:text-[#1C3A66] transition-colors truncate">
            {batch.name}
          </span>
        </div>
      </Link>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-caption">
          <span className="font-medium text-[#3F4B5E] whitespace-nowrap">
            {formatCount(batch.cupsSold)}
            {batch.totalCups > 0 ? ` of ${formatCount(batch.totalCups)}` : ""} cups
          </span>
          {left !== null && (
            <span className="font-bold text-[#0F2340] whitespace-nowrap">
              {left} day{left === 1 ? "" : "s"} left
            </span>
          )}
        </div>
        <div className="w-full h-2 rounded-[4px] bg-[#0F2340]/12 overflow-hidden">
          <div className="h-full bg-[#566F2C] rounded-[4px]" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <span className="text-caption font-medium text-[#3F4B5E] truncate">
        {batch.storesCount} store{batch.storesCount === 1 ? "" : "s"} · {batch.windowLabel}
      </span>
    </div>
  );
}

function EndedCard({ batch }: { batch: LabBatchItem }) {
  const rating = formatRating(batch.rating);
  const detail = [
    batch.statusLabel,
    rating !== "—" ? rating : null,
    batch.cupsSold > 0 ? `${formatCount(batch.cupsSold)} sold` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Link href={`/lab/${batch.id}`} className={`${CARD} group`}>
      <span className="text-body-s font-bold text-[#0F2340] group-hover:text-[#1C3A66] transition-colors truncate">
        B{batch.batchNumber} · {batch.name}
      </span>
      <span className="text-caption font-medium text-[#3F4B5E] truncate">{detail}</span>
    </Link>
  );
}
