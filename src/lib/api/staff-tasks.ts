import { apiClient } from "@/lib/api/client";

export type TaskRuleType = "CUSTOM" | "STOCK_COUNT" | "TEMPERATURE" | "LAB_PRACTICE";
export type TaskRuleStatus = "LIVE" | "SCHEDULED" | "PAUSED";
export type TaskDay = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";
export type TaskAnchor = "TIME" | "STORE_CLOSE" | "ANY_SHIFT";
export type EquipmentType =
  | "FRIDGE"
  | "CHILLER"
  | "FREEZER"
  | "GRINDER"
  | "ESPRESSO_MACHINE"
  | "POS"
  | "KDS"
  | "OTHER";
export type IssueSeverity = "Low" | "Medium" | "High" | "Urgent";
export type IssueSeverityKey = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type IssueStatus = "OPEN" | "SEEN" | "IN_PROGRESS" | "FIXED" | "CLOSED";

export interface TaskOption {
  id: string;
  label: string;
}

export interface TaskStoreOption {
  id: string;
  name: string;
}

export interface TaskRule {
  id: string;
  title: string;
  subtitle: string;
  type: TaskRuleType;
  typeLabel: string;
  whenPrimary: string;
  whenSecondary: string;
  scheduleMode: "ONCE" | "REPEATS";
  onceDate: string | null;
  startsOn: string | null;
  endsOn: string | null;
  daysOfWeek: TaskDay[];
  times: string[];
  anchor: TaskAnchor;
  lateAfterMin: number;
  storesLabel: string;
  storeScope: "ALL" | "CUSTOM";
  storeIds: string[];
  roles: string[];
  opensInApp: string;
  photoWhenDone: boolean;
  instructions: string;
  targetCount: number;
  countItems: string[];
  labBatchId: string | null;
  status: TaskRuleStatus;
  ended: boolean;
  /** Today's runs across stores, when the rule has any today. */
  today: { done: number; total: number } | null;
}

export interface TasksDashboardData {
  totalStores: number;
  stores: TaskStoreOption[];
  roles: TaskOption[];
  kpis: {
    dueToday: number;
    dueTodayDetail: string;
    doneSoFar: number;
    doneSoFarDetail: string;
    nextUp: string;
    nextUpDetail: string;
    pausedRules: number;
    pausedRulesDetail: string;
  };
  tasks: TaskRule[];
}

export interface TaskRulePayload {
  title: string;
  type: TaskRuleType;
  scheduleMode: "ONCE" | "REPEATS";
  onceDate?: string | null;
  startsOn?: string | null;
  endsOn?: string | null;
  daysOfWeek?: TaskDay[];
  times?: string[];
  anchor?: TaskAnchor;
  lateAfterMin?: number;
  storeScope: "ALL" | "CUSTOM";
  storeIds?: string[];
  roleIds: string[];
  photoRequired?: boolean;
  instructions?: string | null;
  targetCount?: number;
  countItems?: string[];
  labBatchId?: string | null;
}

export interface StoreEquipment {
  id: string;
  outletId: string;
  name: string;
  location: string;
  type: EquipmentType;
  typeLabel: string;
  safeMin: number | null;
  safeMax: number | null;
  safeRangeLabel: string;
  instructions: string;
  recheckAfterMin: number | null;
  recheck30m: boolean;
  tellManager: boolean;
  raiseIssueAfter: number | null;
  twiceRaiseFoodSafety: boolean;
  serviceVendor: string | null;
  since: string;
  latestReading: string;
  latestValue: number | null;
  status: "OK" | "OUT" | "PENDING";
}

export interface EquipmentPayload {
  name: string;
  location?: string | null;
  type: EquipmentType;
  safeMin?: number | null;
  safeMax?: number | null;
  instructions?: string | null;
  recheckAfterMin?: number | null;
  tellManager?: boolean;
  raiseIssueAfter?: number | null;
  serviceVendor?: string | null;
}

export interface TemperaturePage {
  stores: TaskStoreOption[];
  rule: {
    id: string;
    status: string;
    times: string[];
    checkTimes: string[];
    roleIds: string[];
    whoLabel: string;
    lateAfterMin: number;
    cadence: string;
  } | null;
  roles: TaskOption[];
  equipmentTypes: Array<{ type: EquipmentType; label: string; safeMin: number | null; safeMax: number | null }>;
  store: TaskStoreOption | null;
  check: { slot: string; label: string; dueAt: string; started: boolean } | null;
  statusLabel: string;
  statusTone?: "success" | "warning" | "error";
  equipment: StoreEquipment[];
  summary: {
    label: string;
    readingsTotal: number;
    readingsDetail: string;
    expected: number;
    inRange: number;
    recheckedCount: number;
    recheckedDetail: string;
  } | null;
}

export interface TemperatureReading {
  id: string;
  when: string;
  recordedAt: string;
  store: string;
  equipment: string;
  value: string;
  passed: boolean;
  by: string | null;
  note: string;
}

export interface IssueCategory {
  id: string;
  name: string;
  examples: string;
  whoIsTold: string;
  whoSubtext: string | null;
  respondWithin: string;
  severity: IssueSeverity;
  escalateTo: string;
  escalateSubtext: string | null;
  appKinds: string[];
  notifyRoles: string[];
  notifyNote: string;
  hideFromStoreManager: boolean;
  respondWithinMin: number;
  severityKey: IssueSeverityKey;
  escalateToKey: string;
  escalateThenKey: string | null;
  escalateThenAfterMin: number | null;
}

