"use client";

import { AlertTriangle, Calendar, CheckCircle2, Clock, FileText, Pencil, Send } from "lucide-react";
import { appLabel, useStaffCatalog } from "@/lib/api/staff-catalog";
import { FormCard } from "@/components/ui/form-card";
import type { HireValidation } from "@/lib/api/staff-onboarding";
import {
  addDays,
  appliesToRole,
  formatDay,
  maskPhoneDisplay,
  roleOf,
  rupees,
  type OnboardingStep,
  type StepProps,
} from "./types";

const STEP_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: "Details",
  2: "Role & store",
  3: "Documents & pay",
  4: "Access & training",
};

interface StepReviewInviteProps extends StepProps {
  validation: HireValidation | null;
  onJumpToStep: (step: OnboardingStep) => void;
  isAcceptedHire?: boolean;
}

export function StepReviewInvite({
  hire,
  options,
  stores,
  context,
  validation,
  onJumpToStep,
  isAcceptedHire = false,
}: StepReviewInviteProps) {
  const catalog = useStaffCatalog();
  const role = roleOf(options, hire.roleId);
  const level = role?.levels.find((l) => l.id === hire.levelId) ?? null;
  const store = stores.find((s) => s.id === hire.outletId) ?? null;
  const station = context?.stations.find((s) => s.id === hire.stationId) ?? null;
  const contract = options.contracts.find((c) => c.id === hire.contractTypeId) ?? null;
  const relation = options.relations.find((r) => r.code === hire.emergencyRelation)?.label;
  const buddy = context?.buddies.find((b) => b.userId === hire.buddyUserId) ?? null;
  const training = options.trainingModules.filter((t) => appliesToRole(t.requiredForRoleIds, hire.roleId));
  const documents = options.documentTypes.filter((d) => appliesToRole(d.requiredForRoleIds, hire.roleId));
  const staffDocs = documents.filter((d) => (hire.documentOwners[d.code] ?? d.defaultOwner) === "STAFF");
  const offerLetter = documents.find((d) => d.verificationMethod === "ESIGN");
  const firstShift = context?.firstWeekTemplate.find((t) => t.dayOffset === 0);

  const pay =
    hire.payPaise && hire.payType
      ? `${rupees(hire.payPaise)}${hire.payType === "HOURLY" ? "/hr" : " a month"}${contract ? ` · ${contract.name.toLowerCase()}` : ""}`
      : "—";

  const incomplete = ([1, 2, 3, 4] as const).filter((s) => validation && !validation.steps[s].complete);

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* Left Column */}
      <div className="space-y-4">
        {incomplete.length > 0 && (
          <div className="rounded-[16px] border border-warning/30 bg-warning-surface p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <div className="min-w-0 space-y-2">
                <p className="text-label-semi text-warning">
                  {isAcceptedHire ? "Finish these before approving" : "Finish these before sending the invite"}
                </p>
                {incomplete.map((s) => (
                  <div key={s}>
                    <button
                      type="button"
                      onClick={() => onJumpToStep(s)}
                      className="text-caption-bold text-text underline-offset-2 hover:underline"
                    >
                      {STEP_LABELS[s]}
                    </button>
                    <ul className="mt-0.5 list-disc pl-4 text-caption text-text-secondary">
                      {validation!.steps[s].errors.map((e) => (
                        <li key={`${e.field}-${e.code}`}>{e.message}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <FormCard title="Person" action={<EditButton step={1} onJump={onJumpToStep} />}>
          <div className="space-y-3">
            <Row label="Name" value={hire.fullName || "—"} />
            <Row label="Phone" value={maskPhoneDisplay(hire.phone)} />
            <Row
              label="Emergency contact"
              value={hire.emergencyName ? `${hire.emergencyName}${relation ? ` · ${relation.toLowerCase()}` : ""}` : "—"}
            />
          </div>
        </FormCard>

        <FormCard title="Role & store" action={<EditButton step={2} onJump={onJumpToStep} />}>
          <div className="space-y-3">
            <Row label="Role" value={role ? `${role.name}${level ? ` ${level.code} · ${level.name.toLowerCase()}` : ""}` : "—"} />
            <Row label="Store" value={store ? `${store.name} · ${station?.name ?? "All stations"}` : "—"} />
            <Row
              label="First day"
              value={
                hire.firstDay
                  ? `${formatDay(hire.firstDay)}${firstShift?.startTime ? ` · ${firstShift.startTime.slice(0, 5)}` : ""}`
                  : "—"
              }
            />
            <Row label="Pay" value={pay} />
          </div>
        </FormCard>

        <FormCard title="Documents & pay" action={<EditButton step={3} onJump={onJumpToStep} />}>
          <div className="space-y-3">
            <Row label="Added in the staff app" value={staffDocs.map((d) => d.name).join(", ") || "None"} />
            <Row
              label="Added by HQ"
              value={
                documents
                  .filter((d) => !staffDocs.includes(d))
                  .map((d) => d.name)
                  .join(", ") || "None"
              }
            />
            <Row
              label="Monthly gross"
              value={validation?.derived.monthlyGrossPaise ? rupees(validation.derived.monthlyGrossPaise) : "—"}
            />
          </div>
        </FormCard>

        <FormCard title="Access & training" action={<EditButton step={4} onJump={onJumpToStep} />}>
          <div className="space-y-3">
            <Row label="Apps" value={hire.appKeys.map((k) => appLabel(catalog, k)).join(", ") || "None"} />
            <Row label="Training" value={training.map((t) => t.name).join(", ") || "None"} />
            <Row label="Buddy" value={buddy?.name ?? "None"} />
          </div>
        </FormCard>
      </div>

      {/* Right Column */}
      <div className="space-y-4">
        <FormCard title={isAcceptedHire ? "When you approve & activate" : "When you send the invite"}>
          {isAcceptedHire ? (
            <div className="space-y-4">
              <Effect
                icon={CheckCircle2}
                title="Staff profile activated"
                subtitle={`${hire.employeeCode ? `${hire.employeeCode} · ` : ""}Active status and store access enabled`}
              />
              <Effect
                icon={FileText}
                title="Payroll & documents ready"
                subtitle={
                  validation?.derived.monthlyGrossPaise
                    ? `${rupees(validation.derived.monthlyGrossPaise)}/mo · ready for ${hire.firstDay ? formatDay(hire.firstDay) : "first"} payroll`
                    : "Pay & documents configured"
                }
              />
              <Effect
                icon={Calendar}
                title={`Added to ${store?.name ?? "store"} rota`}
                subtitle={
                  hire.appKeys.length > 0
                    ? `Apps enabled: ${hire.appKeys.map((k) => appLabel(catalog, k)).join(", ")}`
                    : "Staff app enabled"
                }
              />
            </div>
          ) : (
            <div className="space-y-4">
              <Effect
                icon={Send}
                title="SMS with the staff app link"
                subtitle={hire.phone ? `To ${maskPhoneDisplay(hire.phone)} · they sign in with this phone` : "Add their phone first"}
              />
              {offerLetter && (
                <Effect
                  icon={FileText}
                  title="Offer letter for e-sign"
                  subtitle={[
                    hire.email ? "By email" : "In the staff app (no email given)",
                    hire.firstDay ? `due ${formatDay(addDays(hire.firstDay, offerLetter.dueOffsetDays))}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                />
              )}
              <Effect
                icon={Calendar}
                title={`First week added to the ${store?.name ?? "store"} rota`}
                subtitle={context?.approver.name ? `${context.approver.name} is told` : "The store manager is told"}
              />
            </div>
          )}
        </FormCard>

        {!isAcceptedHire && context && (
          <div
            className={
              context.approver.autoApprovedForYou
                ? "flex items-start gap-3 rounded-[16px] border border-success/20 bg-success-surface p-4"
                : "flex items-start gap-3 rounded-[16px] border border-info/20 bg-info-surface p-4"
            }
          >
            {context.approver.autoApprovedForYou ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            ) : (
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-info" />
            )}
            <div>
              <p className={context.approver.autoApprovedForYou ? "text-label-semi text-success" : "text-label-semi text-text"}>
                {context.approver.name ?? "The store manager"} approves new hires at {context.store.name}
              </p>
              <p className={context.approver.autoApprovedForYou ? "mt-0.5 text-caption text-success" : "mt-0.5 text-caption text-text-secondary"}>
                {!context.approver.approvalRequired
                  ? "No approval is needed here, so the invite goes out at once."
                  : context.approver.autoApprovedForYou
                    ? "You approve hires here, so the invite goes out at once."
                    : "They are asked to approve before the invite goes out."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function EditButton({ step, onJump }: { step: OnboardingStep; onJump: (step: OnboardingStep) => void }) {
  return (
    <button
      type="button"
      onClick={() => onJump(step)}
      className="inline-flex items-center gap-1.5 text-label text-text-secondary transition-colors hover:text-text"
    >
      <Pencil className="h-3.5 w-3.5" />
      <span>Edit</span>
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-body-s">
      <span className="shrink-0 text-text-secondary">{label}</span>
      <span className="text-right text-label-semi text-text tnum">{value}</span>
    </div>
  );
}

function Effect({ icon: Icon, title, subtitle }: { icon: typeof Send; title: string; subtitle: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary" />
      <div>
        <p className="text-label-semi text-text">{title}</p>
        <p className="mt-0.5 text-caption text-text-secondary">{subtitle}</p>
      </div>
    </div>
  );
}
