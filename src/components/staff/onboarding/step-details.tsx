"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2 } from "lucide-react";
import { FormCard } from "@/components/ui/form-card";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { cn } from "@/lib/utils/cn";
import {
  StaffOnboardingApi,
  type DuplicateCheckResult,
  type EmergencyRelation,
  type HowJoined,
} from "@/lib/api/staff-onboarding";
import { CommitInput } from "./commit-input";
import { formatPhone, type StepProps } from "./types";

type DuplicateState =
  | { kind: "none" }
  | { kind: "checking" }
  | { kind: "done"; result: DuplicateCheckResult }
  | { kind: "failed" };

export function StepDetails({ hire, options, context, errors, onChange }: StepProps) {
  const [checked, setChecked] = React.useState<{ phone: string; state: DuplicateState } | null>(null);

  // Check the saved phone against staff, customers and other open hires.
  React.useEffect(() => {
    if (!hire.phone) return;
    const phone = hire.phone;
    let cancelled = false;
    StaffOnboardingApi.duplicateCheck(phone, hire.id)
      .then((result) => !cancelled && setChecked({ phone, state: { kind: "done", result } }))
      .catch(() => !cancelled && setChecked({ phone, state: { kind: "failed" } }));
    return () => {
      cancelled = true;
    };
  }, [hire.phone, hire.id]);

  const duplicate: DuplicateState = !hire.phone
    ? { kind: "none" }
    : checked?.phone === hire.phone
      ? checked.state
      : { kind: "checking" };

  const referrers = React.useMemo(() => {
    const seen = new Set<string>();
    return [...(context?.managers ?? []), ...(context?.buddies ?? [])].filter((p) => {
      if (seen.has(p.userId)) return false;
      seen.add(p.userId);
      return true;
    });
  }, [context]);

  const toggleLanguage = (code: string) => {
    const next = hire.languages.includes(code)
      ? hire.languages.filter((c) => c !== code)
      : [...hire.languages, code];
    if (next.length <= 6) onChange({ languages: next });
  };

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* Left Column */}
      <div className="space-y-4">
        <FormCard title="Person">
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Full name" required error={errors.fullName}>
                <FormInput
                  className="h-12 px-4"
                  value={hire.fullName ?? ""}
                  maxLength={128}
                  invalid={!!errors.fullName}
                  onChange={(e) => onChange({ fullName: e.target.value })}
                  placeholder="e.g. Pooja Nair"
                  autoComplete="off"
                />
              </FormField>
              <FormField
                label="Preferred name"
                hint="Shown on KDS tickets and the rota."
                error={errors.preferredName}
              >
                <FormInput
                  className="h-12 px-4"
                  value={hire.preferredName ?? ""}
                  maxLength={32}
                  invalid={!!errors.preferredName}
                  onChange={(e) => onChange({ preferredName: e.target.value })}
                  placeholder="e.g. Pooja"
                  autoComplete="off"
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Phone" required hint="Used to sign in to the staff app." error={errors.phone}>
                <CommitInput
                  className="h-12 px-4 tnum"
                  type="tel"
                  inputMode="tel"
                  value={formatPhone(hire.phone)}
                  invalid={!!errors.phone}
                  onCommit={(value) => onChange({ phone: value || null }, { immediate: true })}
                  placeholder="+91 98204 11214"
                  autoComplete="off"
                />
              </FormField>
              <FormField label="Email" hint="Optional. Used for the offer letter." error={errors.email}>
                <CommitInput
                  className="h-12 px-4"
                  type="email"
                  value={hire.email ?? ""}
                  invalid={!!errors.email}
                  onCommit={(value) => onChange({ email: value || null }, { immediate: true })}
                  placeholder="name@example.com"
                  autoComplete="off"
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Date of birth" required hint="Must be 18 or older on their first day." error={errors.dob}>
                <FormInput
                  className="h-12 px-4"
                  type="date"
                  value={hire.dob ?? ""}
                  max={new Date().toISOString().slice(0, 10)}
                  invalid={!!errors.dob}
                  onChange={(e) => onChange({ dob: e.target.value || null }, { immediate: true })}
                />
              </FormField>
              <FormField label="Languages" hint="Up to 6.">
                <div className="flex flex-wrap gap-1.5">
                  {options.languages.map((lang) => {
                    const selected = hire.languages.includes(lang.code);
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleLanguage(lang.code)}
                        className={cn(
                          "rounded-[12px] border px-2.5 py-1 text-caption-bold transition-colors",
                          selected
                            ? "border-primary bg-surface-brand text-text"
                            : "border-border bg-surface text-text-secondary hover:border-border-input",
                        )}
                      >
                        {lang.label}
                      </button>
                    );
                  })}
                </div>
              </FormField>
            </div>
          </div>
        </FormCard>

        <FormCard title="Emergency contact">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Name" error={errors.emergency && !hire.emergencyName ? errors.emergency : undefined}>
              <FormInput
                className="h-12 px-4"
                value={hire.emergencyName ?? ""}
                maxLength={64}
                onChange={(e) => onChange({ emergencyName: e.target.value })}
                placeholder="e.g. Sunita Nair"
                autoComplete="off"
              />
            </FormField>
            <FormField label="Relation">
              <FormSelect
                className="h-12 px-4"
                value={hire.emergencyRelation ?? ""}
                onChange={(e) =>
                  onChange({ emergencyRelation: (e.target.value || null) as EmergencyRelation | null }, { immediate: true })
                }
              >
                <option value="">Choose…</option>
                {options.relations.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </FormSelect>
            </FormField>
            <FormField label="Phone" error={errors.emergencyPhone}>
              <CommitInput
                className="h-12 px-4 tnum"
                type="tel"
                inputMode="tel"
                value={formatPhone(hire.emergencyPhone)}
                invalid={!!errors.emergencyPhone}
                onCommit={(value) => onChange({ emergencyPhone: value || null }, { immediate: true })}
                placeholder="+91 98204 00912"
                autoComplete="off"
              />
            </FormField>
          </div>
        </FormCard>
      </div>

      {/* Right Column */}
      <div className="space-y-4">
        <FormCard title="How they joined">
          <div className="space-y-3">
            {options.howJoined.map((option) => {
              const selected = hire.howJoined === option.code;
              return (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => onChange({ howJoined: option.code as HowJoined }, { immediate: true })}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-[12px] border p-3.5 text-left transition-colors",
                    selected
                      ? "border-primary bg-surface-brand"
                      : "border-border bg-surface hover:border-border-input",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                      selected ? "border-primary" : "border-border-input",
                    )}
                  >
                    {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-label-semi text-text">{option.label}</p>
                    <p className="mt-0.5 text-caption text-text-secondary">{option.subtitle}</p>
                  </div>
                </button>
              );
            })}
            {errors.howJoined && <p className="text-caption text-error">{errors.howJoined}</p>}
            {hire.howJoined === "REFERRED" && (
              <FormField label="Referred by" error={errors.referredByUserId}>
                {referrers.length ? (
                  <FormSelect
                    className="h-12 px-4"
                    value={hire.referredByUserId ?? ""}
                    invalid={!!errors.referredByUserId}
                    onChange={(e) => onChange({ referredByUserId: e.target.value || null }, { immediate: true })}
                  >
                    <option value="">Choose who referred them…</option>
                    {referrers.map((p) => (
                      <option key={p.userId} value={p.userId}>
                        {p.name} · {p.roleLabel}
                      </option>
                    ))}
                  </FormSelect>
                ) : (
                  <p className="text-caption text-text-secondary">
                    {context ? "No active staff at this store to choose from." : "Choose the home store in step 2 first."}
                  </p>
                )}
              </FormField>
            )}
          </div>
        </FormCard>

        <DuplicateCard state={duplicate} />
      </div>
    </div>
  );
}

