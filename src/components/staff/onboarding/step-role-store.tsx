"use client";

import { Box, Briefcase, CheckCircle2, FlaskConical, Lock, Tag, Users } from "lucide-react";
import { FormCard } from "@/components/ui/form-card";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { cn } from "@/lib/utils/cn";
import type { PayType } from "@/lib/api/staff-onboarding";
import { CommitInput } from "./commit-input";
import { roleOf, rupees, type StepProps } from "./types";

const ROLE_ICONS: Record<string, typeof FlaskConical> = {
  BARISTA: FlaskConical,
  CASHIER: Tag,
  KITCHEN: Box,
  SHIFT_LEAD: Users,
};

const PROBATION_MONTHS = [0, 1, 2, 3, 4, 5, 6];

export function StepRoleStore({ hire, options, stores, context, errors, onChange }: StepProps) {
  const role = roleOf(options, hire.roleId);
  const contract = options.contracts.find((c) => c.id === hire.contractTypeId) ?? null;
  const store = stores.find((s) => s.id === hire.outletId) ?? null;
  const band = hire.payType && context?.payBand ? context.payBand[hire.payType] : null;
  const today = new Date().toISOString().slice(0, 10);

  const setPayType = (payType: PayType) => {
    if (payType === hire.payType) return;
    // Amounts mean different things per type, so the old amount is cleared.
    const nextBand = context?.payBand?.[payType];
    onChange({ payType, payPaise: nextBand?.defaultPaise ?? null }, { immediate: true });
  };

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* Left Column */}
      <div className="space-y-4">
        <FormCard title="Role">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {options.roles.map((card) => {
                const Icon = ROLE_ICONS[card.code] ?? Briefcase;
                const selected = hire.roleId === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={!card.assignable}
                    title={card.assignable ? undefined : "Your role cannot hire into this role"}
                    onClick={() => onChange({ roleId: card.id }, { immediate: true })}
                    className={cn(
                      "relative flex flex-col items-start rounded-[16px] border p-3.5 text-left transition-colors",
                      selected
                        ? "border-primary bg-surface-brand"
                        : "border-border bg-surface hover:border-border-input",
                      !card.assignable && "cursor-not-allowed opacity-50 hover:border-border",
                    )}
                  >
                    {selected && <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-primary" />}
                    {!card.assignable && <Lock className="absolute right-3 top-3 h-3.5 w-3.5 text-text-muted" />}
                    <Icon className="h-4 w-4 text-text-secondary" />
                    <span className="mt-2.5 text-label-semi text-text">{card.name}</span>
                    <span className="mt-0.5 text-caption text-text-secondary">{card.subtitle}</span>
                  </button>
                );
              })}
            </div>
            {errors.roleId && <p className="text-caption text-error">{errors.roleId}</p>}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Level" required error={errors.levelId}>
                <FormSelect
                  className="h-12 px-4"
                  value={hire.levelId ?? ""}
                  disabled={!role}
                  invalid={!!errors.levelId}
                  onChange={(e) => onChange({ levelId: e.target.value || null }, { immediate: true })}
                >
                  {!role && <option value="">Choose a role first</option>}
                  {role?.levels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {role.name} {lvl.code} · {lvl.name.toLowerCase()}
                    </option>
                  ))}
                </FormSelect>
              </FormField>
              <FormField
                label="Reports to"
                required={
                  !!role &&
                  role.code !== "STORE_MANAGER" &&
                  role.code !== "HQ_OPS" &&
                  role.code !== "ADMIN"
                }
                hint={
                  role &&
                  (role.code === "STORE_MANAGER" ||
                    role.code === "HQ_OPS" ||
                    role.code === "ADMIN")
                    ? "Optional for store managers."
                    : "Important: select the store manager or lead they report to."
                }
                error={errors.reportsToUserId}
              >
                <FormSelect
                  className="h-12 px-4"
                  value={hire.reportsToUserId ?? ""}
                  disabled={!context}
                  invalid={!!errors.reportsToUserId}
                  onChange={(e) => onChange({ reportsToUserId: e.target.value || null }, { immediate: true })}
                >
                  <option value="">{context ? "Choose a manager…" : "Choose a home store first"}</option>
                  {context?.managers.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.name} · {m.roleLabel}
                    </option>
                  ))}
                </FormSelect>
              </FormField>
            </div>
          </div>
        </FormCard>

        <FormCard title="Where and when">
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Home store" required error={errors.outletId}>
                <FormSelect
                  className="h-12 px-4"
                  value={hire.outletId ?? ""}
                  invalid={!!errors.outletId}
                  onChange={(e) => onChange({ outletId: e.target.value || null }, { immediate: true })}
                >
                  <option value="">{stores.length ? "Choose a store…" : "No stores you can hire into"}</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {s.code}
                    </option>
                  ))}
                </FormSelect>
              </FormField>
              <FormField label="Station" error={errors.stationId}>
                <FormSelect
                  className="h-12 px-4"
                  value={hire.stationId ?? ""}
                  disabled={!context}
                  invalid={!!errors.stationId}
                  onChange={(e) => onChange({ stationId: e.target.value || null }, { immediate: true })}
                >
                  <option value="">{context ? "All stations" : "Choose a home store first"}</option>
                  {context?.stations.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </FormSelect>
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="First day" required error={errors.firstDay}>
                <FormInput
                  className="h-12 px-4"
                  type="date"
                  min={today}
                  value={hire.firstDay ?? ""}
                  invalid={!!errors.firstDay}
                  onChange={(e) => onChange({ firstDay: e.target.value || null }, { immediate: true })}
                />
              </FormField>
              <FormField label="Contract" required error={errors.contractTypeId}>
                <FormSelect
                  className="h-12 px-4"
                  value={hire.contractTypeId ?? ""}
                  invalid={!!errors.contractTypeId}
                  onChange={(e) => onChange({ contractTypeId: e.target.value || null }, { immediate: true })}
                >
                  <option value="">Choose…</option>
                  {options.contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.weeklyHours} h / week
                    </option>
                  ))}
                </FormSelect>
              </FormField>
              <FormField label="Probation" error={errors.probationMonths}>
                <FormSelect
                  className="h-12 px-4"
                  value={hire.probationMonths ?? ""}
                  onChange={(e) =>
                    onChange({ probationMonths: e.target.value === "" ? null : Number(e.target.value) }, { immediate: true })
                  }
                >
                  {PROBATION_MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m === 0 ? "None" : `${m} month${m > 1 ? "s" : ""}`}
                    </option>
                  ))}
                </FormSelect>
              </FormField>
            </div>
          </div>
        </FormCard>

        <FormCard title="Pay">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              {(
                [
                  { id: "MONTHLY", title: "Monthly", subtitle: "Gross, every month" },
                  {
                    id: "HOURLY",
                    title: "Hourly",
                    subtitle: contract && !contract.allowsHourlyPay ? "Part-time and weekend only" : "For part-time",
                  },
                ] as const
              ).map((option) => {
                const selected = hire.payType === option.id;
                const unavailable = option.id === "HOURLY" && !!contract && !contract.allowsHourlyPay;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={unavailable && !selected}
                    onClick={() => setPayType(option.id)}
                    className={cn(
                      "flex min-w-[160px] items-start gap-3 rounded-[12px] border px-4 py-3 text-left transition-colors",
                      selected ? "border-primary bg-surface-brand" : "border-border bg-surface hover:border-border-input",
                      unavailable && !selected && "cursor-not-allowed opacity-50",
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
                    <div>
                      <p className="text-label-semi text-text">{option.title}</p>
                      <p className="mt-0.5 text-caption text-text-secondary">{option.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            {errors.payType && <p className="text-caption text-error">{errors.payType}</p>}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label={hire.payType === "HOURLY" ? "Rate per hour" : "Monthly gross"}
                required
                hint={band ? `Band ${rupees(band.minPaise)}–${rupees(band.maxPaise)}` : "No pay band set for this role yet."}
                error={errors.payPaise || errors.pay}
              >
                <CommitInput
                  className="h-12 px-4 tnum"
                  prefix="₹"
                  inputMode="decimal"
                  value={hire.payPaise ? String(hire.payPaise / 100) : ""}
                  invalid={!!(errors.payPaise || errors.pay)}
                  placeholder={band ? String(band.defaultPaise / 100) : hire.payType === "HOURLY" ? "140" : "19500"}
                  onCommit={(value) => {
                    const amount = Number(value.replace(/[,\s₹]/g, ""));
                    onChange(
                      { payPaise: value && Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : null },
                      { immediate: true },
                    );
                  }}
                />
              </FormField>
              {band && hire.payPaise && (hire.payPaise < band.minPaise || hire.payPaise > band.maxPaise) && (
                <FormField label="Reason for pay outside the band" required>
                  <FormInput
                    className="h-12 px-4"
                    value={hire.payOverrideReason ?? ""}
                    maxLength={255}
                    onChange={(e) => onChange({ payOverrideReason: e.target.value })}
                    placeholder="e.g. Experienced barista"
                  />
                </FormField>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-6 text-caption text-text-secondary">
              <span>
                Overtime{" "}
                <strong className="text-label-semi text-text">
                  {contract?.overtime ? `${contract.overtime.multiplier}× after ${contract.overtime.afterHours} h` : "—"}
                </strong>
              </span>
              <span>
                Paid leave{" "}
                <strong className="text-label-semi text-text">
                  {contract?.paidLeaveDaysPerYear != null ? `${contract.paidLeaveDaysPerYear} days a year` : "—"}
                </strong>
              </span>
            </div>
          </div>
        </FormCard>
      </div>

      {/* Right Column */}
      <FormCard title={store ? `${store.name}’s staffing` : "Staffing"} description="Why this hire">
        {!context || !context.staffing || !role ? (
          <p className="text-body-s text-text-secondary">
            {!store ? "Choose a home store to see its staffing." : "Choose a role to see how many work here."}
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-body-s">
              <span className="text-text-secondary">{role.name} at this store</span>
              <span className="text-label-semi text-text tnum">
                {context.staffing.target !== null
                  ? `${context.staffing.current} of ${context.staffing.target} needed`
                  : `${context.staffing.current} working here`}
              </span>
            </div>
            <div className="flex items-center justify-between text-body-s">
              <span className="text-text-secondary">Open shifts, next 7 days</span>
              <span className="text-label-semi text-text tnum">{context.staffing.openShiftsNext7Days}</span>
            </div>
            {context.staffing.gaps.map((gap) => (
              <div key={`${gap.days}-${gap.window}`} className="flex items-center justify-between text-body-s">
                <span className="text-text-secondary">Gap</span>
                <span className="text-label-semi text-warning tnum">
                  {gap.days} {gap.window}
                </span>
              </div>
            ))}
            {!context.store.hireable && (
              <p className="text-caption text-error">This store is closed to new hires.</p>
            )}
          </div>
        )}
      </FormCard>
    </div>
  );
}
