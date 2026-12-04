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
  /** The whole number, e.g. "+91 98204 11214". */
  phone: string | null;
  joinedAt: string;
  pinSet?: boolean;
  pinSetAt?: string | null;
  onboardingCompletedAt?: string | null;
  /** Their staff app sign-in: the bound phone and when the app was last opened. */
  staffApp?:
    | { signedIn: false }
    | {
        signedIn: true;
        platform: "ios" | "android" | "other";
        model: string | null;
        appVersion: string | null;
        signedInAt: string;
        lastSeenAt: string;
      };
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
  documents: StaffDocument[];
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

export type StationKind = "Bar" | "Counter" | "Kitchen";
export type ShiftStatus = "DRAFT" | "PUBLISHED" | "OPEN" | "LEAVE" | "CANCELLED";

export interface RotaCellShift {
  id: string;
  start: string;
  end: string;
  label: string;
  station: StationCode | null;
  status: ShiftStatus;
  /** What the shift editor opens with. */
  userId: string | null;
  date: string | null;
  breakMinutes: number | null;
  stationKind: StationKind;
  roleLabel: string | null;
  note: string | null;
  templateId: string | null;
  published: boolean;
  changedAfterPublish: boolean;
  /** For started, published shifts: did the person clock in on time. */
  attendance?: "on_time" | "late" | "not_in" | "no_show" | null;
}

/** The shift editor's form, as the server takes it. `userId: null` = an open shift. */
export interface ShiftForm {
  userId: string | null;
  date: string;
  start: string;
  end: string;
  breakMinutes: number;
  station: StationKind;
  roleLabel: string;
  note?: string | null;
  templateId?: string | null;
  confirm?: boolean;
}

export interface ShiftRuleProblem {
  code: string;
  message: string;
}

export interface ShiftCheck {
  blocks: ShiftRuleProblem[];
  warnings: ShiftRuleProblem[];
  hours: number;
  weekHours: number;
}

export interface ShiftTemplate {
  id: string;
  name: string;
  start: string;
  end: string;
  breakMinutes: number;
  station: StationKind;
  roleLabel: string;
  sortOrder: number;
}

export type ShiftTemplateForm = Omit<ShiftTemplate, "id" | "sortOrder"> & { sortOrder?: number };

