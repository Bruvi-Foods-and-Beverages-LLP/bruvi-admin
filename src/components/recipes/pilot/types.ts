import type { RecipePilotSummary } from "@/types/recipes";

/** Pilot summary from the backend plus what happened on this page. */
export type PilotResultsState = Omit<RecipePilotSummary, "status"> & {
  status: "active" | "ended" | "rolled_out" | "rolled_back";
};

export const dash = (v: string | number | null | undefined) => (v === null || v === undefined || v === "" ? "—" : String(v));

export const fmtShortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(
    new Date(iso)
  );
