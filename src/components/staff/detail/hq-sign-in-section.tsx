"use client";

import * as React from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api/client";
import { AdminSignInSecurityApi } from "@/lib/api/admin-sign-in-security";
import { errorMessage } from "@/lib/api/staff-management";
import { useAuthStore } from "@/stores/use-auth-store";
import { attemptDevice, attemptNetwork, formatAttemptTime, formatClockTime } from "@/features/auth/lock-state";
import type { SignInSecurityState } from "@/features/auth/types";
import { Chip, Section } from "./parts";

/** Roles allowed to read and lift the lock (matches the backend controller). */
const SECURITY_ROLES = ["SUPER_ADMIN", "ADMIN", "HQ_OPS"];

/**
 * HQ admin sign-in card on Staff → person → Access: whether 5 failed passwords locked them out
 * (Figma A006 "Admins unlock from Staff → … → Security") and an Unlock now action.
 * Shown only for people who have an HQ password, and only to roles that may unlock.
 */
export function HqSignInSection({
  staffId,
  canManage,
  onToast,
}: {
  staffId: string;
  canManage: boolean;
  onToast: (text: string, error?: boolean) => void;
}) {
  const allowed = useAuthStore((s) => s.hasRole(SECURITY_ROLES));
  const [state, setState] = React.useState<SignInSecurityState | null>(null);
  const [hidden, setHidden] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [unlocking, setUnlocking] = React.useState(false);
  const [now, setNow] = React.useState(() => Date.now());

  const load = React.useCallback(async () => {
    try {
      const next = await AdminSignInSecurityApi.get(staffId);
      setState(next);
      setLoadError(null);
      setNow(Date.now());
    } catch (e) {
      // No HQ sign-in email (404) or not allowed (403): nothing to show
      if (e instanceof ApiClientError && (e.statusCode === 404 || e.statusCode === 403)) {
        setHidden(true);
        return;
      }
      setLoadError(errorMessage(e, "Could not load the sign-in status."));
    }
  }, [staffId]);

  React.useEffect(() => {
    if (allowed) void load();
  }, [allowed, load]);

  // A lock ends by itself: refresh the card when it does
  const lockedUntilMs = state?.locked && state.lockedUntil ? Date.parse(state.lockedUntil) : 0;
  React.useEffect(() => {
    if (!lockedUntilMs) return;
    const wait = lockedUntilMs - Date.now();
    if (wait <= 0) return;
    const timer = window.setTimeout(() => void load(), wait + 1000);
    return () => window.clearTimeout(timer);
  }, [lockedUntilMs, load]);

  if (!allowed || hidden) return null;
  if (!state && !loadError) return null;
  if (state && !state.hasPassword) return null;

  const unlock = async () => {
    setUnlocking(true);
    try {
      const res = await AdminSignInSecurityApi.unlock(staffId);
      onToast(res.wasLocked ? "Unlocked. They can sign in to HQ admin now." : "They were not locked out.");
      await load();
    } catch (e) {
      onToast(errorMessage(e, "Could not unlock their sign-in."), true);
    } finally {
      setUnlocking(false);
    }
  };

  const locked = Boolean(state?.locked && lockedUntilMs > now);
  const failures = state?.failures ?? [];

  return (
    <Section
      title="HQ admin sign-in"
      meta={locked ? `Locked until ${formatClockTime(state?.lockedUntil)}` : undefined}
      actions={
        canManage && locked ? (
          <Button type="button" variant="default" size="compact" disabled={unlocking} onClick={() => void unlock()}>
            {unlocking ? "Unlocking…" : "Unlock now"}
          </Button>
        ) : undefined
      }
    >
      {loadError ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-body-s text-error">{loadError}</p>
          <button type="button" onClick={() => void load()} className="cursor-pointer text-caption-bold text-primary hover:underline">
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
              <p className="text-body-s text-text">
                {locked
                  ? `Locked after ${failures.length} failed passwords. It unlocks by itself at ${formatClockTime(state?.lockedUntil)}.`
                  : failures.length > 0
                    ? `${failures.length} failed password${failures.length === 1 ? "" : "s"} in the last 15 minutes. Five lock the account for 15 minutes.`
                    : "No failed passwords in the last 15 minutes."}
              </p>
            </div>
            <Chip tone={locked ? "error" : "success"} dot>
              {locked ? "Locked" : "Can sign in"}
            </Chip>
          </div>
          {failures.length > 0 && (
            <ul className="rounded-[12px] border border-border px-4">
              {failures.map((a, i) => (
                <li key={`${a.at}-${i}`} className="flex items-center gap-3 border-b border-border py-2 last:border-b-0">
                  <span className="w-16 shrink-0 text-caption-bold text-text tnum">{formatAttemptTime(a.at)}</span>
                  <span className="min-w-0 flex-1 truncate text-caption text-text-secondary">{attemptDevice(a)}</span>
                  <span className="shrink-0 text-caption text-text-secondary">{attemptNetwork(a)}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Section>
  );
}
