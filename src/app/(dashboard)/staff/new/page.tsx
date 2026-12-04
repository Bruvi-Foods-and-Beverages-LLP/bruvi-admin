"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Info, Loader2 } from "lucide-react";
import { OnboardingWizardHeader } from "@/components/staff/onboarding/onboarding-wizard-header";
import { StepDetails } from "@/components/staff/onboarding/step-details";
import { StepRoleStore } from "@/components/staff/onboarding/step-role-store";
import { StepDocumentsPay } from "@/components/staff/onboarding/step-documents-pay";
import { StepAccessTraining } from "@/components/staff/onboarding/step-access-training";
import { StepReviewInvite } from "@/components/staff/onboarding/step-review-invite";
import type { OnboardingStep, StepProps } from "@/components/staff/onboarding/types";
import { useHireDraft } from "@/components/staff/onboarding/use-hire-draft";
import { ApiClientError } from "@/lib/api/client";
import {
  StaffOnboardingApi,
  type HireableStore,
  type OnboardingOptions,
  type StoreContext,
} from "@/lib/api/staff-onboarding";

/** A create that failed half-way is retried with the same key, so it makes one draft. */
const NEW_HIRE_KEY = "bruvi_new_hire_idempotency_key";
const EDITABLE = new Set(["DRAFT", "DECLINED", "ACCEPTED"]);

export default function NewStaffPage() {
  return (
    <React.Suspense fallback={<CenteredStatus text="Loading…" />}>
      <NewStaffWizard />
    </React.Suspense>
  );
}

