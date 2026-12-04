import { apiClient } from "./client";

/**
 * Staff hires (the "Invite staff" wizard) and the reference data it shows.
 * Backend: bruvi_backend/src/modules/staff/onboarding.
 */

export type HireStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "INVITED"
  | "ACCEPTED"
  | "ONBOARDING"
  | "ACTIVE"
  | "DECLINED"
  | "REVOKED"
  | "EXPIRED"
  | "CANCELLED";

export type AppKey = "STAFF_APP" | "POS" | "KDS" | "WAREHOUSE_APP" | "HQ_ADMIN";
export type PayType = "MONTHLY" | "HOURLY";
export type DocumentOwner = "STAFF" | "HQ";
export type HowJoined = "APPLIED" | "REFERRED" | "TRANSFERRED";
export type EmergencyRelation = "MOTHER" | "FATHER" | "SPOUSE" | "SIBLING" | "FRIEND" | "OTHER";

export interface HireDraft {
  id: string;
  status: HireStatus;
  fullName: string | null;
  preferredName: string | null;
  phone: string | null;
  email: string | null;
  dob: string | null;
  languages: string[];
  emergencyName: string | null;
  emergencyRelation: EmergencyRelation | null;
  emergencyPhone: string | null;
  howJoined: HowJoined | null;
  referredByUserId: string | null;
  transferredFromOutletId: string | null;
  outletId: string | null;
  stationId: string | null;
  roleId: string | null;
  levelId: string | null;
  reportsToUserId: string | null;
  firstDay: string | null;
  contractTypeId: string | null;
  probationMonths: number | null;
  payType: PayType | null;
  payPaise: number | null;
  payOverrideReason: string | null;
  extraOutletIds: string[];
  documentOwners: Record<string, DocumentOwner>;
  appKeys: AppKey[];
  buddyUserId: string | null;
  userId: string | null;
  employeeCode: string | null;
  createdBy: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  declineReason: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Fields the wizard may save. */
export type HireDraftPatch = Partial<
  Pick<
    HireDraft,
    | "fullName"
    | "preferredName"
    | "phone"
    | "email"
    | "dob"
    | "languages"
    | "emergencyName"
    | "emergencyRelation"
    | "emergencyPhone"
    | "howJoined"
    | "referredByUserId"
    | "outletId"
    | "stationId"
    | "roleId"
    | "levelId"
    | "reportsToUserId"
    | "firstDay"
    | "contractTypeId"
    | "probationMonths"
    | "payType"
    | "payPaise"
    | "payOverrideReason"
    | "extraOutletIds"
    | "documentOwners"
    | "appKeys"
    | "buddyUserId"
  >
>;

export type WizardStep = 1 | 2 | 3 | 4 | 5;

export interface HireIssue {
  field: string;
  code: string;
  message: string;
}

export interface HireValidation {
  steps: Record<WizardStep, { complete: boolean; errors: HireIssue[]; warnings: HireIssue[] }>;
  readyToSubmit: boolean;
  derived: {
    ageOnFirstDay: number | null;
    monthlyGrossPaise: number | null;
    payroll: {
      pfEnrolled: boolean;
      pfEmployeeRate: number;
      pfEmployerRate: number;
      esicApplies: boolean | null;
    };
  };
}

export interface HireResponse {
  hire: HireDraft;
  version: number;
  validation: HireValidation;
}

export interface OnboardingRole {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  scope: string;
  stationKinds: string[];
  defaultAppKeys: AppKey[];
  assignable: boolean;
  levels: Array<{ id: string; code: string; name: string; rank: number; isDefault: boolean }>;
}

export interface OnboardingOptions {
  roles: OnboardingRole[];
  contracts: Array<{
    id: string;
    name: string;
    weeklyHours: number;
    allowsHourlyPay: boolean;
    defaultProbationMonths: number;
    overtime: { multiplier: number; afterHours: number } | null;
    paidLeaveDaysPerYear: number | null;
  }>;
  documentTypes: Array<{
    code: string;
    name: string;
    subtitle: string;
    neededFor: string;
    defaultOwner: DocumentOwner;
    verificationMethod: string;
    isSensitive: boolean;
    isOptional: boolean;
    requiredForRoleIds: string[];
    dueOffsetDays: number;
  }>;
  trainingModules: Array<{
    code: string;
    name: string;
    subtitle: string;
    durationMinutes: number | null;
    requiredForRoleIds: string[];
    blocksAppKeys: AppKey[];
    dueOffsetDays: number;
  }>;
  relations: Array<{ code: EmergencyRelation; label: string }>;
  languages: Array<{ code: string; label: string }>;
  howJoined: Array<{ code: HowJoined; label: string; subtitle: string }>;
  payroll: {
    pfWageCeilingPaise: number;
    pfEmployeeRate: number;
    pfEmployerRate: number;
    esicGrossCeilingPaise: number;
    esicEmployeeRate: number;
    esicEmployerRate: number;
  };
}

export interface HireableStore {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  status: string;
  timezone: string;
}

export interface StorePerson {
  userId: string | null;
  name: string | null;
  roleCode?: string | null;
  roleLabel?: string;
}

export interface StoreContext {
  store: { id: string; code: string; name: string; state: string; status: string; timezone: string; hireable: boolean };
  role: OnboardingRole | null;
  level: { id: string; code: string; name: string; rank: number } | null;
  stations: Array<{ id: string; code: string; name: string; kind: string }>;
  managers: Array<{ userId: string; name: string; roleCode: string | null; roleLabel: string }>;
  buddies: Array<{ userId: string; name: string; roleLabel: string }>;
  approver: {
    roleCode: string;
    userId: string | null;
    name: string | null;
    approvalRequired: boolean;
    autoApprovedForYou: boolean;
  };
  staffing: {
    roleId: string;
    current: number;
    target: number | null;
    gaps: Array<{ days: string; window: string }>;
    openShiftsNext7Days: number;
  } | null;
  firstWeekTemplate: Array<{
    dayOffset: number;
    title: string;
    stationKind: string | null;
    startTime: string | null;
    endTime: string | null;
    withBuddy: boolean;
    with: { userId: string | null; name: string | null; roleCode?: string } | null;
  }>;
  payBand: {
    MONTHLY: { minPaise: number; maxPaise: number; defaultPaise: number } | null;
    HOURLY: { minPaise: number; maxPaise: number; defaultPaise: number } | null;
  } | null;
  payroll: { professionalTax: { state: string; applies: boolean; slabs: unknown } | null };
}

export type PhoneMatchType = "STAFF_ACTIVE" | "STAFF_INVITED" | "STAFF_DEACTIVATED" | "CUSTOMER" | "OPEN_HIRE";

export interface DuplicateCheckResult {
  phone: string;
  phoneMasked: string | null;
  matches: Array<{
    type: PhoneMatchType;
    userId?: string;
    hireId?: string;
    name: string | null;
    employeeCode?: string | null;
    status?: string;
  }>;
  blocking: boolean;
}

export interface HireListItem {
  id: string;
  status: HireStatus;
  fullName: string | null;
  phoneMasked: string | null;
  store: { id: string; code: string; name: string } | null;
  roleId: string | null;
  roleName: string | null;
  levelId: string | null;
  firstDay: string | null;
  createdBy: string | null;
  updatedAt: string;
}

export interface InviteStatus {
  invite: {
    id: string;
    status: "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";
    deliveryStatus: "QUEUED" | "SENDING" | "SENT" | "FAILED" | "NOT_CONFIGURED" | "SHARED_IN_PERSON";
    deliveryError: string | null;
    lastSentAt: string | null;
    expiresAt: string;
    acceptedAt: string | null;
  } | null;
  sendCount: number;
  smsConfigured: boolean;
}

const BASE = "/v1/admin/staff";

export const StaffOnboardingApi = {
  getOptions(): Promise<OnboardingOptions> {
    return apiClient.get<OnboardingOptions>(`${BASE}/onboarding/options`);
  },

  listStores(): Promise<{ stores: HireableStore[] }> {
    return apiClient.get<{ stores: HireableStore[] }>(`${BASE}/onboarding/stores`);
  },

  getStoreContext(outletId: string, roleId?: string | null, levelId?: string | null): Promise<StoreContext> {
    return apiClient.get<StoreContext>(`${BASE}/onboarding/stores/${encodeURIComponent(outletId)}/context`, {
      params: { roleId: roleId ?? undefined, levelId: levelId ?? undefined },
    });
  },

  /** `idempotencyKey` makes a retried create return the same draft. */
  createHire(idempotencyKey: string, body: { outletId?: string; roleId?: string } = {}): Promise<HireResponse> {
    return apiClient.post<HireResponse>(`${BASE}/hires`, body, {
      headers: { "x-idempotency-key": idempotencyKey },
    });
  },

  getHire(id: string): Promise<HireResponse> {
    return apiClient.get<HireResponse>(`${BASE}/hires/${encodeURIComponent(id)}`);
  },

  /** Saves part of a draft. Fails with 409 VERSION_CONFLICT when someone saved first. */
  updateHire(id: string, version: number, patch: HireDraftPatch): Promise<HireResponse> {
    return apiClient.patch<HireResponse>(`${BASE}/hires/${encodeURIComponent(id)}`, patch, {
      headers: { "If-Match": `"${version}"` },
    });
  },

  cancelHire(id: string, version?: number): Promise<HireResponse> {
    return apiClient.delete<HireResponse>(`${BASE}/hires/${encodeURIComponent(id)}`, {
      headers: version !== undefined ? { "If-Match": `"${version}"` } : undefined,
    });
  },

  listHires(params: { status?: HireStatus[]; outletId?: string; q?: string; cursor?: string; limit?: number } = {}) {
    return apiClient.get<{ items: HireListItem[]; nextCursor: string | null }>(`${BASE}/hires`, {
      params: {
        status: params.status?.join(","),
        outletId: params.outletId,
        q: params.q,
        cursor: params.cursor,
        limit: params.limit,
      },
    });
  },

  /** Sends for approval, or sends the invite at once when the caller approves hires there. */
  submitHire(id: string, version: number) {
    return apiClient.post<
      | { next: "AWAITING_APPROVAL"; approver: { userId: string | null; name: string | null } }
      | { next: "SENT"; userId: string; employeeCode: string; inviteId: string; firstWeekShifts: number; rehire: boolean }
      | { next: "ACTIVATED"; hireId: string; userId: string | null }
    >(`${BASE}/hires/${encodeURIComponent(id)}/submit`, undefined, { headers: { "If-Match": `"${version}"` } });
  },

  quickInvite(payload: {
    fullName: string;
    phone: string;
    roleId: string;
    outletId: string;
    firstDay?: string;
    payType?: PayType;
    payPaise: number;
    appKeys: AppKey[];
    beforeShift?: string[];
  }) {
    return apiClient.post<{
      next: "SENT";
      hireId: string;
      userId: string;
      employeeCode: string;
      inviteId: string;
      firstWeekShifts: number;
      rehire: boolean;
    }>(`${BASE}/hires/quick-invite`, payload);
  },

  approveHire(id: string) {
    return apiClient.post<{ next: "SENT"; employeeCode: string }>(`${BASE}/hires/${encodeURIComponent(id)}/approve`);
  },

  declineHire(id: string, reason: string) {
    return apiClient.post<{ declined: boolean }>(`${BASE}/hires/${encodeURIComponent(id)}/decline`, { reason });
  },

  getInvite(id: string) {
    return apiClient.get<InviteStatus>(`${BASE}/hires/${encodeURIComponent(id)}/invite`);
  },

  resendInvite(id: string) {
    return apiClient.post<{ resent: boolean }>(`${BASE}/hires/${encodeURIComponent(id)}/invite/resend`);
  },

  /** A fresh code and link, shown once; earlier ones stop working. */
  revealInviteCode(id: string) {
    return apiClient.post<{ code: string; link: string; expiresAt: string }>(`${BASE}/hires/${encodeURIComponent(id)}/invite/code`);
  },

  revokeHire(id: string, reason: string) {
    return apiClient.post<{ revoked: boolean }>(`${BASE}/hires/${encodeURIComponent(id)}/revoke`, { reason });
  },

  duplicateCheck(phone: string, hireId?: string): Promise<DuplicateCheckResult> {
    return apiClient.post<DuplicateCheckResult>(`${BASE}/hires/duplicate-check`, { phone, hireId });
  },
};
