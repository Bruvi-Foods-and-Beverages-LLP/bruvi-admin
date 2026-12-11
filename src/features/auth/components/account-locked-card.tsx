"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BruviIcon, ShieldCheckIcon, WordmarkIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  attemptDevice,
  attemptNetwork,
  clearAccountLock,
  formatAttemptTime,
  formatClockTime,
  formatCountdown,
  readAccountLock,
  type StoredAccountLock,
} from "../lock-state";

const emptySubscribe = () => () => {};

/**
 * Figma A006 "Account Locked" (node 474:221937).
 * Reached from the sign-in page after the backend answers 423 ACCOUNT_LOCKED; the lock details
 * arrive in sessionStorage. Counts down to the unlock time, then returns to sign-in.
 */
export function AccountLockedCard() {
  const router = useRouter();
  const mounted = React.useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [lock] = React.useState<StoredAccountLock | null>(() =>
    typeof window === "undefined" ? null : readAccountLock()
  );
  const [now, setNow] = React.useState(() => Date.now());

  const lockedUntilMs = lock ? Date.parse(lock.lockedUntil) : 0;
  const remainingMs = Math.max(0, lockedUntilMs - now);

  React.useEffect(() => {
    if (!mounted) return;
    if (!lock) {
      router.replace("/login");
      return;
    }
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [mounted, lock, router]);

  React.useEffect(() => {
    if (lock && remainingMs === 0 && mounted) {
      clearAccountLock();
      router.replace("/login");
    }
  }, [lock, remainingMs, mounted, router]);

  if (!mounted || !lock) {
    return <div className="min-h-[617px]" aria-busy="true" />;
  }

  const unlockAt = formatClockTime(lock.lockedUntil);
  const lockedAt = formatClockTime(lock.lockedAt);
  const minutes = lock.lockMinutes || 15;
  const contactHref = `mailto:?subject=${encodeURIComponent("BRUVI HQ sign-in locked")}&body=${encodeURIComponent(
    `Please unlock the HQ admin sign-in for ${lock.email} (Staff → profile → Access).\n\nError 423 · ACCOUNT-LOCKED · locked ${lockedAt}`
  )}`;

  return (
    <div className="w-full flex flex-col items-center justify-center gap-8 py-10 px-4">
      {/* Brand lockup */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2">
          <div className="text-[#1C3A66]">
            <WordmarkIcon width={132} height={32} />
          </div>
          <div className="bg-[#1C3A66] text-white text-[11px] font-bold font-sans px-2 py-0.5 rounded-[4px] tracking-wider uppercase leading-snug">
            HQ
          </div>
        </div>
        <span className="font-serif text-[11px] tracking-[0.2em] uppercase text-text-muted select-none">
          Brew | Vibe | Repeat
        </span>
      </div>

      {/* Card (480 wide, 24 radius, two drop shadows) */}
      <section
        aria-labelledby="account-locked-title"
        className="w-full max-w-[480px] bg-white rounded-[24px] shadow-[0px_8px_24px_0px_rgba(15,35,64,0.12),0px_24px_64px_0px_rgba(15,35,64,0.16)] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="pt-6 px-6 flex flex-col gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-[24px] bg-error-surface text-error">
            <BruviIcon name="lock" size={24} />
          </div>
          <h1 id="account-locked-title" className="font-sans font-extrabold text-[24px] leading-8 text-text">
            Account locked for {minutes} minutes
          </h1>
          <p className="font-sans text-[14px] leading-5 text-text-secondary">
            We locked <span className="break-all">{lock.email}</span> after {lock.maxFailures || 5} failed password
            attempts. Try again at {unlockAt}, or ask an HQ Admin to unlock it now.
          </p>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-4">
          {/* Unlock banner with countdown */}
          <div className="flex items-center justify-between gap-4 p-4 rounded-[16px] bg-error-surface">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="font-sans font-bold text-[14px] leading-5 text-text">Sign-in unlocks at {unlockAt}</span>
              <span className="font-sans font-medium text-[12px] leading-4 text-text-secondary">
                Resetting your password also unlocks it.
              </span>
            </div>
            <span
              className="font-display font-black text-[24px] leading-8 text-error tabular-nums shrink-0"
              role="timer"
              aria-live="off"
              aria-label={`Unlocks in ${formatCountdown(remainingMs)}`}
            >
              {formatCountdown(remainingMs)}
            </span>
          </div>

          {/* Failed attempts */}
          <div className="flex flex-col gap-2">
            <h2 className="font-sans font-bold text-[14px] leading-5 text-text">Failed attempts · was this you?</h2>
            {lock.attempts.length > 0 ? (
              <ul className="rounded-[16px] border border-[#DCE2EA] px-[17px] py-px">
                {lock.attempts.map((attempt, i) => (
                  <li
                    key={`${attempt.at}-${i}`}
                    className="flex items-center gap-3 pt-2 pb-[9px] last:pb-2 border-b border-[#DCE2EA] last:border-b-0"
                  >
                    <span className="w-16 shrink-0 font-sans font-bold text-[12px] leading-4 text-text tabular-nums">
                      {formatAttemptTime(attempt.at)}
                    </span>
                    <span className="flex-1 min-w-0 truncate font-sans font-medium text-[12px] leading-4 text-text-secondary">
                      {attemptDevice(attempt)}
                    </span>
                    <span className="shrink-0 font-sans font-medium text-[12px] leading-4 text-text-secondary">
                      {attemptNetwork(attempt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-[16px] border border-[#DCE2EA] px-[17px] py-3 font-sans font-medium text-[12px] leading-4 text-text-secondary">
                No attempt details were recorded.
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Button asChild variant="workspace" className="flex-1 font-sans font-bold">
              <a href={contactHref}>Contact an Admin</a>
            </Button>
            <Button
              type="button"
              variant="default"
              className="flex-1 font-sans font-bold"
              disabled
              title="Password reset by email is coming in the next release. Ask an HQ Admin to unlock you now."
            >
              Reset password
            </Button>
          </div>
        </div>

        {/* Footer note */}
        <div className="bg-[#F5F7FA] border-t border-[#DCE2EA] px-6 pt-[17px] pb-4 flex items-center gap-3">
          <ShieldCheckIcon size={20} className="text-text-secondary shrink-0" />
          <p className="font-sans font-medium text-[12px] leading-4 text-text-secondary">
            Error 423 · ACCOUNT-LOCKED{lockedAt ? ` · locked ${lockedAt}` : ""} · Admins unlock from Staff → your
            profile → Access
          </p>
        </div>
      </section>

      {/* Legal footer */}
      <footer className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-[12px] leading-4 font-sans font-medium text-text-muted">
        <span>© 2026 BRUVI Coffee · HQ Admin v1.0</span>
        <span>·</span>
        <a href="#privacy" className="font-semibold text-text-secondary hover:text-text">
          Privacy
        </a>
        <a href="#help" className="font-semibold text-text-secondary hover:text-text">
          Help centre
        </a>
        <span>·</span>
        <span>Authorised BRUVI staff only · sign-ins are logged</span>
      </footer>
    </div>
  );
}
