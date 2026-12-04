"use client";

import * as React from "react";
import { OrderStatus } from "@/types/orders";
import { cn } from "@/lib/utils/cn";

interface OrderStatusBadgeProps {
  status: OrderStatus | string;
  className?: string;
}

/**
 * Normalizes backend status values into exact Figma-conforming display labels
 */
function formatStatusLabel(rawStatus: string): string {
  if (!rawStatus) return "—";
  const s = rawStatus.trim();
  const lower = s.toLowerCase();
  
  if (lower === "pending_payment" || lower === "pending payment") return "Pending payment";
  if (lower === "new" || lower === "placed") return "New";
  if (lower === "accepted") return "Accepted";
  if (lower === "confirmed") return "Preparing";
  if (lower === "preparing") return "Preparing";
  if (lower === "ready") return "Ready";
  if (lower === "completed") return "Completed";
  if (lower === "cancelled" || lower === "canceled") return "Cancelled";
  if (lower === "part_refund" || lower === "part refund" || lower === "partially_refunded") return "Part refund";
  if (lower === "refunded") return "Refunded";
  if (lower === "delayed") return "Delayed";
  if (lower.startsWith("delayed")) return s;
  
  // Format snake_case to Title case fallback
  return s
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export const ORDER_STATUS_STYLE: Record<string, { badge: string; dot: string }> = {
  New: { badge: "bg-[#e4f0fa] text-[#22629e]", dot: "bg-[#22629e]" },
  Accepted: { badge: "bg-[#ebe9fe] text-[#4c35b5]", dot: "bg-[#4c35b5]" },
  Preparing: { badge: "bg-[#fdf0d8] text-[#9a5b00]", dot: "bg-[#9a5b00]" },
  Ready: { badge: "bg-[#dff5f2] text-[#0f6b60]", dot: "bg-[#0f6b60]" },
  "Out for delivery": { badge: "bg-[#e0f2fe] text-[#0369a1]", dot: "bg-[#0369a1]" },
  Completed: { badge: "bg-[#e3f4ea] text-[#1f7a4d]", dot: "bg-[#1f7a4d]" },
  Delayed: { badge: "bg-[#fce8e6] text-[#c0352b]", dot: "bg-[#c0352b]" },
  Cancelled: { badge: "bg-[#fdecec] text-[#b42318]", dot: "bg-[#b42318]" },
  "Part refund": { badge: "bg-[#fff1e6] text-[#b54708]", dot: "bg-[#b54708]" },
  Refunded: { badge: "bg-[#f3e8ff] text-[#6b21a8]", dot: "bg-[#6b21a8]" },
  "Pending payment": { badge: "bg-[#fef9c3] text-[#854d0e]", dot: "bg-[#854d0e]" },
};

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  const displayLabel = formatStatusLabel(status);

  const styleClasses = displayLabel.startsWith("Delayed")
    ? ORDER_STATUS_STYLE.Delayed.badge
    : (ORDER_STATUS_STYLE[displayLabel]?.badge ?? "bg-[#f5f7fa] text-[#3f4b5e]");

  return (
    <div
      className={cn(
        "inline-flex h-6 items-center rounded-[12px] px-2 font-sans font-bold text-[12px] leading-4 select-none whitespace-nowrap [font-variation-settings:'wght'_700]",
        styleClasses,
        className
      )}
    >
      <span>{displayLabel}</span>
    </div>
  );
}

