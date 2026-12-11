import type { RecipeVersionHistoryEntry } from "@/types/recipes";

export type RecipeVersionStatus = "draft" | "pilot" | "live" | "retired";

export interface RecipeVersionRecord {
  id: string;
  versionNumber: number;
  label: string;
  status: RecipeVersionStatus;
  statusBadge: string;
  authorDateMeta: string;
  summary: string;
  costInr: number | null;
  marginPercent: number | null;
  sizeLabel: string | null;
  sizeLabels: string[];
  createdAt: string;
  reasonTitle: string | null;
  reasonDescription: string | null;
}

const fmtDate = (iso: string | null | undefined) =>
  iso
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso))
    : "";

export const sizeLabelOf = (code: string) =>
  code ? code.charAt(0).toUpperCase() + code.slice(1).toLowerCase() : code;

export function toVersionRecord(v: RecipeVersionHistoryEntry): RecipeVersionRecord {
  const status: RecipeVersionStatus =
    v.status === "LIVE"
      ? "live"
      : v.status === "PILOT"
        ? "pilot"
        : v.status === "RETIRED"
          ? "retired"
          : "draft";

  const approved = v.approvals.filter((a) => a.status === "APPROVED").length;
  const rejected = v.approvals.some((a) => a.status === "REJECTED");
  const statusBadge =
    status === "live"
      ? `Live in ${v.storesCount} stores`
      : status === "pilot"
        ? `Pilot · ${v.storesCount} stores`
        : status === "retired"
          ? `Retired ${fmtDate(v.retiredAt)}`.trim()
          : rejected
            ? "Draft · changes requested"
            : approved > 0
              ? "Draft · approved"
              : "Draft · awaiting approval";

  const when =
    status === "live"
      ? `live since ${fmtDate(v.publishedAt ?? v.createdAt)}`
      : status === "retired"
        ? `live ${fmtDate(v.publishedAt)} – ${fmtDate(v.retiredAt)}`
        : status === "pilot"
          ? `pilot since ${fmtDate(v.publishedAt)}`
          : `started ${fmtDate(v.createdAt)}`;

  return {
    id: v.id,
    versionNumber: v.versionNumber,
    label: `v${v.versionNumber}`,
    status,
    statusBadge,
    authorDateMeta: [v.createdBy, when].filter(Boolean).join(" · "),
    summary: v.summary || "No summary",
    costInr: v.costPerServe,
    marginPercent: v.marginPercent,
    sizeLabel: v.defaultSizeLabel,
    sizeLabels: v.sizeCodes.map(sizeLabelOf),
    createdAt: v.createdAt,
    reasonTitle: v.reasonTitle,
    reasonDescription: v.reasonDescription,
  };
}
