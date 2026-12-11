import type { LabBatchItem } from "@/types/lab";

/** Shown when a batch has no hero image (or the stored one fails to load). */
export const LAB_IMAGE_FALLBACK = "/images/menu/matcha_latte.jpg";

/**
 * The backend stores Lab images as app asset paths ("assets/images/x.png"),
 * bare file names, absolute paths or full URLs. Resolve each to something the admin can load.
 */
export function resolveLabImage(imagePath: string | null | undefined): string {
  const raw = imagePath?.trim();
  if (!raw) return LAB_IMAGE_FALLBACK;
  if (/^(https?:|blob:|data:)/.test(raw)) return raw;
  if (raw.startsWith("assets/")) return raw.replace(/^assets\//, "/");
  if (raw.startsWith("/")) return raw;
  return `/images/${raw}`;
}

/** "₹260" from paise, no decimals for whole rupees. */
export function formatLabPrice(paise: number | null | undefined): string {
  const rupees = Math.round(paise ?? 0) / 100;
  return `₹${rupees.toLocaleString("en-IN", { maximumFractionDigits: rupees % 1 === 0 ? 0 : 2 })}`;
}

export function formatCount(n: number | null | undefined): string {
  return typeof n === "number" ? n.toLocaleString("en-IN") : "—";
}

export function formatPct(n: number | null | undefined): string {
  return typeof n === "number" ? `${Math.round(n)}%` : "—";
}

export function formatRating(n: number | null | undefined): string {
  return typeof n === "number" && n > 0 ? `★ ${n.toFixed(1)}` : "—";
}

export interface LabStatusStyle {
  dot: string;
  bg: string;
  color: string;
}

/** Status pill colours per Figma 474:244485 (live = green, in development = blue, ended = grey). */
export function labStatusStyle(status: LabBatchItem["status"]): LabStatusStyle {
  switch (status) {
    case "LIVE":
    case "EXTENDED":
      return { dot: "#1F7A4D", bg: "#E3F4EA", color: "#1F7A4D" };
    case "PROMOTED":
      return { dot: "#566F2C", bg: "#EBF1DE", color: "#566F2C" };
    case "IN_DEVELOPMENT":
    case "SCHEDULED":
    case "PILOT":
    case "DRAFT":
      return { dot: "#22629E", bg: "#E4F0FA", color: "#22629E" };
    default:
      return { dot: "#55647A", bg: "#F5F7FA", color: "#3F4B5E" };
  }
}

/** Whole days until the batch's end date, or null when it has none / already ended. */
export function daysLeft(endDate: string | null | undefined, now = new Date()): number | null {
  if (!endDate) return null;
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return null;
  const ms = end.getTime() - now.getTime();
  return ms < 0 ? null : Math.ceil(ms / 86_400_000);
}

/** "8 Oct" */
export function formatShortDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
