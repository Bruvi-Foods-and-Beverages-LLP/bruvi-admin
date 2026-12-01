import { apiClient } from "./client";

/**
 * Staff profile, offboarding, rota and HQ access settings.
 * Backend: bruvi_backend/src/modules/staff/management.
 */

export type AppKey = "STAFF_APP" | "POS" | "KDS" | "WAREHOUSE_APP" | "HQ_ADMIN";
export type StationCode = "bar" | "counter" | "kitchen";

export interface StaffProfile {
  id: string;
  empCode: string | null;
  name: string | null;
  roleId: string | null;
  roleCode: string | null;
  roleName: string | null;
  homeStore: { id: string; code: string; name: string } | null;
  timezone: string;
  reportsTo: { id: string; name: string } | null;
  employmentStatus: "ACTIVE" | "ON_LEAVE" | "INVITED" | "DEACTIVATED";
  status: {
    kind: "ON_SHIFT" | "ON_BREAK" | "OFF" | "LEAVE" | "INVITED" | "DEACTIVATED" | "LEAVING";
    since?: string;
    lastDay?: string;
  };
  phoneMasked: string | null;
  joinedAt: string;
  today: {
    date: string;
    shift: {
      id: string;
      start: string;
      end: string;
      breakMinutes: number;
      stationKind: string;
      stationName: string | null;
    } | null;
    attendance: {
      clockInAt: string;
      clockOutAt: string | null;
      breakStartedAt: string | null;
      breakEndedAt: string | null;
      geofenceVerified: boolean;
      geofenceDistanceM: number | null;
    } | null;
  };
  access: Array<{ appKey: AppKey; scopeLabel: string; isGranted: boolean }>;
  certifications: Array<{ id: string; title: string; issuedAt: string | null; expiresAt: string | null; status: string }>;
  documents: Array<{ id: string; title: string; fileCount: number; verifiedBy: string | null; verifiedAt: string | null }>;
  notes: Array<{ id: string; authorName: string; authorRole: string; body: string; createdAt: string }>;
  schedule: Array<{
    date: string;
    shifts: Array<{
      id: string;
      start: string;
      end: string;
      stationKind: string;
      stationName: string | null;
      status: string;
      swap: { id: string; toName: string | null } | null;
    }>;
  }>;
  offboarding: {
    id: string;
    lastDay: string;
    reason: OffboardReason;
    reasonLabel: string;
    eligibleToRehire: boolean;
  } | null;
}

export type OffboardReason = "RESIGNED_MOVING" | "RESIGNED_OTHER" | "END_OF_PROBATION" | "STORE_TRANSFER" | "TERMINATED";

export interface OffboardPreview {
  lastDay: string;
  futureShifts: number;
  appsRemoved: AppKey[];
  finalPayrollMonth: string;
  reasons: Array<{ code: OffboardReason; label: string }>;
}

export interface RotaCellShift {
  id: string;
  start: string;
  end: string;
  label: string;
  station: StationCode | null;
  status: string;
}

export interface RotaCell {
  date: string;
  kind: "shift" | "off" | "leave" | "swap";
  label: string;
  station?: StationCode | null;
  draft?: boolean;
  shifts: RotaCellShift[];
}

export interface RotaRow {
  userId: string;
  name: string;
  roleLabel: string;
  cells: RotaCell[];
}

export interface OpenShift {
  id: string;
  store: { id: string; name: string | null; code: string | null };
  date: string;
  start: string;
  end: string;
  roleLabel: string;
  station: StationCode | null;
  uncovered: boolean;
  severity: "urgent" | "warning" | "normal";
  offersSent: number;
}

export interface SwapRequest {
  id: string;
  outletId: string;
  reason: string;
  requestedAt: string;
  from: { id: string; name: string; roleLabel: string } | null;
  to: { id: string; name: string; roleLabel: string } | null;
  shift: { id: string; date: string; start: string; end: string; station: StationCode | null; hours: number } | null;
  checks: { sameRole: boolean; toIsFree: boolean; toHoursThisWeek: number; toHoursAfter: number; restHours: number | null };
}

export interface RotaWeek {
  store: { id: string; code: string; name: string; timezone: string };
  week: { start: string; end: string; today: string; days: string[] };
  summary: { staffCount: number; onShiftNow: number; scheduledHours: number; draftShifts: number; openShifts: number };
  rows: RotaRow[];
  coverage: {
    date: string;
    hasTargets: boolean;
    hours: Array<{ hour: number; scheduled: number; needed: number | null; isNow: boolean }>;
  };
  openShifts: OpenShift[];
  swaps: SwapRequest[];
}

export interface ShiftCandidate {
  userId: string;
  name: string;
  roleLabel: string;
  sameRole: boolean;
  hoursThisWeek: number;
  hoursIfTaken: number;
  offerStatus: string | null;
}

export interface HqAccess {
  hqRoles: Array<{ id: string; code: string; name: string; subtitle: string; people: number; twoFactorEnrolled: number }>;
  settings: {
    googleSsoEnabled: boolean;
    enforceTwoFactor: boolean;
    storeStaffPinLogin: boolean;
    hqIdleTimeoutMinutes: number;
    maxSessionHours: number;
    ipAllowListEnabled: boolean;
    updatedAt: string;
  };
  staffWithPin: number;
  ipRanges: Array<{ id: string; cidr: string; label: string; appliesTo: string[] }>;
  enforced: { googleSso: boolean; twoFactor: boolean; sessionTimeouts: boolean; ipAllowList: boolean };
}

export interface TimesheetRow {
  userId: string;
  name: string;
  roleLabel: string;
  employeeCode: string | null;
  store: string | null;
  scheduledHours: number;
  workedHours: number;
  overtimeHours: number;
  lateClockIns: number;
  flags: string[];
  status: "APPROVED" | "TO_APPROVE" | "FIX_NEEDED";
  canApprove: boolean;
  exportedAt: string | null;
}

