"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, KeyRound, Loader2, MailCheck } from "lucide-react";
import { ShieldCheckIcon, WordmarkIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils/cn";
import { useAuthStore } from "@/stores/use-auth-store";
import { AdminAuthClient, AdminAuthError } from "../api/auth-client";
import { clearTwoStep, readTwoStep, safeRedirect, saveTwoStep, type StoredTwoStep } from "../two-step-state";

const emptySubscribe = () => () => {};
const CODE_LENGTH = 6;

/** "Sun 1 Nov" */
function trustUntilLabel(): string {
  const d = new Date(Date.now() + 30 * 86_400_000);
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/**
 * Figma A003 "Two-step verification" (node 474:221598), with the code sent by email.
 * Reached after a correct password; the challenge arrives in sessionStorage.
 */
export function TwoStepCard() {
  const router = useRouter();
  const mounted = React.useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [state, setState] = React.useState<StoredTwoStep | null>(() =>
    typeof window === "undefined" ? null : readTwoStep()
  );
  const [digits, setDigits] = React.useState<string[]>(() => Array(CODE_LENGTH).fill(""));
  const [trustDevice, setTrustDevice] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [verifying, setVerifying] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [now, setNow] = React.useState(() => Date.now());
  const inputs = React.useRef<Array<HTMLInputElement | null>>([]);

  React.useEffect(() => {
    if (!mounted) return;
    if (!state) {
      router.replace("/login");
      return;
    }
    inputs.current[0]?.focus();
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [mounted, state, router]);

  const backToSignIn = React.useCallback(() => {
    clearTwoStep();
    router.replace("/login");
  }, [router]);

  const submit = async (code: string) => {
    if (!state || verifying) return;
    if (!/^\d{6}$/.test(code)) {
      setError("Enter all 6 digits of the code.");
      return;
    }
    setVerifying(true);
    setError(null);
    setNotice(null);
    try {
      const auth = await AdminAuthClient.verifyTwoStep(state.email, state.challenge.challengeToken, code, trustDevice);
      clearTwoStep();
      useAuthStore.getState().setAuth(auth);
      router.replace(safeRedirect(state.redirect));
    } catch (err) {
      setVerifying(false);
      setDigits(Array(CODE_LENGTH).fill(""));
      inputs.current[0]?.focus();
      if (err instanceof AdminAuthError && err.code === "TWO_STEP_EXPIRED") {
        clearTwoStep();
        setError(`${err.message}`);
        setState(null);
        window.setTimeout(() => router.replace("/login"), 2500);
        return;
      }
      setError(err instanceof Error ? err.message : "That code did not work. Try again.");
    }
  };

  const resend = async () => {
    if (!state || resending) return;
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const challenge = await AdminAuthClient.resendTwoStep(state.challenge.challengeToken);
      const next = { ...state, challenge };
      saveTwoStep(next);
      setState(next);
      setDigits(Array(CODE_LENGTH).fill(""));
      setNotice(`New code sent to ${challenge.emailMasked}. The old one no longer works.`);
      inputs.current[0]?.focus();
    } catch (err) {
      if (err instanceof AdminAuthError && err.code === "TWO_STEP_EXPIRED") {
        backToSignIn();
        return;
      }
      setError(err instanceof Error ? err.message : "Could not send a new code.");
    } finally {
      setResending(false);
    }
  };

  const setDigit = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      setDigits((d) => d.map((v, i) => (i === index ? "" : v)));
      return;
    }
    // Typing or pasting several digits fills the following boxes
    const next = [...digits];
    let i = index;
    for (const ch of clean.slice(0, CODE_LENGTH - index)) next[i++] = ch;
    setDigits(next);
    if (i >= CODE_LENGTH) {
      inputs.current[CODE_LENGTH - 1]?.blur();
      void submit(next.join(""));
    } else {
      inputs.current[i]?.focus();
    }
  };

  const onKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
      setDigits((d) => d.map((v, i) => (i === index - 1 ? "" : v)));
      e.preventDefault();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  if (!mounted || !state) {
    return (
      <div className="min-h-[569px] flex items-center justify-center" aria-busy="true">
        {error && <p className="text-[14px] font-sans text-[#C0352B]">{error} Taking you back to sign in…</p>}
      </div>
    );
  }

  const resendIn = Math.max(0, Math.ceil((Date.parse(state.challenge.resendAvailableAt) - now) / 1000));
  const expired = Date.parse(state.challenge.expiresAt) <= now;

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

      <section
        aria-labelledby="two-step-title"
        className="w-full max-w-[480px] bg-white rounded-[24px] shadow-[0px_8px_24px_0px_rgba(15,35,64,0.12),0px_24px_64px_0px_rgba(15,35,64,0.16)] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="pt-6 px-6 flex flex-col gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-[24px] bg-surface-brand text-[#1C3A66]">
            <MailCheck className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <h1 id="two-step-title" className="font-sans font-extrabold text-[24px] leading-8 text-text">
            Two-step verification
          </h1>
          <p className="font-sans text-[14px] leading-5 text-text-secondary">
            Enter the 6-digit code we emailed to <span className="break-all">{state.email}</span>.
          </p>
        </div>

        <form
          className="p-6 flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(digits.join(""));
          }}
        >
          {(error || notice) && (
            <div
              role={error ? "alert" : "status"}
              className={cn(
                "flex items-start gap-2.5 p-3.5 rounded-[12px] text-[13px] font-sans font-medium",
                error ? "bg-[#FCE8E6] border border-[#F5C2BE] text-[#C0352B]" : "bg-surface-brand text-[#1C3A66]"
              )}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1">{error ?? notice}</div>
            </div>
          )}

          {/* Code boxes */}
          <div className="flex flex-col gap-2">
            <label htmlFor="two-step-digit-0" className="font-sans font-bold text-[14px] leading-5 text-text">
              Email code
            </label>
            <div className="flex gap-3" role="group" aria-label="6-digit code">
              {digits.map((d, i) => (
                <input
                  key={i}
                  id={`two-step-digit-${i}`}
                  ref={(el) => {
                    inputs.current[i] = el;
                  }}
                  value={d}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onKeyDown={(e) => onKeyDown(i, e)}
                  onFocus={(e) => e.target.select()}
                  inputMode="numeric"
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  maxLength={i === 0 ? CODE_LENGTH : 1}
                  disabled={verifying}
                  aria-label={`Digit ${i + 1}`}
                  className={cn(
                    "h-14 w-12 rounded-[12px] bg-white text-center font-display text-[24px] leading-8 text-text outline-none transition-all",
                    "border-[1.5px] border-[#7F8CA0] hover:border-[#55647A] focus:border-[2px] focus:border-[#2F5690] focus:shadow-[0px_0px_0px_4px_rgba(205,233,249,1)]",
                    error && "border-[#C0352B]",
                    "disabled:bg-[#F5F7FA]"
                  )}
                />
              ))}
            </div>
            <p className="font-sans font-medium text-[12px] leading-4 text-text-muted">
              {expired
                ? "This code has expired. Send a new one."
                : `Sent to ${state.challenge.emailMasked} · works for 10 minutes · check spam if it hasn't arrived`}
            </p>
          </div>

          <Checkbox
            checked={trustDevice}
            onCheckedChange={setTrustDevice}
            title="Trust this device for 30 days"
            description={`Skips the code on this browser until ${trustUntilLabel()}. Not on shared PCs.`}
          />

          <Button type="submit" variant="default" className="w-full font-sans font-bold" disabled={verifying}>
            {verifying ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Verifying…
              </span>
            ) : (
              "Verify"
            )}
          </Button>

          <div className="flex items-center justify-between min-h-11">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#1C3A66]" />
              <button
                type="button"
                onClick={() => void resend()}
                disabled={resending || resendIn > 0}
                className="font-sans font-bold text-[14px] leading-5 text-[#1C3A66] underline underline-offset-2 disabled:no-underline disabled:text-text-muted cursor-pointer disabled:cursor-default"
              >
                {resending ? "Sending…" : resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
              </button>
            </div>
            <button
              type="button"
              onClick={backToSignIn}
              className="font-sans font-bold text-[14px] leading-5 text-text-secondary hover:text-text cursor-pointer"
            >
              Back to sign in
            </button>
          </div>
        </form>

        <div className="bg-[#F5F7FA] border-t border-[#DCE2EA] px-6 pt-[17px] pb-4 flex items-center gap-3">
          <ShieldCheckIcon size={20} className="text-text-secondary shrink-0" />
          <p className="font-sans font-medium text-[12px] leading-4 text-text-secondary">
            No email? An HQ Admin can reset 2-step verification from your staff profile.
          </p>
        </div>
      </section>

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