function NewStaffWizard() {
  const router = useRouter();
  const params = useSearchParams();
  const hireId = params.get("hire");

  const [createError, setCreateError] = React.useState<string | null>(null);
  const [options, setOptions] = React.useState<OnboardingOptions | null>(null);
  const [stores, setStores] = React.useState<HireableStore[]>([]);
  const [referenceError, setReferenceError] = React.useState<string | null>(null);
  const [loadedContext, setContext] = React.useState<StoreContext | null>(null);
  const [step, setStep] = React.useState<OnboardingStep>(1);
  const [attempted, setAttempted] = React.useState<Set<OnboardingStep>>(new Set());
  const [sending, setSending] = React.useState(false);
  const [sendError, setSendError] = React.useState<string | null>(null);

  const draft = useHireDraft(hireId);
  const { hire, validation } = draft;

  // No draft in the URL yet: start one (once, even when effects run twice in development).
  const creatingRef = React.useRef(false);
  React.useEffect(() => {
    if (hireId || creatingRef.current) return;
    creatingRef.current = true;
    let key = window.sessionStorage.getItem(NEW_HIRE_KEY);
    if (!key) {
      key = crypto.randomUUID();
      window.sessionStorage.setItem(NEW_HIRE_KEY, key);
    }
    const create = (attempt: number): Promise<void> =>
      StaffOnboardingApi.createHire(key!)
        .then((res) => {
          window.sessionStorage.removeItem(NEW_HIRE_KEY);
          router.replace(`/staff/new?hire=${res.hire.id}`);
        })
        .catch((error) => {
          // 409: the same key is still being processed (a retry raced the first call).
          if (error instanceof ApiClientError && error.statusCode === 409 && attempt < 3) {
            return new Promise<void>((resolve) => setTimeout(resolve, 800)).then(() => create(attempt + 1));
          }
          creatingRef.current = false;
          setCreateError(error instanceof Error ? error.message : "Could not start a new hire.");
        });
    void create(1);
  }, [hireId, router]);

  // Option lists and the stores this user can hire into.
  React.useEffect(() => {
    Promise.all([StaffOnboardingApi.getOptions(), StaffOnboardingApi.listStores()])
      .then(([opts, storeList]) => {
        setOptions(opts);
        setStores(storeList.stores);
      })
      .catch((error) => setReferenceError(error instanceof Error ? error.message : "Could not load the wizard."));
  }, []);

  // Store context follows the chosen store, role and level.
  const outletId = hire?.outletId ?? null;
  const roleId = hire?.roleId ?? null;
  const levelId = hire?.levelId ?? null;
  React.useEffect(() => {
    if (!outletId) return;
    let cancelled = false;
    StaffOnboardingApi.getStoreContext(outletId, roleId, levelId)
      .then((ctx) => !cancelled && setContext(ctx))
      .catch(() => !cancelled && setContext(null));
    return () => {
      cancelled = true;
    };
  }, [outletId, roleId, levelId]);

  // Only the context of the store chosen now (an earlier store's context is ignored).
  const context = outletId && loadedContext?.store.id === outletId ? loadedContext : null;

  // A hire that has been sent is followed on the tracker, not edited here.
  React.useEffect(() => {
    if (hire && !EDITABLE.has(hire.status)) router.replace(`/staff/onboarding?hire=${hire.id}`);
  }, [hire, router]);

  const errors = React.useMemo(() => {
    const out: Record<string, string> = {};
    if (validation) {
      for (const s of attempted) {
        if (s === 5) continue;
        for (const e of validation.steps[s].errors) out[e.field] ??= e.message;
      }
    }
    return { ...out, ...draft.fieldErrors };
  }, [validation, attempted, draft.fieldErrors]);

  const sendInvite = async () => {
    if (!hire || sending) return;
    setAttempted(new Set([1, 2, 3, 4, 5]));
    setSending(true);
    setSendError(null);
    try {
      await draft.flush();
      const res = await StaffOnboardingApi.submitHire(hire.id, draft.getVersion());
      if (res.next === "ACTIVATED") {
        router.push("/staff");
      } else {
        router.push(`/staff/onboarding?hire=${hire.id}`);
      }
    } catch (error) {
      const body = error instanceof ApiClientError ? (error.response as unknown as { message?: string; code?: string }) : null;
      setSendError(body?.message ?? "Could not send the invite.");
      setSending(false);
    }
  };

  const goTo = async (target: OnboardingStep) => {
    setAttempted((prev) => new Set(prev).add(step));
    await draft.flush();
    setStep(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (createError || referenceError || draft.loadError) {
    return (
      <div className="mx-auto w-full max-w-[640px] rounded-[16px] border border-border bg-surface p-6 shadow-card">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
          <div>
            <p className="text-label-semi text-text">{draft.loadError ?? "Could not open the invite wizard"}</p>
            <p className="mt-1 text-caption text-text-secondary">{createError ?? referenceError}</p>
            <Link href="/staff" className="mt-3 inline-block text-label-semi text-primary hover:underline">
              Back to people
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!hire || !options) return <CenteredStatus text={hireId ? "Loading the draft…" : "Starting a new hire…"} />;

  const completeSteps = validation
    ? ([1, 2, 3, 4, 5] as const).filter((s) => validation.steps[s].complete)
    : [];
  const ready = validation?.readyToSubmit ?? false;

  const statusLabel =
    draft.saveState === "saving" || draft.saveState === "pending"
      ? "Saving…"
      : draft.saveState === "error"
        ? "Couldn’t save"
        : hire.status === "ACCEPTED"
          ? step === 5 && ready
            ? "Ready to approve"
            : "Accepted · Onboarding"
          : hire.status === "DECLINED"
            ? "Declined · edit to resubmit"
            : step === 5 && ready
              ? "Ready to invite"
              : draft.saveState === "saved"
                ? "Draft saved"
                : "Draft";

  const stepProps: StepProps = { hire, options, stores, context, errors, onChange: draft.update };

  return (
    <div className="mx-auto w-full max-w-[1136px] space-y-6">
      <OnboardingWizardHeader
        fullName={hire.fullName ?? ""}
        currentStep={step}
        onStepSelect={(target) => void goTo(target)}
        onSaveDraft={() => void draft.flush()}
        onPrimaryAction={() => {
          if (step < 5) void goTo((step + 1) as OnboardingStep);
          else void sendInvite();
        }}
        statusLabel={statusLabel}
        statusTone={draft.saveState === "error" ? "error" : step === 5 && ready ? "success" : "neutral"}
        completeSteps={completeSteps}
        isSubmitting={sending}
        primaryDisabled={step === 5 && (!ready || draft.saveState === "error")}
        primaryTitle={step === 5 && !ready ? "Finish the steps listed below first." : undefined}
        isAcceptedHire={hire.status === "ACCEPTED"}
      />

      {draft.conflictNotice && (
        <Banner tone="info" onDismiss={draft.dismissConflict}>
          Someone else edited this draft at the same time. Their changes are shown, and yours were saved on top.
        </Banner>
      )}
      {draft.saveState === "error" && draft.saveError && <Banner tone="error">{draft.saveError}</Banner>}
      {sendError && <Banner tone="error">{sendError}</Banner>}

      {step === 1 && <StepDetails {...stepProps} />}
      {step === 2 && <StepRoleStore {...stepProps} />}
      {step === 3 && <StepDocumentsPay {...stepProps} validation={validation} />}
      {step === 4 && <StepAccessTraining {...stepProps} />}
      {step === 5 && (
        <StepReviewInvite
          {...stepProps}
          validation={validation}
          isAcceptedHire={hire.status === "ACCEPTED"}
          onJumpToStep={(s) => void goTo(s)}
        />
      )}
    </div>
  );
}

function Banner({
  tone,
  children,
  onDismiss,
}: {
  tone: "info" | "error";
  children: React.ReactNode;
  onDismiss?: () => void;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "flex items-start gap-3 rounded-[16px] border border-error/30 bg-error-surface p-4"
          : "flex items-start gap-3 rounded-[16px] border border-info/20 bg-info-surface p-4"
      }
    >
      {tone === "error" ? (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
      )}
      <p className="flex-1 text-body-s text-text">{children}</p>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="text-label text-text-secondary hover:text-text">
          Dismiss
        </button>
      )}
    </div>
  );
}

function CenteredStatus({ text }: { text: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-24 text-body-s text-text-secondary">
      <Loader2 className="h-4 w-4 animate-spin" />
      {text}
    </div>
  );
}
