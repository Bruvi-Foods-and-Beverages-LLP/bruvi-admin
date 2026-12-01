"use client";

import { Eye } from "lucide-react";
import { FormCard } from "@/components/ui/form-card";
import { cn } from "@/lib/utils/cn";
import type { HireValidation } from "@/lib/api/staff-onboarding";
import { appliesToRole, firstNameOf, monthName, rupees, type StepProps } from "./types";

interface StepDocumentsPayProps extends StepProps {
  validation: HireValidation | null;
}

export function StepDocumentsPay({ hire, options, context, errors, validation, onChange }: StepDocumentsPayProps) {
  const firstName = firstNameOf(hire);
  const documents = options.documentTypes.filter((d) => appliesToRole(d.requiredForRoleIds, hire.roleId));
  const payroll = validation?.derived.payroll;
  const gross = validation?.derived.monthlyGrossPaise ?? null;
  const pt = context?.payroll.professionalTax ?? null;
  const firstPayroll = monthName(hire.firstDay);

  const toggleOwner = (code: string, current: "STAFF" | "HQ") => {
    onChange({ documentOwners: { [code]: current === "STAFF" ? "HQ" : "STAFF" } }, { immediate: true });
  };

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* Left Column */}
      <FormCard
        title="Documents"
        description={`${firstName === "they" ? "They add" : `${firstName} adds`} most of these in the staff app, before the first day`}
      >
        <div className="-mx-6 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse">
            <thead>
              <tr className="border-y border-border bg-background-subtle text-left">
                <th className="px-6 py-2.5 text-overline uppercase text-text-muted">DOCUMENT</th>
                <th className="px-4 py-2.5 text-overline uppercase text-text-muted">NEEDED FOR</th>
                <th className="px-6 py-2.5 text-overline uppercase text-text-muted">WHO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {documents.map((doc) => {
                const owner = hire.documentOwners[doc.code] ?? doc.defaultOwner;
                const isStaff = owner === "STAFF";
                const error = errors[`documentOwners.${doc.code}`];
                return (
                  <tr key={doc.code} className="align-middle">
                    <td className="px-6 py-3.5">
                      <p className="text-label-semi text-text">
                        {doc.name}
                        {doc.isOptional && <span className="ml-1.5 text-caption text-text-muted">Optional</span>}
                      </p>
                      <p className="mt-0.5 text-caption text-text-secondary">{doc.subtitle}</p>
                    </td>
                    <td className="px-4 py-3.5 text-body-s text-text-secondary">{doc.neededFor}</td>
                    <td className="px-6 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleOwner(doc.code, owner)}
                        title="Switch who provides this document"
                        className={cn(
                          "inline-flex items-center rounded-[12px] px-3 py-1 text-caption-bold transition-opacity hover:opacity-85",
                          isStaff ? "bg-info-surface text-info" : "bg-background-subtle text-text-secondary",
                        )}
                      >
                        {isStaff ? "Added in the staff app" : "HQ adds it"}
                      </button>
                      {error && <p className="mt-1 text-caption text-error">{error}</p>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </FormCard>

      {/* Right Column */}
      <div className="space-y-4">
        <FormCard title="Payroll">
          <div className="space-y-3">
            <Row label="Monthly gross" value={gross === null ? "Set pay in step 2" : rupees(gross)} />
            <Row
              label="PF"
              value={
                payroll?.pfEnrolled
                  ? `Yes · ${Math.round(payroll.pfEmployeeRate * 100)}% + ${Math.round(payroll.pfEmployerRate * 100)}%`
                  : "—"
              }
            />
            <Row
              label="ESIC"
              value={
                payroll?.esicApplies == null
                  ? "Set pay in step 2"
                  : payroll.esicApplies
                    ? `Yes · up to ${rupees(options.payroll.esicGrossCeilingPaise)}`
                    : `No · over ${rupees(options.payroll.esicGrossCeilingPaise)}`
              }
            />
            <Row
              label="Professional tax"
              value={!pt ? (context ? "Not set for this state" : "Choose a home store") : pt.applies ? pt.state : `None in ${pt.state}`}
            />
            <Row label="First salary" value={firstPayroll ? `With ${firstPayroll} payroll` : "Set the first day"} />
          </div>
        </FormCard>

        <div className="flex items-start gap-3 rounded-[16px] border border-info/20 bg-info-surface p-4">
          <Eye className="mt-0.5 h-4 w-4 shrink-0 text-info" />
          <div>
            <p className="text-label-semi text-text">ID numbers are hidden after checking</p>
            <p className="mt-0.5 text-caption text-text-secondary">
              HQ sees only the last 4 digits. Only Finance can see bank details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-body-s">
      <span className="text-text-secondary">{label}</span>
      <span className="text-right text-label-semi text-text tnum">{value}</span>
    </div>
  );
}
