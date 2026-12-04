import { apiClient } from "@/lib/api/client";

export type ChecklistKind = "OPENING" | "CLEANING" | "CLOSING" | "FOOD_SAFETY" | "CUSTOM";
export type ChecklistStatus = "LIVE" | "DRAFT" | "ARCHIVED";
export type ChecklistItemType = "TICK" | "NUMBER" | "CHOICE" | "PHOTO" | "TIME" | "SIGN_OFF";
export type ChecklistDay = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";
export type ChecklistRepeatMode = "ONCE_A_DAY" | "EVERY_HOUR" | "SET_TIMES";

export interface ChecklistListItem {
  id: string;
  title: string;
  kind: ChecklistKind;
  status: ChecklistStatus;
  liveVersion: number;
  draftVersion: number;
  hasUnpublishedChanges: boolean;
  isLocked: boolean;
  itemCount: number;
  storeScope: "ALL" | "CUSTOM";
  storesCount: number;
  roleIds: string[];
  whenLabel: string | null;
  dueLabel: string | null;
  todayLabel: string;
  editedAt: string;
}

/** A store role a checklist can go to, from `staff_roles` (id like `shift_lead`). */
export interface ChecklistRole {
  id: string;
  label: string;
}

export interface ChecklistsListResponse {
  totalStores: number;
  archivedCount: number;
  roles: ChecklistRole[];
  kpis: {
    onTimePct: number;
    onTimeRuns: number;
    totalRuns: number;
    lateCount: number;
    lateDetail: string;
    missedCount: number;
    missedDetail: string;
    failedReadingsCount: number;
    failedReadingsDetail: string;
  };
  checklists: ChecklistListItem[];
}

export interface ChecklistFailActions {
  showInstructions?: boolean;
  instructions?: string | null;
  recheckMinutes?: number | null;
  tellManager?: boolean;
  raiseIssue?: boolean;
  blockSubmit?: boolean;
}

export interface ChecklistItem {
  id: string;
  sectionId: string;
  label: string;
  helpText: string | null;
  itemType: ChecklistItemType;
  unit: string | null;
  minValue: number | null;
  maxValue: number | null;
  choices: string[];
  isRequired: boolean;
  photoRequired: boolean;
  restrictedRoleIds: string[];
  failActions: ChecklistFailActions;
  badgeState: "NONE" | "NEW" | "CHANGED";
  displayOrder: number;
}

export interface ChecklistSection {
  id: string;
  title: string;
  displayOrder: number;
  items: ChecklistItem[];
}

export type ChecklistStoreState =
  | "CLOSED"
  | "NOT_OPEN"
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "ON_TIME"
  | "LATE"
  | "MISSED";

/** One store's run today. For an hourly checklist, its current round plus `rounds`. */
export interface ChecklistStoreToday {
  storeId: string;
  storeName: string;
  date: string;
  timeZone: string;
  state: ChecklistStoreState;
  windowLabel: string | null;
  opensAt: string | null;
  dueAt: string | null;
  lateAt: string | null;
  startedAt: string | null;
  startedBy: string | null;
  lastActivityAt: string | null;
  submittedAt: string | null;
  submittedBy: string | null;
  done: number;
  total: number;
  rounds: { total: number; started: number; done: number; late: number; missed: number } | null;
}

/** Where a live checklist stands at each store today. */
export interface ChecklistToday {
  hourly: boolean;
  storesCount: number;
  doneCount: number;
  lateCount: number;
  missedCount: number;
  inProgressCount: number;
  stores: ChecklistStoreToday[];
}

export interface ChecklistDetailResponse {
  template: {
    id: string;
    title: string;
    kind: ChecklistKind;
    status: ChecklistStatus;
    liveVersion: number;
    draftVersion: number;
    hasUnpublishedChanges: boolean;
    changesCount: number;
    isLocked: boolean;
    storeChangesAllowed: boolean;
    prepEarlyAllowed: boolean;
    storeScope: "ALL" | "CUSTOM";
    storeIds: string[];
    roleIds: string[];
    scheduleMode: "STORE_HOURS" | "FIXED_TIMES";
    opensOffsetMin: number;
    dueOffsetMin: number;
    lateAfterMin: number;
    fixedOpenTime: string | null;
    fixedDueTime: string | null;
    whenLabel: string;
    dueLabel: string;
    daysOfWeek: ChecklistDay[];
    repeatMode: ChecklistRepeatMode;
    reminders: {
      beforeDue10m: boolean;
      atDue: boolean;
      whenLate: boolean;
      whenMissed: boolean;
    };
    editedAt: string;
  };
  totalStores: number;
  stores: Array<{ id: string; name: string; code: string }>;
  roles: ChecklistRole[];
  sections: ChecklistSection[];
  /** Null when the checklist is not live (or has nothing published). */
  today: ChecklistToday | null;
}

export interface ChecklistReportResponse {
  days: number;
  kpis: {
    runs: number;
    storesCount: number;
    templatesCount: number;
    onTimePct: number;
    lateCount: number;
    latePct: number;
    missedCount: number;
    missedPct: number;
  };
  byStore: Array<{
    storeId: string;
    storeName: string;
    runs: number;
    onTimePct: number;
    late: number;
    missed: number;
    failedReadings: number;
    mostOftenMissed: string;
  }>;
  failedReadings: Array<{
    id: string;
    recordedAt: string;
    storeName: string;
    itemLabel: string;
    value: string;
    resolutionNote: string;
  }>;
}

const BASE = "/v1/admin/staff/checklists";

export const StaffChecklistsApi = {
  list(archived = false) {
    return apiClient.request<ChecklistsListResponse>(BASE, {
      params: archived ? { archived: "true" } : undefined,
    });
  },

  create(payload: { title: string; kind: ChecklistKind; roleIds?: string[] }) {
    return apiClient.post<{ id: string }>(BASE, payload);
  },

  getDetail(id: string) {
    return apiClient.get<ChecklistDetailResponse>(`${BASE}/${encodeURIComponent(id)}`);
  },

  update(id: string, payload: Record<string, unknown>) {
    return apiClient.request<ChecklistDetailResponse>(`${BASE}/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  getToday(id: string) {
    return apiClient.get<ChecklistToday | null>(`${BASE}/${encodeURIComponent(id)}/today`);
  },

  publish(id: string) {
    return apiClient.post<ChecklistDetailResponse>(`${BASE}/${encodeURIComponent(id)}/publish`);
  },

  createSection(id: string, title: string) {
    return apiClient.post<{ id: string; title: string }>(`${BASE}/${encodeURIComponent(id)}/sections`, {
      title,
    });
  },

  addItem(id: string, payload: Record<string, unknown>) {
    return apiClient.post<ChecklistItem>(`${BASE}/${encodeURIComponent(id)}/items`, payload);
  },

  updateItem(id: string, itemId: string, payload: Record<string, unknown>) {
    return apiClient.request<ChecklistItem>(
      `${BASE}/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    );
  },

  deleteItem(id: string, itemId: string) {
    return apiClient.request<{ deleted: boolean }>(
      `${BASE}/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}`,
      { method: "DELETE" },
    );
  },

  getReport(days = 7) {
    return apiClient.request<ChecklistReportResponse>(`${BASE}/report`, {
      params: { days: String(days) },
    });
  },

  getExportReportUrl(days = 7) {
    return `/api/proxy${BASE}/report/export?days=${days}`;
  },
};