export interface TimesheetPeriod {
  period: { start: string; end: string };
  summary: {
    people: number;
    toApprove: number;
    workedHours: number;
    overtimeHours: number;
    lateClockIns: number;
    labourCostPaise: number | null;
  };
  rows: TimesheetRow[];
}

const ADMIN = "/v1/admin";

export const StaffManagementApi = {
  getProfile(userId: string) {
    return apiClient.get<StaffProfile>(`${ADMIN}/staff/${encodeURIComponent(userId)}/profile`);
  },
  previewOffboarding(userId: string, lastDay: string) {
    return apiClient.get<OffboardPreview>(`${ADMIN}/staff/${encodeURIComponent(userId)}/offboarding/preview`, {
      params: { lastDay },
    });
  },
  offboard(userId: string, body: { lastDay: string; reason: OffboardReason; eligibleToRehire: boolean }) {
    return apiClient.post<{ offboardingId: string; shiftsReopened: number; accessEnded: boolean }>(
      `${ADMIN}/staff/${encodeURIComponent(userId)}/offboard`,
      body,
    );
  },
  cancelOffboarding(userId: string) {
    return apiClient.delete<{ cancelled: boolean; shiftsStillOpen: number }>(
      `${ADMIN}/staff/${encodeURIComponent(userId)}/offboarding`,
    );
  },

  listRotaStores() {
    return apiClient.get<{ stores: Array<{ id: string; code: string; name: string; city: string; canEdit: boolean }> }>(
      `${ADMIN}/staff/rota/stores`,
    );
  },
  getRota(outletId: string, weekOf?: string) {
    return apiClient.get<RotaWeek>(`${ADMIN}/staff/rota`, { params: { outletId, weekOf } });
  },
  copyPreviousWeek(outletId: string, weekStart: string) {
    return apiClient.post<{ copied: number; skipped: number }>(`${ADMIN}/staff/rota/copy-previous-week`, { outletId, weekStart });
  },
  publishRota(outletId: string, weekStart: string) {
    return apiClient.post<{ publishedCount: number; weekStart: string }>(`${ADMIN}/staff/rota/publish`, { outletId, weekStart });
  },
  shiftCandidates(shiftId: string) {
    return apiClient.get<{ shift: RotaCellShift & { date: string; roleLabel: string; store: { id: string; name: string } }; candidates: ShiftCandidate[] }>(
      `${ADMIN}/staff/rota/open-shifts/${encodeURIComponent(shiftId)}/candidates`,
    );
  },
  offerShift(shiftId: string, userIds: string[], bonusPaise: number) {
    return apiClient.post<{ offered: number }>(`${ADMIN}/staff/rota/open-shifts/${encodeURIComponent(shiftId)}/offers`, {
      userIds,
      bonusPaise,
    });
  },
  decideSwap(swapId: string, decision: "APPROVED" | "DECLINED") {
    return apiClient.post<{ swapId: string; decision: string }>(`${ADMIN}/staff/rota/swaps/${encodeURIComponent(swapId)}/decision`, {
      decision,
    });
  },

  getTimesheets(periodOf?: string, outletId?: string) {
    return apiClient.get<TimesheetPeriod>(`${ADMIN}/staff/timesheets`, { params: { periodOf, outletId } });
  },
  approveTimesheet(userId: string, periodStart: string) {
    return apiClient.post<{ approved: boolean }>(`${ADMIN}/staff/timesheets/${encodeURIComponent(userId)}/approve`, { periodStart });
  },
  exportTimesheets(periodOf: string, mode: "approved_only" | "all", outletId?: string) {
    return apiClient.get<{ filename: string; count: number; csv: string }>(`${ADMIN}/staff/timesheets/export`, {
      params: { periodOf, mode, outletId },
    });
  },

  getHqAccess() {
    return apiClient.get<HqAccess>(`${ADMIN}/settings/hq-access`);
  },
  updateHqAccess(patch: Partial<Omit<HqAccess["settings"], "updatedAt">>) {
    return apiClient.patch<HqAccess["settings"]>(`${ADMIN}/settings/hq-access`, patch);
  },
  addIpRange(cidr: string, label: string) {
    return apiClient.post<HqAccess["ipRanges"][number]>(`${ADMIN}/settings/hq-access/ip-ranges`, { cidr, label });
  },
  removeIpRange(id: string) {
    return apiClient.delete<{ removed: boolean }>(`${ADMIN}/settings/hq-access/ip-ranges/${encodeURIComponent(id)}`);
  },
};

/** The message the backend sent with an error, or a fallback. */
export function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "response" in error) {
    const message = (error as { response?: { message?: string | string[] } }).response?.message;
    if (Array.isArray(message)) return message[0] ?? fallback;
    if (message) return message;
  }
  return fallback;
}

// ---------------------------------------------------------------------------
// Formatting shared by the staff screens
// ---------------------------------------------------------------------------

/** "06:30:00" → "6:30 am" */
export function clock(time: string | null | undefined): string {
  if (!time) return "—";
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
}

/** An ISO timestamp as a local clock time in a time zone: "6:29 am" */
export function clockAt(iso: string | null | undefined, timeZone: string): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone }).format(new Date(iso)).toLowerCase();
}

/** "2026-12-01" → "Tue 1" */
export function dayLabel(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return `${new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" }).format(d)} ${d.getUTCDate()}`;
}

/** "2026-12-01" → "Tue 1 Dec" */
export function dayMonth(date: string): string {
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`))
    .replace(",", "");
}

export function initialsOf(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