export interface CoverageTarget {
  weekday: number;
  hour: number;
  needed: number;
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
  /** Staff who asked for this shift in the app, waiting for a manager. */
  claims?: Array<{ id: string; userId: string; name: string; at: string }>;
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
  /** Shifts with nobody on them yet, by day. */
  openRow: Array<{ date: string; shifts: RotaCellShift[] }>;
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

export type StaffDocType = "id_proof" | "pan" | "uan" | "bank";

/** One staff document. The full number is never in here: reveal it per document (audited). */
export interface StaffDocument {
  id: string;
  docType: StaffDocType | "offer_letter" | null;
  title: string;
  fileCount: number;
  /** A photo or PDF was added; open it with StaffManagementApi.documentFile. */
  hasFile?: boolean;
  fileMimeType?: string | null;
  submittedAt?: string | null;
  maskedValue: string | null;
  /** pending · waiting (submitted for HR) · skipped · verified · rejected */
  status: "pending" | "waiting" | "skipped" | "verified" | "rejected";
  idType: "aadhaar" | "passport" | "driving_licence" | null;
  hasNumber: boolean;
  rejectReason: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  updatedAt: string | null;
}

const ADMIN = "/v1/admin";

export const StaffManagementApi = {
  getProfile(userId: string) {
    return apiClient.get<StaffProfile>(`${ADMIN}/staff/${encodeURIComponent(userId)}/profile`);
  },
  /** The full ID, PAN, UAN or bank number. Role-checked per document type; recorded. */
  revealDocument(userId: string, docType: StaffDocType) {
    return apiClient.get<{ docType: StaffDocType; value: string; details: Record<string, string>; hasFile: boolean }>(
      `${ADMIN}/staff/${encodeURIComponent(userId)}/documents/${docType}/reveal`,
    );
  },
  /** The photo or PDF behind a document, never via a public link. Role-checked and recorded. */
  documentFile(userId: string, docType: StaffDocType) {
    return apiClient.get<Blob>(`${ADMIN}/staff/${encodeURIComponent(userId)}/documents/${docType}/file`, {
      responseType: "blob",
      timeoutMs: 30_000,
    });
  },
  reviewDocument(userId: string, docType: StaffDocType, decision: "verified" | "rejected", reason?: string) {
    return apiClient.post<{ docType: StaffDocType; status: string }>(
      `${ADMIN}/staff/${encodeURIComponent(userId)}/documents/${docType}/review`,
      reason ? { decision, reason } : { decision },
    );
  },
  /** HR adds the bank account; only Finance can see it in full afterwards. */
  setBank(userId: string, input: { accountHolder: string; accountNumber: string; ifsc: string }) {
    return apiClient.put<{ docType: "bank"; status: string; maskedValue: string }>(
      `${ADMIN}/staff/${encodeURIComponent(userId)}/documents/bank`,
      input,
    );
  },
  /** The full number behind the staff list's eye button. Each reveal is recorded. */
  revealPhone(userId: string) {
    return apiClient.get<{ phone: string | null }>(`${ADMIN}/staff/${encodeURIComponent(userId)}/phone`);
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
  decideClaim(shiftId: string, claimId: string, decision: "APPROVED" | "DECLINED", confirm = false) {
    return apiClient.post<{ outcome: string; status?: string }>(
      `${ADMIN}/staff/rota/open-shifts/${encodeURIComponent(shiftId)}/claims/${encodeURIComponent(claimId)}/decision`,
      { decision, ...(confirm ? { confirm: true } : {}) },
    );
  },
  decideSwap(swapId: string, decision: "APPROVED" | "DECLINED") {
    return apiClient.post<{ swapId: string; decision: string }>(`${ADMIN}/staff/rota/swaps/${encodeURIComponent(swapId)}/decision`, {
      decision,
    });
  },

  checkShift(outletId: string, form: ShiftForm, shiftId?: string) {
    return apiClient.post<ShiftCheck>(`${ADMIN}/staff/rota/shifts/check`, { ...stripConfirm(form), outletId, shiftId });
  },
  createShift(outletId: string, form: ShiftForm) {
    return apiClient.post<{ shift: RotaCellShift; warnings: ShiftRuleProblem[] }>(`${ADMIN}/staff/rota/shifts`, { ...form, outletId });
  },
  updateShift(shiftId: string, form: ShiftForm) {
    return apiClient.patch<{ shift: RotaCellShift; warnings: ShiftRuleProblem[] }>(
      `${ADMIN}/staff/rota/shifts/${encodeURIComponent(shiftId)}`,
      form,
    );
  },
  /** Deletes an unpublished shift; a published one is cancelled and needs a reason. */
  removeShift(shiftId: string, reason?: string) {
    return apiClient.delete<{ shiftId: string; outcome: "deleted" | "cancelled" }>(
      `${ADMIN}/staff/rota/shifts/${encodeURIComponent(shiftId)}`,
      { body: JSON.stringify(reason ? { reason } : {}) },
    );
  },
  listShiftTemplates(outletId: string) {
    return apiClient.get<{ templates: ShiftTemplate[] }>(`${ADMIN}/staff/rota/templates`, { params: { outletId } });
  },
  createShiftTemplate(outletId: string, form: ShiftTemplateForm) {
    return apiClient.post<{ template: ShiftTemplate }>(`${ADMIN}/staff/rota/templates`, { ...form, outletId });
  },
  updateShiftTemplate(templateId: string, form: Partial<ShiftTemplateForm>) {
    return apiClient.patch<{ template: ShiftTemplate }>(`${ADMIN}/staff/rota/templates/${encodeURIComponent(templateId)}`, form);
  },
  removeShiftTemplate(templateId: string) {
    return apiClient.delete<{ templateId: string; removed: boolean }>(`${ADMIN}/staff/rota/templates/${encodeURIComponent(templateId)}`);
  },
  getCoverageTargets(outletId: string) {
    return apiClient.get<{ targets: CoverageTarget[] }>(`${ADMIN}/staff/rota/coverage-targets`, { params: { outletId } });
  },
  setCoverageTargets(outletId: string, targets: CoverageTarget[]) {
    return apiClient.put<{ saved: number }>(`${ADMIN}/staff/rota/coverage-targets`, { outletId, targets });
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
/** The live check runs the rules as they are; confirming is only for a save. */
function stripConfirm(form: ShiftForm): Omit<ShiftForm, "confirm"> {
  const rest: ShiftForm = { ...form };
  delete rest.confirm;
  return rest;
}

/** The server's error code ("SHIFT_OVERLAP") and details, when it sent them. */
export function errorDetail(error: unknown): { code: string | null; details: Record<string, unknown> | null } {
  const response =
    error && typeof error === "object" && "response" in error
      ? (error as { response?: { code?: string; details?: Record<string, unknown> } }).response
      : undefined;
  return { code: response?.code ?? null, details: response?.details ?? null };
}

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
