import type { AdminUser, AdminProfileData, UserRole } from "@/types/auth";

export type { AdminUser, AdminProfileData, UserRole };

export interface SignInFormData {
  email: string;
  password: string;
  rememberDevice: boolean;
}

export type AuthChannel = "GOOGLE_WORKSPACE" | "CREDENTIALS";

export interface AuthState {
  isLoading: boolean;
  error: string | null;
  channel: AuthChannel | null;
}

/** One failed sign-in attempt as the backend reports it (IP already masked). */
export interface FailedSignInAttempt {
  at: string;
  browser: string;
  os: string;
  ipMasked: string | null;
  location: string | null;
}

/** `details` of a 423 ACCOUNT_LOCKED answer from POST /admin/auth/login. */
export interface AccountLockDetails {
  lockedAt: string | null;
  lockedUntil: string;
  maxFailures: number;
  lockMinutes: number;
  attempts: FailedSignInAttempt[];
}

/** GET /admin/users/:id/sign-in-security */
export interface SignInSecurityState {
  userId: string;
  hasPassword: boolean;
  locked: boolean;
  lockedAt: string | null;
  lockedUntil: string | null;
  failures: FailedSignInAttempt[];
}

/** Figma A003: a correct password, now the 6-digit code emailed to the person. */
export interface TwoStepChallenge {
  challengeToken: string;
  method: "EMAIL";
  emailMasked: string;
  expiresAt: string;
  resendAvailableAt: string;
  codeLength: number;
}

/** GET /admin/auth/sign-in-options */
export interface SignInOptions {
  twoStep: { enabled: boolean; method: "EMAIL" };
  google: { enabled: boolean; clientId: string | null; hostedDomain: string };
}

export interface AdminAuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenFamilyId: string;
  expiresInSeconds: number;
  user: AdminUser;
  /** After "Trust this device for 30 days". */
  trustedDevice?: { token: string; expiresAt: string };
}