export interface CategoryPayload {
  name: string;
  examples?: string | null;
  appKinds?: string[];
  notifyRoles: string[];
  notifyNote?: string | null;
  hideFromStoreManager?: boolean;
  respondWithinMin: number;
  severity: IssueSeverityKey;
  escalateTo: string;
  escalateThen?: string | null;
  escalateThenAfterMin?: number | null;
}

export interface OpenIssue {
  id: string;
  code: string;
  title: string;
  category: string;
  store: string;
  storeId: string;
  severity: IssueSeverity;
  status: IssueStatus;
  statusLabel: string;
  reporter: string;
  reportedAt: string | null;
  overdue: boolean;
  escalatedTo: string | null;
}

export interface IssuesPage {
  totalStores: number;
  categories: IssueCategory[];
  openIssues: OpenIssue[];
  routeOptions: TaskOption[];
  appKinds: string[];
}

export interface IssueDetail extends OpenIssue {
  description: string;
  meanwhile: string | null;
  source: "STAFF" | "TEMPERATURE" | "CONSOLE";
  equipment: { name: string; location: string } | null;
  respondBy: string | null;
  steps: Array<{ key: string; title: string; done: boolean; current?: boolean; at: string | null; detail: string | null }>;
  updates: Array<{ id: string; kind: string; status: string | null; body: string | null; hasPhoto: boolean; at: string | null; by: string | null }>;
}

export interface IssueUpdatePayload {
  status?: IssueStatus;
  statusLabel?: string | null;
  meanwhile?: string | null;
  note?: string;
}

const BASE = "/v1/admin/staff/tasks";
const id = (v: string) => encodeURIComponent(v);

export const StaffTasksApi = {
  // A147 task rules
  getDashboard() {
    return apiClient.get<TasksDashboardData>(BASE);
  },
  createRule(payload: TaskRulePayload) {
    return apiClient.post<TaskRule>(`${BASE}/rules`, payload);
  },
  updateRule(ruleId: string, payload: Partial<TaskRulePayload>) {
    return apiClient.patch<TaskRule>(`${BASE}/rules/${id(ruleId)}`, payload);
  },
  pauseRule(ruleId: string) {
    return apiClient.post<TaskRule>(`${BASE}/rules/${id(ruleId)}/pause`);
  },
  resumeRule(ruleId: string) {
    return apiClient.post<TaskRule>(`${BASE}/rules/${id(ruleId)}/resume`);
  },
  archiveRule(ruleId: string) {
    return apiClient.delete<{ archived: boolean }>(`${BASE}/rules/${id(ruleId)}`);
  },

  // A147.2 / A147.3 temperature checks and equipment
  getTemperature(outletId?: string | null) {
    return apiClient.request<TemperaturePage>(`${BASE}/temperature`, {
      params: outletId ? { outletId } : undefined,
    });
  },
  getReadings(outletId?: string | null, date?: string | null) {
    const params: Record<string, string> = {};
    if (outletId) params.outletId = outletId;
    if (date) params.date = date;
    return apiClient.request<{ date: string; readings: TemperatureReading[] }>(`${BASE}/temperature/readings`, {
      params,
    });
  },
  updateTemperatureSchedule(payload: { times?: string[]; roleIds?: string[]; lateAfterMin?: number }) {
    return apiClient.patch<TemperaturePage>(`${BASE}/temperature/schedule`, payload);
  },
  createEquipment(outletId: string, payload: EquipmentPayload) {
    return apiClient.post<StoreEquipment>(`${BASE}/equipment`, { ...payload, outletId });
  },
  updateEquipment(equipmentId: string, payload: Partial<EquipmentPayload>) {
    return apiClient.patch<StoreEquipment>(`${BASE}/equipment/${id(equipmentId)}`, payload);
  },
  retireEquipment(equipmentId: string) {
    return apiClient.delete<{ retired: boolean }>(`${BASE}/equipment/${id(equipmentId)}`);
  },

  // A147.4 issues
  getIssues(outletId?: string | null) {
    return apiClient.request<IssuesPage>(`${BASE}/issues`, {
      params: outletId ? { outletId } : undefined,
    });
  },
  createCategory(payload: CategoryPayload) {
    return apiClient.post<IssueCategory>(`${BASE}/issues/categories`, payload);
  },
  updateCategory(categoryId: string, payload: Partial<CategoryPayload>) {
    return apiClient.patch<IssueCategory>(`${BASE}/issues/categories/${id(categoryId)}`, payload);
  },
  archiveCategory(categoryId: string) {
    return apiClient.delete<{ archived: boolean }>(`${BASE}/issues/categories/${id(categoryId)}`);
  },
  getIssue(issueId: string) {
    return apiClient.get<IssueDetail>(`${BASE}/issues/${id(issueId)}`);
  },
  updateIssue(issueId: string, payload: IssueUpdatePayload) {
    return apiClient.patch<IssueDetail>(`${BASE}/issues/${id(issueId)}`, payload);
  },
};

/** "2:30 pm" from "14:30". */
export function clock12(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return hhmm;
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
}

/** The message an API error carries, for a toast or form error. */
export function errorText(err: unknown, fallback = "Something went wrong. Try again."): string {
  const message = (err as { message?: unknown })?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
}
