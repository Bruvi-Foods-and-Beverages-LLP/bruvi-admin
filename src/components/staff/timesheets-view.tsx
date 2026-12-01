"use client";

import * as React from "react";
import { FileDown } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { PayrollExportModal } from "@/components/staff/payroll-export-modal";
import {
  addDays,
  errorMessage,
  StaffManagementApi,
  type TimesheetPeriod,
  type TimesheetRow,
} from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";

const STATUS_LABEL: Record<TimesheetRow["status"], string> = {
  APPROVED: "Approved",
  TO_APPROVE: "To approve",
  FIX_NEEDED: "Fix needed",
};

function periodLabel(start: string, end: string) {
  const fmt = (d: string, withMonth: boolean) =>
    new Intl.DateTimeFormat("en-IN", { day: "numeric", ...(withMonth ? { month: "short" } : {}), timeZone: "UTC" })
      .format(new Date(`${d}T00:00:00Z`))
      .toUpperCase();
  return `${fmt(start, false)} – ${fmt(end, true)}`;
}

function hours(n: number) {
  return n ? `${n.toLocaleString("en-IN")} h` : "—";
}

export function TimesheetsView() {
  const [periodOf, setPeriodOf] = React.useState<string | undefined>(undefined);
  const [data, setData] = React.useState<TimesheetPeriod | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [approving, setApproving] = React.useState<string | null>(null);
  const [exportOpen, setExportOpen] = React.useState(false);
  const [toast, setToast] = React.useState<{ text: string; error?: boolean } | null>(null);

  const showToast = (text: string, error = false) => {
    setToast({ text, error });
    setTimeout(() => setToast(null), 3200);
  };

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      setData(await StaffManagementApi.getTimesheets(periodOf));
      setLoadError(null);
    } catch (e) {
      setLoadError(errorMessage(e, "Could not load timesheets."));
    } finally {
      setLoading(false);
    }
  }, [periodOf]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleApprove = async (row: TimesheetRow) => {
    if (!data || !row.canApprove || approving) return;
    setApproving(row.userId);
    try {
      await StaffManagementApi.approveTimesheet(row.userId, data.period.start);
      showToast(`Approved timesheet for ${row.name}`);
      await load();
    } catch (e) {
      showToast(errorMessage(e, "Could not approve this timesheet."), true);
    } finally {
      setApproving(null);
    }
  };

  const label = data ? periodLabel(data.period.start, data.period.end) : "";
  const summary = data?.summary;
  const overtimePeople = data?.rows.filter((r) => r.overtimeHours > 0).length ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-overline uppercase text-text-muted tnum">STAFF{label ? ` · ${label}` : ""}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="text-display-s text-text">Timesheets</h1>
            {summary && (
              <span
                className={cn(
                  "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold tnum",
                  summary.toApprove ? "bg-warning-surface text-warning" : "bg-success-surface text-success",
                )}
              >
                {summary.toApprove ? `${summary.toApprove} to approve` : "All approved"}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            disabled={!data || loading}
            onClick={() => data && setPeriodOf(addDays(data.period.start, -1))}
            className="px-4"
          >
            Previous period
          </Button>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            disabled={!data || loading || periodOf === undefined}
            onClick={() => setPeriodOf(undefined)}
            className="px-4"
          >
            Current period
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            disabled={!data || data.rows.length === 0}
            onClick={() => setExportOpen(true)}
            className="gap-2 px-4"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Export for payroll</span>
          </Button>
        </div>
      </div>

      <StaffTabBar active="timesheets" />

      {toast && (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between rounded-[12px] px-4 py-2.5 text-caption shadow-floating",
            toast.error ? "bg-error text-white" : "bg-surface-inverse text-text-inverse",
          )}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer opacity-80 hover:opacity-100">
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      {loadError && (
        <Card className="rounded-[16px] p-5">
          <p className="text-body-s text-error">{loadError}</p>
          <Button type="button" variant="workspace" size="compact" className="mt-3" onClick={() => void load()}>
            Retry
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Hours worked" value={summary ? summary.workedHours.toLocaleString("en-IN") : "—"} detail={summary ? `${summary.people} people` : ""} />
        <Kpi
          label="Overtime"
          value={summary ? hours(summary.overtimeHours) : "—"}
          detail={
            summary && summary.workedHours
              ? `${Math.round((summary.overtimeHours / summary.workedHours) * 1000) / 10}% · ${overtimePeople} people`
              : "—"
          }
        />
        <Kpi label="Late clock-ins" value={summary ? String(summary.lateClockIns) : "—"} detail="More than 5 min after shift start" />
        <Kpi
          label="Labour cost"
          value={summary?.labourCostPaise != null ? `₹${(summary.labourCostPaise / 100).toLocaleString("en-IN")}` : "—"}
          detail="Needs pay rates for current staff"
        />
      </div>

      <Card className="overflow-hidden rounded-[16px]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-background-subtle/70 text-left">
                <th className="px-5 py-3 text-overline uppercase text-text-muted">PERSON</th>
                <th className="px-4 py-3 text-overline uppercase text-text-muted">STORE</th>
                <th className="px-4 py-3 text-right text-overline uppercase text-text-muted">SCHEDULED</th>
                <th className="px-4 py-3 text-right text-overline uppercase text-text-muted">WORKED</th>
                <th className="px-4 py-3 text-right text-overline uppercase text-text-muted">OVERTIME</th>
                <th className="px-4 py-3 text-overline uppercase text-text-muted">FLAGS</th>
                <th className="px-5 py-3 text-right text-overline uppercase text-text-muted">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && !data ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-5 py-3">
                      <Skeleton className="h-9 w-full rounded-[8px]" />
                    </td>
                  </tr>
                ))
              ) : !data || data.rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-6 text-body-s text-text-secondary">
                    No staff with shifts or clock-ins in this period.
                  </td>
                </tr>
              ) : (
                data.rows.map((row) => (
                  <tr key={row.userId} className="hover:bg-background-subtle/40">
                    <td className="px-5 py-3.5">
                      <p className="text-label-semi text-text">{row.name}</p>
                      <p className="mt-0.5 text-caption text-text-secondary">{row.roleLabel}</p>
                    </td>
                    <td className="px-4 py-3.5 text-body-s text-text-secondary">{row.store ?? "—"}</td>
                    <td className="px-4 py-3.5 text-right text-label-semi text-text tnum">{hours(row.scheduledHours)}</td>
                    <td className="px-4 py-3.5 text-right text-label-semi text-text tnum">{hours(row.workedHours)}</td>
                    <td className="px-4 py-3.5 text-right text-label-semi text-text tnum">{hours(row.overtimeHours)}</td>
                    <td className="px-4 py-3.5 text-body-s text-text-secondary">{row.flags.join(" · ") || "–"}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={!row.canApprove || approving !== null}
                        onClick={() => void handleApprove(row)}
                        title={
                          row.status === "APPROVED"
                            ? row.exportedAt
                              ? "Approved and exported"
                              : "Approved"
                            : row.status === "FIX_NEEDED"
                              ? "Fix the missed clock-outs before approving"
                              : row.canApprove
                                ? "Click to approve"
                                : "Only the store manager or HQ can approve"
                        }
                        className={cn(
                          "inline-flex items-center rounded-[12px] px-3 py-1 text-caption-bold transition-opacity",
                          row.status === "APPROVED" && "bg-success-surface text-success",
                          row.status === "TO_APPROVE" && "bg-warning-surface text-warning",
                          row.status === "FIX_NEEDED" && "bg-error-surface text-error",
                          row.canApprove && "cursor-pointer hover:opacity-85",
                        )}
                      >
                        {approving === row.userId ? "Approving…" : STATUS_LABEL[row.status]}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {data && (
        <PayrollExportModal
          isOpen={exportOpen}
          onClose={() => setExportOpen(false)}
          periodLabel={label}
          periodOf={data.period.start}
          totalPeople={data.rows.length}
          approvedCount={data.rows.filter((r) => r.status === "APPROVED").length}
          onExported={(count) => {
            setExportOpen(false);
            showToast(`Downloaded ${count} timesheet(s) for payroll`);
            void load();
          }}
        />
      )}
    </div>
  );
}

function Kpi({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
      <p className="text-caption text-text-secondary">{label}</p>
      <p className="mt-1 text-heading-s text-text tnum">{value}</p>
      <p className="mt-0.5 text-caption text-text-muted tnum">{detail}</p>
    </div>
  );
}
