import { apiClient } from "@/lib/api/client";
import type { SignInSecurityState } from "@/features/auth/types";

/** HQ admin sign-in security of one person: the A006 lock and its unlock. */
export const AdminSignInSecurityApi = {
  get(userId: string) {
    return apiClient.get<SignInSecurityState>(`/admin/users/${encodeURIComponent(userId)}/sign-in-security`);
  },
  unlock(userId: string) {
    return apiClient.post<{ userId: string; unlocked: boolean; wasLocked: boolean }>(
      `/admin/users/${encodeURIComponent(userId)}/sign-in-security/unlock`
    );
  },
};
