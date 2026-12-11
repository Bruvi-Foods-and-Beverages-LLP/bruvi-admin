import type { TwoStepChallenge } from "./types";

/**
 * The 2-step challenge travels from the sign-in page to /verify in sessionStorage (this tab
 * only), never in the URL: the challenge token is a credential and the email is personal data.
 */
const KEY = "bruvi_hq_two_step";

export interface StoredTwoStep {
  email: string;
  challenge: TwoStepChallenge;
  rememberDevice: boolean;
  redirect: string;
}

export function saveTwoStep(state: StoredTwoStep): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage blocked: /verify falls back to the sign-in page
  }
}

export function readTwoStep(): StoredTwoStep | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTwoStep;
    if (typeof parsed.email !== "string" || typeof parsed.challenge?.challengeToken !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearTwoStep(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** Only same-site paths after sign-in (no open redirects). */
export function safeRedirect(target: string | null | undefined): string {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return "/";
  return target;
}