function DuplicateCard({ state }: { state: DuplicateState }) {
  if (state.kind === "none" || state.kind === "checking" || state.kind === "failed") {
    return (
      <div className="flex items-start gap-3 rounded-[16px] border border-border bg-background-subtle p-4">
        {state.kind === "checking" ? (
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-text-secondary" />
        ) : (
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary" />
        )}
        <div>
          <p className="text-label-semi text-text">Duplicate check</p>
          <p className="mt-0.5 text-caption text-text-secondary">
            {state.kind === "checking"
              ? "Checking staff and customer accounts…"
              : state.kind === "failed"
                ? "Could not check this phone right now. It is checked again before the invite is sent."
                : "Enter their phone to check it against staff and customer accounts."}
          </p>
        </div>
      </div>
    );
  }

  const { matches, blocking } = state.result;
  const staff = matches.find((m) => m.type === "STAFF_ACTIVE" || m.type === "STAFF_INVITED");
  const openHire = matches.find((m) => m.type === "OPEN_HIRE");
  const former = matches.find((m) => m.type === "STAFF_DEACTIVATED");
  const customer = matches.some((m) => m.type === "CUSTOMER");

  const message = staff
    ? `${staff.name ?? "A staff member"}${staff.employeeCode ? ` (${staff.employeeCode})` : ""} already uses this phone.`
    : openHire
      ? `${openHire.name ?? "Someone"} is already being hired with this phone.`
      : former
        ? `${former.name ?? "A former staff member"} used this phone. Rehire them instead of inviting again.`
        : customer
          ? "A customer account uses this phone. If it is the same person, their staff access is added to it when they accept."
          : "No staff or customer account uses this phone number.";

  const tone = blocking || former ? "warning" : customer ? "info" : "success";
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[16px] border p-4",
        tone === "warning" && "border-warning/30 bg-warning-surface",
        tone === "info" && "border-info/20 bg-info-surface",
        tone === "success" && "border-success/20 bg-success-surface",
      )}
    >
      {tone === "success" ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
      ) : tone === "info" ? (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
      ) : (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
      )}
      <div>
        <p
          className={cn(
            "text-label-semi",
            tone === "warning" ? "text-warning" : tone === "info" ? "text-text" : "text-success",
          )}
        >
          Duplicate check
        </p>
        <p
          className={cn(
            "mt-0.5 text-caption",
            tone === "warning" ? "text-warning" : tone === "info" ? "text-text-secondary" : "text-success",
          )}
        >
          {message}
        </p>
      </div>
    </div>
  );
}
