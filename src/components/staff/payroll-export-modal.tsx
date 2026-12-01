"use client";

import * as React from "react";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, FormSelect } from "@/components/ui/form-field";
import { errorMessage, StaffManagementApi } from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";

export type PayrollExportMode = "approved_only" | "all";

interface PayrollExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  periodLabel: string;
  /** Any date in the period (its start). */
  periodOf: string;
  totalPeople: number;
  approvedCount: number;
  onExported: (count: number) => void;
}

export function PayrollExportModal({
  isOpen,
  onClose,
  periodLabel,
  periodOf,
  totalPeople,
  approvedCount,
  onExported,
}: PayrollExportModalProps) {
  const [mode, setMode] = React.useState<PayrollExportMode>("approved_only");
  const [exporting, setExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const pending = totalPeople - approvedCount;
  const exportCount = mode === "approved_only" ? approvedCount : totalPeople;

  const download = async () => {
    setExporting(true);
    setError(null);
    try {
      const res = await StaffManagementApi.exportTimesheets(periodOf, mode);
      const url = URL.createObjectURL(new Blob([res.csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = res.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      onExported(res.count);
    } catch (e) {
      setError(errorMessage(e, "Could not export the timesheets."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-inverse/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payroll-export-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] rounded-[24px] border border-border bg-surface p-6 shadow-floating"
      >
        <p className="text-overline uppercase text-text-muted tnum">
          {periodLabel} · {totalPeople} PEOPLE
        </p>
        <h2 id="payroll-export-title" className="mt-1.5 text-heading-s text-text">
          Export for payroll
        </h2>
        <p className="mt-1.5 text-body-s text-text-secondary">
          {pending
            ? `${pending} timesheet${pending === 1 ? "" : "s"} still need${pending === 1 ? "s" : ""} approval. They can go now as unapproved, or with the next run.`
            : "Every timesheet in this period is approved."}
        </p>

        <div className="mt-4 space-y-2.5">
          {(
            [
              { id: "approved_only", title: "Approved only", subtitle: `${approvedCount} people · send the rest next run` },
              { id: "all", title: "Everyone who worked", subtitle: `${totalPeople} people · unapproved marked in the file` },
            ] as const
          ).map((option) => {
            const selected = mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setMode(option.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-[12px] border p-3.5 text-left transition-colors",
                  selected ? "border-primary bg-surface-brand" : "border-border bg-surface hover:border-border-input",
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
                  <p className="mt-0.5 text-caption text-text-secondary tnum">{option.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Format" hint="Zoho Payroll and Tally files are not set up yet.">
            <FormSelect className="h-12 px-4" value="csv" onChange={() => undefined}>
              <option value="csv">Payroll CSV</option>
              <option value="zoho" disabled>
                Zoho Payroll XLSX (not set up)
              </option>
              <option value="tally" disabled>
                Tally Wage Sheet (not set up)
              </option>
            </FormSelect>
          </FormField>
          <FormField label="Send to" hint="Emailing the file is not set up yet.">
            <FormSelect className="h-12 px-4" value="download" onChange={() => undefined}>
              <option value="download">Download only</option>
            </FormSelect>
          </FormField>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-caption text-error">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button type="button" variant="workspace" size="default" onClick={onClose} className="h-12 px-5">
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            size="default"
            disabled={exporting || exportCount === 0}
            onClick={() => void download()}
            className="h-12 gap-2 px-5"
          >
            <FileDown className="h-4 w-4" />
            <span>{exporting ? "Exporting…" : `Export ${exportCount}`}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
