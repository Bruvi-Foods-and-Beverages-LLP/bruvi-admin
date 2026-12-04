import { apiClient } from "@/lib/api/client";

export type AnnouncementStatus = "LIVE" | "SCHEDULED" | "DRAFT" | "ENDED";
export type AnnouncementKind = "GENERAL" | "MENU" | "LAB" | "PROMO" | "SAFETY" | "PEOPLE" | "OPS";
export type ReaderState = "NOT_READ" | "READ" | "GOT_IT";
export type SendMode = "NOW" | "SCHEDULE";

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  kind: AnnouncementKind;
  kindLabel: string;
  status: AnnouncementStatus;
  /** "Kavya R." or "Neha S. · Marketing". */
  author: string;
  authorLabel: string | null;
  storeScope: "ALL" | "CUSTOM";
  storeIds: string[];
  /** `staff_roles` ids; empty = everyone. */
  roleIds: string[];
  /** "All 12 stores", "Indiranagar", "3 stores". */
  audienceStore: string;
  /** "Everyone · 190 people", "Cashiers, shift leads". */
  audienceRoles: string;
  sendMode: SendMode;
  publishAt: string | null;
  expiresAt: string | null;
  /** The console's local day and time (YYYY-MM-DD, HH:MM). */
  scheduledDay: string | null;
  scheduledTime: string | null;
  takeDownDay: string | null;
  /** "Today 8:50 am", "Thu 8 Oct 6:00 pm"; null for drafts. */
  sentLabel: string | null;
  endsLabel: string | null;
  mustRead: boolean;
  pinned: boolean;
  pushEnabled: boolean;
  deliveredCount: number;
  readCount: number;
  gotItCount: number;
  notReadCount: number;
  readPct: number | null;
  mustReadOutstanding: number;
  lastRemindedAt: string | null;
  updatedAt: string;
  canEdit: boolean;
}

export interface AnnouncementsDashboardData {
  timeZone: string;
  scopeLabel: string;
  canReachAll: boolean;
  kpis: {
    live: number;
    liveDetail: string;
    scheduled: number;
    scheduledDetail: string;
    readRatePct: number | null;
    readRateDetail: string;
    mustReadNotYet: number;
    mustReadDetail: string;
  };
  totalStores: number;
  totalStaff: number;
  stores: Array<{ id: string; name: string; staffCount: number }>;
  roles: Array<{ id: string; label: string; staffCount: number }>;
  kinds: Array<{ id: AnnouncementKind; label: string }>;
  announcements: AnnouncementItem[];
}

export interface AnnouncementReader {
  id: string;
  name: string;
  /** "Cashier · on shift from 2:30 pm". */
  meta: string;
  state: ReaderState;
  remindedAt: string | null;
}

export interface AnnouncementReaders {
  id: string;
  title: string;
  status: AnnouncementStatus;
  mustRead: boolean;
  subtitle: string;
  deliveredCount: number;
  readCount: number;
  gotItCount: number;
  notReadCount: number;
  stores: Array<{ id: string; name: string; delivered: number; read: number; gotIt: number; notRead: number }>;
  store: { id: string; name: string; readSummary: string } | null;
  people: AnnouncementReader[];
  otherStoresCount: number;
  otherNotReadCount: number;
  remind: {
    count: number;
    target: "NOT_READ" | "NOT_GOT_IT";
    allowed: boolean;
    lastRemindedAt: string | null;
    nextAllowedAt: string | null;
    label: string | null;
  };
}

export interface AnnouncementReach {
  people: number;
  peopleLabel: string;
  stores: number;
  storesWithStaff: number;
  /** "12 stores · everyone". */
  detail: string;
}

export interface AnnouncementPayload {
  title: string;
  body?: string;
  kind?: AnnouncementKind;
  storeScope: "ALL" | "CUSTOM";
  storeIds?: string[];
  roleIds?: string[];
  sendMode: SendMode;
  scheduledDay?: string | null;
  scheduledTime?: string | null;
  takeDownDay?: string | null;
  mustRead?: boolean;
  pinned?: boolean;
  pushEnabled?: boolean;
  authorLabel?: string | null;
  action: "DRAFT" | "PUBLISH";
}

const BASE = "/v1/admin/staff/announcements";
const id = (v: string) => encodeURIComponent(v);

export const StaffAnnouncementsApi = {
  getDashboard() {
    return apiClient.get<AnnouncementsDashboardData>(BASE);
  },
  getById(announcementId: string) {
    return apiClient.get<AnnouncementItem>(`${BASE}/${id(announcementId)}`);
  },
  create(payload: AnnouncementPayload) {
    return apiClient.post<AnnouncementItem>(BASE, payload);
  },
  update(announcementId: string, payload: Partial<AnnouncementPayload>) {
    return apiClient.patch<AnnouncementItem>(`${BASE}/${id(announcementId)}`, payload);
  },
  reach(payload: { storeScope: "ALL" | "CUSTOM"; storeIds?: string[]; roleIds?: string[] }) {
    return apiClient.post<AnnouncementReach>(`${BASE}/reach`, payload);
  },
  takeDown(announcementId: string) {
    return apiClient.post<AnnouncementItem>(`${BASE}/${id(announcementId)}/take-down`);
  },
  remove(announcementId: string) {
    return apiClient.delete<{ deleted: boolean }>(`${BASE}/${id(announcementId)}`);
  },
  readers(announcementId: string, storeId?: string | null) {
    const q = storeId ? `?storeId=${id(storeId)}` : "";
    return apiClient.get<AnnouncementReaders>(`${BASE}/${id(announcementId)}/readers${q}`);
  },
  remind(announcementId: string) {
    return apiClient.post<{ reminded: number; nextAllowedAt: string | null }>(`${BASE}/${id(announcementId)}/remind`);
  },
};

export function errorText(err: unknown, fallback = "Something went wrong. Try again."): string {
  const message = (err as { message?: unknown })?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
}
