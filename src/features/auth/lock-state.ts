import type { AccountLockDetails, FailedSignInAttempt } from "./types";

/**
 * The 423 answer travels from the sign-in page to /locked in sessionStorage (this tab only),
 * never in the URL: the email is personal data and must not land in history or logs.
 */
const KEY = "bruvi_hq_account_lock";

export interface StoredAccountLock extends AccountLockDetails {
  email: string;
}

export function saveAccountLock(email: string, details: AccountLockDetails): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...details, email }));
  } catch {
    // Storage blocked: /locked falls back to the sign-in page
  }
}

export function readAccountLock(): StoredAccountLock | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAccountLock;
    if (typeof parsed.email !== "string" || typeof parsed.lockedUntil !== "string" || !Array.isArray(parsed.attempts)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearAccountLock(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** "9:53 am" */
export function formatClockTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();
}

/** "9:38:00" (Figma attempt list: 12-hour clock with seconds, no am/pm) */
export function formatAttemptTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const h = d.getHours() % 12 || 12;
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${h}:${mm}:${ss}`;
}

/** "11:42" for a remaining duration in milliseconds. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** "Chrome 129 · macOS" */
export function attemptDevice(a: FailedSignInAttempt): string {
  return `${a.browser} · ${a.os}`;
}

/** "HQ office · 49.207.x.x" */
export function attemptNetwork(a: FailedSignInAttempt): string {
  const ip = a.ipMasked ?? "Unknown network";
  return a.location ? `${a.location} · ${ip}` : ip;
}
