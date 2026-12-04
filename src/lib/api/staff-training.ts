import { apiClient } from "@/lib/api/client";

export type ModuleKind = "LEGAL" | "BRAND" | "COURSE";
export type Delivery = "EXTERNAL" | "IN_APP" | "IN_STORE" | "SIGN_OFF";
export type ExpiryAction = "BLOCK_SHIFTS" | "WARN_ONLY" | "NONE";
export type FeePaidBy = "BRUVI" | "STAFF" | "NONE";
export type Requirement = "REQUIRED" | "OPTIONAL";
export type CourseStatus = "BLOCKED" | "BOOKED" | "IN_PROGRESS" | "NOT_BOOKED" | "NOT_STARTED";

export interface ModuleRole {
  roleId: string;
  requirement: Requirement;
}

export interface ModuleStats {
  /** People whose role needs it, at the stores in view. */
  requiredPeople: number;
  /** Of those, how many hold it (or finished it). */
  requiredDone: number;
  holding: number;
  open: number;
  overdue: number;
}

/** A certification or course (A149 list row, A149.1 drawer). */
export interface TrainingModule {
  code: string;
  name: string;
  subtitle: string;
  /** "FSSAI · external, 4 h · BRUVI pays". */
  meta: string;
  kind: ModuleKind;
  kindLabel: string;
  provider: string;
  delivery: Delivery;
  deliveryLabel: string;
  durationMinutes: number | null;
  durationLabel: string | null;
  feePaidBy: FeePaidBy;
  /** null = never expires. */
  validMonths: number | null;
  validForLabel: string;
  audience: "ALL" | "ROLES";
  roles: ModuleRole[];
  neededByLabel: string;
  optionalForLabel: string;
  /** Days before expiry, largest first. */
  reminders: number[];
  expiryAction: ExpiryAction;
  graceDays: number;
  managerChecksCert: boolean;
  purpose: string;
  lesson: string | null;
  contentUrl: string | null;
  passMark: number;
  dueOffsetDays: number;
  questionsCount: number;
  isActive: boolean;
  updatedAt: string;
  stats: ModuleStats;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface TrainingModuleDetail extends TrainingModule {
  questions: QuizQuestion[];
}

export interface ExpiringRow {
  assignmentId: string | null;
  userId: string;
  personName: string;
  roleName: string;
  storeName: string;
  moduleCode: string;
  moduleName: string;
  delivery: Delivery;
  expiresOn: string;
  expiresLabel: string;
  expired: boolean;
  daysLeft: number;
  bookedOn: string | null;
  status: CourseStatus;
  statusLabel: string;
  tone: "ERROR" | "SUCCESS" | "WARNING";
  lastRemindedAt: string | null;
}

export interface TrainingDashboardData {
  /** "All stores", "BRUVI EDAPPAL", "3 stores". */
  scopeLabel: string;
  /** HQ edits the catalog. */
  canEdit: boolean;
  /** HQ and store managers assign, book and sign off. */
  canAssign: boolean;
  today: string;
  kpis: {
    headline: { code: string; name: string; valid: number; required: number; pct: number | null; detail: string } | null;
    expiring: { count: number; notBooked: number; detail: string };
    blocked: { count: number; detail: string };
    courses: { done: number; total: number; detail: string };
  };
  /** "Reminders go out 30, 14, 3 days before". */
  remindersLabel: string;
  modules: TrainingModule[];
  expiringSoon: ExpiringRow[];
  roles: Array<{ id: string; name: string; staffCount: number }>;
  stores: Array<{ id: string; name: string; staffCount: number }>;
  totalStaff: number;
}

export interface TrainingPerson {
  id: string;
  name: string;
  role: string;
  roleId: string;
  store: string;
  storeId: string;
}

export interface ModulePayload {
  name: string;
  subtitle?: string;
  kind: ModuleKind;
  provider?: string;
  delivery: Delivery;
  feePaidBy?: FeePaidBy;
  durationMinutes?: number | null;
  validMonths?: number | null;
  audience?: "ALL" | "ROLES";
  roles?: ModuleRole[];
  reminders?: number[];
  expiryAction?: ExpiryAction;
  graceDays?: number;
  managerChecksCert?: boolean;
  purpose?: string;
  lesson?: string | null;
  contentUrl?: string | null;
  passMark?: number;
  dueOffsetDays?: number;
}

export interface AudiencePayload {
  moduleCode: string;
  target: "ROLES" | "PEOPLE";
  roleIds?: string[];
  userIds?: string[];
  storeScope?: "ALL" | "CUSTOM";
  storeIds?: string[];
}

export interface TrainingReach {
  people: number;
  alreadyDone: number;
  willGet: number;
  stores: number;
}

const BASE = "/v1/admin/staff/training";
const enc = (v: string) => encodeURIComponent(v);

export const StaffTrainingApi = {
  getDashboard() {
    return apiClient.get<TrainingDashboardData>(BASE);
  },
  getModule(code: string) {
    return apiClient.get<TrainingModuleDetail>(`${BASE}/modules/${enc(code)}`);
  },
  createModule(payload: ModulePayload) {
    return apiClient.post<TrainingModule>(`${BASE}/modules`, payload);
  },
  updateModule(code: string, payload: Partial<ModulePayload> & { isActive?: boolean }) {
    return apiClient.patch<TrainingModule>(`${BASE}/modules/${enc(code)}`, payload);
  },
  archiveModule(code: string) {
    return apiClient.delete<{ archived: boolean }>(`${BASE}/modules/${enc(code)}`);
  },
  saveQuiz(code: string, questions: QuizQuestion[]) {
    return apiClient.put<TrainingModuleDetail>(`${BASE}/modules/${enc(code)}/quiz`, { questions });
  },
  people(q?: string) {
    return apiClient.get<TrainingPerson[]>(`${BASE}/people${q ? `?q=${enc(q)}` : ""}`);
  },
  reach(payload: AudiencePayload) {
    return apiClient.post<TrainingReach>(`${BASE}/reach`, payload);
  },
  assign(payload: AudiencePayload & { dueOn: string; remindDaysBefore?: number }) {
    return apiClient.post<{ campaignId: string; assigned: number; matched: number; alreadyHad: number }>(`${BASE}/assign`, payload);
  },
  book(assignmentId: string, date: string, note?: string | null) {
    return apiClient.post<{ booked: boolean; bookedOn: string }>(`${BASE}/assignments/${enc(assignmentId)}/book`, { date, note: note ?? null });
  },
  record(assignmentId: string, issuedOn: string, certificateRef?: string | null) {
    return apiClient.post<{ completed: boolean }>(`${BASE}/assignments/${enc(assignmentId)}/record`, {
      issuedOn,
      certificateRef: certificateRef ?? null,
    });
  },
  remind(assignmentId: string) {
    return apiClient.post<{ reminded: boolean }>(`${BASE}/assignments/${enc(assignmentId)}/remind`);
  },
  cancel(assignmentId: string) {
    return apiClient.delete<{ cancelled: boolean }>(`${BASE}/assignments/${enc(assignmentId)}`);
  },
};

export function errorText(err: unknown, fallback = "Something went wrong. Try again."): string {
  const message = (err as { message?: unknown })?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
}
