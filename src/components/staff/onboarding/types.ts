import type {
  HireDraft,
  HireDraftPatch,
  HireableStore,
  OnboardingOptions,
  OnboardingRole,
  StoreContext,
} from "@/lib/api/staff-onboarding";

export type OnboardingStep = 1 | 2 | 3 | 4 | 5;

/** What every wizard step receives. */
export interface StepProps {
  hire: HireDraft;
  options: OnboardingOptions;
  stores: HireableStore[];
  /** Null until a home store is chosen (or while it loads). */
  context: StoreContext | null;
  /** Field errors: refused saves, plus step errors once the step was attempted. */
  errors: Record<string, string>;
  onChange: (patch: HireDraftPatch, opts?: { immediate?: boolean }) => void;
}

export function roleOf(options: OnboardingOptions, roleId: string | null): OnboardingRole | null {
  return options.roles.find((r) => r.id === roleId) ?? null;
}

/** Applies to the role when the list is empty or names it. */
export function appliesToRole(roleIds: string[], roleId: string | null): boolean {
  return roleIds.length === 0 || (!!roleId && roleIds.includes(roleId));
}

export function firstNameOf(hire: Pick<HireDraft, "preferredName" | "fullName">): string {
  return hire.preferredName?.trim() || hire.fullName?.trim().split(/\s+/)[0] || "they";
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const longDateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const monthFmt = new Intl.DateTimeFormat("en-IN", { month: "long", timeZone: "UTC" });

/** "2026-12-14" → "Mon 14 Dec" */
export function formatDay(iso: string | null): string {
  if (!iso) return "—";
  return dateFmt.format(new Date(`${iso}T00:00:00Z`)).replace(",", "");
}

/** "2026-12-14" → "14 Dec 2026" */
export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return longDateFmt.format(new Date(`${iso}T00:00:00Z`));
}

export function monthName(iso: string | null): string | null {
  return iso ? monthFmt.format(new Date(`${iso}T00:00:00Z`)) : null;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "07:00:00" → "7 am", "15:30:00" → "3:30 pm" */
export function formatTime(time: string | null): string | null {
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 || 12;
  return m ? `${hour}:${String(m).padStart(2, "0")} ${suffix}` : `${hour} ${suffix}`;
}

/** Paise → "₹19,500" (no decimals when whole rupees). */
export function rupees(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return "—";
  const r = paise / 100;
  return `₹${r.toLocaleString("en-IN", { maximumFractionDigits: Number.isInteger(r) ? 0 : 2 })}`;
}

/** "+919820411214" → "+91 98204 11214" for display while editing. */
export function formatPhone(e164: string | null): string {
  if (!e164) return "";
  if (e164.startsWith("+91") && e164.length === 13) return `+91 ${e164.slice(3, 8)} ${e164.slice(8)}`;
  return e164;
}

/** "+919820411214" → "+91 98 • • • • • 214" */
export function maskPhoneDisplay(e164: string | null): string {
  if (!e164) return "—";
  const digits = e164.replace(/\D/g, "");
  if (digits.length >= 10) return `+91 ${digits.slice(-10, -8)} • • • • • ${digits.slice(-3)}`;
  return e164;
}

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "")).toUpperCase();
}

export const APP_LABELS: Record<string, string> = {
  STAFF_APP: "Staff app",
  KDS: "KDS",
  POS: "POS",
  WAREHOUSE_APP: "Warehouse app",
  HQ_ADMIN: "HQ Admin",
};
