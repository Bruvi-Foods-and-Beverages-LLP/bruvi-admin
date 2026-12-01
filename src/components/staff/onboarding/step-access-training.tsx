"use client";

import { Clock } from "lucide-react";
import { FormCard } from "@/components/ui/form-card";
import { FormField, FormSelect } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import type { AppKey } from "@/lib/api/staff-onboarding";
import {
  addDays,
  APP_LABELS,
  appliesToRole,
  formatDay,
  formatTime,
  initials,
  roleOf,
  type StepProps,
} from "./types";

const APP_SUBTITLES: Record<string, string> = {
  STAFF_APP: "Shifts, checklists, recipes, stock counts",
  KDS: "Signs in with a 4-digit PIN they set",
  POS: "Counter orders and payments",
  WAREHOUSE_APP: "Receiving, transfers and counts",
  HQ_ADMIN: "HQ admin panel",
};

export function StepAccessTraining({ hire, options, context, errors, onChange }: StepProps) {
  const role = roleOf(options, hire.roleId);
  const allowedApps: AppKey[] = role ? Array.from(new Set<AppKey>(["STAFF_APP", ...role.defaultAppKeys])) : ["STAFF_APP"];
  const training = options.trainingModules.filter((t) => appliesToRole(t.requiredForRoleIds, hire.roleId));
  const blocked = new Set(
    training.filter((t) => t.requiredForRoleIds.length > 0).flatMap((t) => t.blocksAppKeys),
  );
  const buddy = context?.buddies.find((b) => b.userId === hire.buddyUserId) ?? null;
  const kdsStations = context?.stations.map((s) => s.name) ?? [];

  const toggleApp = (key: AppKey, on: boolean) => {
    const next = on ? Array.from(new Set([...hire.appKeys, key])) : hire.appKeys.filter((k) => k !== key);
    onChange({ appKeys: next }, { immediate: true });
  };

  const appTitle = (key: AppKey) =>
    key === "KDS" && kdsStations.length ? `KDS · ${joinNames(kdsStations)}` : APP_LABELS[key] ?? key;

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* Left Column */}
      <div className="space-y-4">
        <FormCard
          title="Access"
          description={role ? `From the ${role.name} role · change it under Roles` : "Choose a role in step 2"}
        >
          <div className="space-y-4">
            {allowedApps.map((key) => {
              const required = key === "STAFF_APP";
              return (
                <div key={key} className="flex items-center gap-3.5">
                  <Switch
                    checked={hire.appKeys.includes(key)}
                    disabled={required}
                    onCheckedChange={(checked) => toggleApp(key, checked)}
                    aria-label={APP_LABELS[key] ?? key}
                  />
                  <div>
                    <p className="text-label-semi text-text">{appTitle(key)}</p>
                    <p className="text-caption text-text-secondary">
                      {required
                        ? "Always on: staff sign in and onboard here"
                        : blocked.has(key)
                          ? "Turns on after their training is done"
                          : APP_SUBTITLES[key]}
                    </p>
                  </div>
                </div>
              );
            })}
            {errors.appKeys && <p className="text-caption text-error">{errors.appKeys}</p>}
          </div>
        </FormCard>

        <FormCard
          title="First week plan"
          description={
            context?.approver.name ? `Sent to their app and to ${context.approver.name}` : "Sent to their app and their manager"
          }
        >
          {!context || context.firstWeekTemplate.length === 0 ? (
            <p className="text-body-s text-text-secondary">
              {!context ? "Choose a home store and role to see the first week." : "No first-week plan is set for this role."}
            </p>
          ) : (
            <div className="-mx-6 overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse">
                <thead>
                  <tr className="border-y border-border bg-background-subtle text-left">
                    <th className="px-6 py-2.5 text-overline uppercase text-text-muted">DAY</th>
                    <th className="px-4 py-2.5 text-overline uppercase text-text-muted">WHAT</th>
                    <th className="px-6 py-2.5 text-overline uppercase text-text-muted">WITH</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {context.firstWeekTemplate.map((row) => {
                    const start = formatTime(row.startTime);
                    const end = formatTime(row.endTime);
                    const withPerson = row.withBuddy
                      ? buddy?.name ?? "Their buddy"
                      : row.with?.name ?? (row.with?.roleCode ? labelForRole(row.with.roleCode) : "—");
                    return (
                      <tr key={row.dayOffset}>
                        <td className="whitespace-nowrap px-6 py-3 text-label-semi text-text tnum">
                          {hire.firstDay ? formatDay(addDays(hire.firstDay, row.dayOffset)) : `Day ${row.dayOffset + 1}`}
                        </td>
                        <td className="px-4 py-3 text-body-s text-text-secondary">
                          {row.title}
                          {start && end ? ` · ${start} – ${end}` : ""}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 text-body-s text-text-secondary">{withPerson}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </FormCard>
      </div>

      {/* Right Column */}
      <div className="space-y-4">
        <FormCard title="Required before they work alone">
          {training.length === 0 ? (
            <p className="text-body-s text-text-secondary">No training is required for this role.</p>
          ) : (
            <div className="space-y-4">
              {training.map((t, idx) => (
                <div key={t.code} className="flex items-start gap-3">
                  <Clock className={idx === 0 ? "mt-0.5 h-4 w-4 shrink-0 text-warning" : "mt-0.5 h-4 w-4 shrink-0 text-text-secondary"} />
                  <div>
                    <p className="text-label-semi text-text">{t.name}</p>
                    <p className="mt-0.5 text-caption text-text-secondary">
                      {[
                        t.subtitle,
                        t.durationMinutes ? durationLabel(t.durationMinutes) : null,
                        hire.firstDay ? `by ${formatDay(addDays(hire.firstDay, t.dueOffsetDays))}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </FormCard>

        <FormCard title="Buddy">
          <div className="space-y-3">
            {buddy && (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-background-subtle text-caption-bold text-text">
                  {initials(buddy.name)}
                </div>
                <div>
                  <p className="text-label-semi text-text">{buddy.name}</p>
                  <p className="text-caption text-text-secondary">{buddy.roleLabel}</p>
                </div>
              </div>
            )}
            <FormField label="Buddy for the first week" error={errors.buddyUserId}>
              <FormSelect
                className="h-12 px-4"
                value={hire.buddyUserId ?? ""}
                disabled={!context}
                invalid={!!errors.buddyUserId}
                onChange={(e) => onChange({ buddyUserId: e.target.value || null }, { immediate: true })}
              >
                <option value="">
                  {!context ? "Choose a home store first" : context.buddies.length ? "No buddy" : "No one in this role here yet"}
                </option>
                {context?.buddies.map((b) => (
                  <option key={b.userId} value={b.userId}>
                    {b.name} · {b.roleLabel}
                  </option>
                ))}
              </FormSelect>
            </FormField>
          </div>
        </FormCard>
      </div>
    </div>
  );
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function durationLabel(minutes: number): string {
  return minutes >= 60 ? `${Math.round((minutes / 60) * 10) / 10} h` : `${minutes} min`;
}

function labelForRole(code: string): string {
  return code
    .toLowerCase()
    .split("_")
    .map((w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}
