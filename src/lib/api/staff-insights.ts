import { apiClient } from "./client";

/**
 * The staff profile's Schedule, Performance and Access tabs, and staff app logging.
 * Backend: bruvi_backend/src/modules/staff/management/staff-insights.service.ts.
 */

const ADMIN = "/v1/admin";
const staff = (id: string) => `${ADMIN}/staff/${encodeURIComponent(id)}`;

export type ShiftOutcome = "UPCOMING" | "IN_PROGRESS" | "ON_TIME" | "LATE" | "NO_SHOW" | "LEAVE" | "CANCELLED" | "DRAFT";

export interface ShiftAttendance {
  clockInAt: string;
  clockOutAt: string | null;
  breakMinutes: number;
  workedMinutes: number;
  lateMinutes: number;
  leftEarlyMinutes: number;
  geofenceVerified: boolean;
  geofenceDistanceM: number | null;
  clockOutGeofenceVerified: boolean | null;
  handoverNote: string | null;
}

export interface ScheduleShift {
  id: string;
  date: string;
  start: string;
  end: string;
  startsAt: string;
  endsAt: string;
  breakMinutes: number;
  paidMinutes: number;
  stationKind: string | null;
  stationName: string | null;
  roleLabel: string | null;
  store: { name: string; code: string } | null;
  status: "DRAFT" | "PUBLISHED" | "LEAVE" | "CANCELLED";
  note: string | null;
  cancelReason: string | null;
  outcome: ShiftOutcome;
  swap: { id: string; toName: string | null } | null;
  attendance: ShiftAttendance | null;
}

export interface StaffSchedule {
  timezone: string;
  today: string;
  from: string;
  until: string;
  days: { date: string; shifts: ScheduleShift[]; unscheduled: ShiftAttendance[] }[];
  summary: {
    past: {
      shifts: number;
      scheduledMinutes: number;
      workedMinutes: number;
      onTime: number;
      late: number;
      noShows: number;
      averageLateMinutes: number;
      unscheduled: number;
    };
    upcoming: { shifts: number; scheduledMinutes: number; drafts: number; swapsPending: number; leaveDays: number };
  };
}

export interface PerformanceTotals {
  scheduledMinutes: number;
  workedMinutes: number;
  shifts: number;
  lateShifts: number;
  noShows: number;
  punctualityPercent: number | null;
  ordersStarted: number;
  ordersReady: number;
  averageMakeSeconds: number | null;
  itemsMade: number;
  handovers: number;
  checklistItems: number;
  checklistsSubmitted: number;
  tasksDone: number;
  temperatureReadings: number;
  temperatureFailed: number;
  issuesReported: number;
}

export interface PerformanceDay extends Omit<PerformanceTotals, "punctualityPercent"> {
  date: string;
  lateMinutes: number;
}

export type ActivityKind =
  | "CLOCK_IN"
  | "CLOCK_OUT"
  | "BREAK_START"
  | "BREAK_END"
  | "ORDER_STARTED"
  | "ORDER_READY"
  | "ORDER_HANDED_OVER"
  | "CHECKLIST_SUBMITTED"
  | "TASK_DONE"
  | "TEMPERATURE_LOGGED"
  | "ISSUE_REPORTED"
  | "APP_SIGNED_IN";

export interface ActivityItem {
  at: string;
  kind: ActivityKind;
  title: string;
  detail: string | null;
  tone: "neutral" | "success" | "warning" | "error";
}

export interface StaffPerformance {
  timezone: string;
  from: string;
  until: string;
  days: PerformanceDay[];
  totals: PerformanceTotals;
  previous: PerformanceTotals;
  activity: ActivityItem[];
}

export interface AppLoggingState {
  enabled: boolean;
  until: string | null;
  since: string | null;
  by: string | null;
  reason: string | null;
}

export interface StaffAccessDetails {
  role: { code: string | null; name: string | null };
  lastLoginAt: string | null;
  pin: { set: boolean; setAt: string | null };
  staffAppDevices: {
    installId: string | null;
    platform: string;
    model: string | null;
    appVersion: string | null;
    boundAt: string;
    lastSeenAt: string;
    revokedAt: string | null;
    active: boolean;
  }[];
  sessions: { surface: string; activeSessions: number; lastActivityAt: string | null; firstSeenAt: string | null }[];
  pushDevices: {
    audience: string;
    platform: string;
    model: string | null;
    appVersion: string | null;
    osVersion: string | null;
    permission: string | null;
    lastSeenAt: string | null;
    revokedAt: string | null;
    revokeReason: string | null;
  }[];
  accessHistory: { appKey: string; scopeLabel: string | null; isGranted: boolean; updatedAt: string; updatedBy: string | null }[];
  logging: AppLoggingState;
}

export type LogLevel = "INFO" | "SUCCESS" | "WARNING" | "ERROR";

export interface AppLogEntry {
  id: string;
  level: LogLevel;
  tag: string | null;
  message: string;
  error: string | null;
  appVersion: string | null;
  installId: string | null;
  loggedAt: string;
}

export const StaffInsightsApi = {
  schedule(userId: string, opts: { pastDays?: number; nextDays?: number } = {}) {
    const q = new URLSearchParams();
    if (opts.pastDays != null) q.set("pastDays", String(opts.pastDays));
    if (opts.nextDays != null) q.set("nextDays", String(opts.nextDays));
    return apiClient.get<StaffSchedule>(`${staff(userId)}/schedule${q.size ? `?${q}` : ""}`);
  },
  performance(userId: string, days: 7 | 14 | 30) {
    return apiClient.get<StaffPerformance>(`${staff(userId)}/performance?days=${days}`);
  },
  accessDetails(userId: string) {
    return apiClient.get<StaffAccessDetails>(`${staff(userId)}/access-details`);
  },
  /** Ends the staff app on every phone; they sign in again with their number. */
  signOutStaffApp(userId: string) {
    return apiClient.post<{ signedOut: number }>(`${staff(userId)}/staff-app/sign-out`);
  },
  setLogging(userId: string, input: { enabled: boolean; hours?: number; reason?: string }) {
    return apiClient.put<AppLoggingState>(`${staff(userId)}/app-logging`, input);
  },
  logs(userId: string, opts: { limit?: number; level?: LogLevel; before?: string } = {}) {
    const q = new URLSearchParams({ limit: String(opts.limit ?? 200) });
    if (opts.level) q.set("level", opts.level);
    if (opts.before) q.set("before", opts.before);
    return apiClient.get<{ logging: AppLoggingState; entries: AppLogEntry[] }>(`${staff(userId)}/app-logs?${q}`);
  },
};

/** 482 → "8h 2m"; 0 → "0h". */
export function hoursLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** 101 → "1:41". */
export function makeTime(seconds: number | null): string {
  if (seconds == null) return "—";
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** "5 min ago", "today 9:12 am", "3 Dec, 9:12 am". */
export function relativeTime(iso: string | null | undefined, timeZone: string): string {
  if (!iso) return "—";
  const at = new Date(iso);
  const minutes = Math.round((Date.now() - at.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(d);
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone }).format(at).toLowerCase();
  if (day(at) === day(new Date())) return `today ${time}`;
  const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone }).format(at);
  return `${date}, ${time}`;
}
