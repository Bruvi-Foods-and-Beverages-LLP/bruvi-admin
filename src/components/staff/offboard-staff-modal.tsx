"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import {
  addDays,
  dayMonth,
  errorMessage,
  StaffManagementApi,
  type OffboardPreview,
  type OffboardReason,
} from "@/lib/api/staff-management";

const APP_LABELS: Record<string, string> = { STAFF_APP: "Staff app", KDS: "KDS", POS: "POS", WAREHOUSE_APP: "Warehouse app", HQ_ADMIN: "HQ Admin" };

interface OffboardStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffId: string;
  staffName: string;
  empCode: string;
  roleName: string;
  /** Today in the store's time zone, YYYY-MM-DD. */
  today: string;
  onDone: (result: { shiftsReopened: number; accessEnded: boolean }) => void;
}

export function OffboardStaffModal({
  isOpen,
  onClose,
  staffId,
  staffName,
  empCode,
  roleName,
  today,
  onDone,
}: OffboardStaffModalProps) {
  const [lastDay, setLastDay] = React.useState(() => addDays(today, 14));
  const [reason, setReason] = React.useState<OffboardReason>("RESIGNED_MOVING");
  const [eligibleToRehire, setEligibleToRehire] = React.useState(true);
  const [loaded, setLoaded] = React.useState<{ lastDay: string; preview: OffboardPreview } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen || !lastDay) return;
    let cancelled = false;
    StaffManagementApi.previewOffboarding(staffId, lastDay)
      .then((preview) => !cancelled && setLoaded({ lastDay, preview }))
      .catch((e) => !cancelled && setError(errorMessage(e, "Could not check this date.")));
    return () => {
      cancelled = true;
    };
  }, [isOpen, staffId, lastDay]);

  if (!isOpen) return null;

  const preview = loaded?.lastDay === lastDay ? loaded.preview : null;
  const firstName = staffName.trim().split(/\s+/)[0] || staffName;
  const ending = reason === "TERMINATED" || lastDay < today;

  const confirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await StaffManagementApi.offboard(staffId, {
        lastDay,
        reason,
        eligibleToRehire: reason === "TERMINATED" ? false : eligibleToRehire,
      });
      onDone(res);
    } catch (e) {
      setError(errorMessage(e, "Could not set the last day."));
    } finally {
      setSubmitting(false);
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
        aria-labelledby="offboard-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] rounded-[24px] border border-border bg-surface p-6 shadow-floating"
      >
        <p className="text-overline uppercase text-text-muted">
          {[staffName.toUpperCase(), empCode, roleName.toUpperCase()].filter(Boolean).join(" · ")}
        </p>

        <h2 id="offboard-modal-title" className="mt-1.5 text-heading-s text-text">
          {firstName} is leaving BRUVI?
        </h2>

        <p className="mt-1.5 text-body-s text-text-secondary">
          {ending
            ? `${firstName}'s access ends now.`
            : `${firstName}'s access ends after the last day.`}{" "}
          History, counts and checklists they signed stay on record.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Last day">
            <FormInput
              className="h-12 px-4"
              type="date"
              value={lastDay}
              min={addDays(today, -30)}
              max={addDays(today, 90)}
              onChange={(e) => {
                setError(null);
                setLastDay(e.target.value);
              }}
            />
          </FormField>

          <FormField label="Reason">
            <FormSelect
              className="h-12 px-4"
              value={reason}
              onChange={(e) => setReason(e.target.value as OffboardReason)}
            >
              {(preview?.reasons ?? loaded?.preview.reasons ?? []).map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                </option>
              ))}
            </FormSelect>
          </FormField>
        </div>

        <div className="mt-4 divide-y divide-border rounded-[16px] border border-border bg-background-subtle px-4">
          <Row
            label="Future shifts"
            value={preview ? `${preview.futureShifts} · become open shifts` : "Checking…"}
          />
          <Row
            label={preview?.appsRemoved.length ? preview.appsRemoved.map((a) => APP_LABELS[a] ?? a).join(", ") + ", PIN" : "Apps and PIN"}
            value={ending ? "Removed now" : `Removed after ${dayMonth(lastDay)}`}
          />
          <Row label="Final pay" value={preview ? `With ${preview.finalPayrollMonth} payroll` : "Checking…"} />
        </div>

        <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5">
          <Checkbox
            checked={reason === "TERMINATED" ? false : eligibleToRehire}
            disabled={reason === "TERMINATED"}
            onCheckedChange={(checked) => setEligibleToRehire(Boolean(checked))}
          />
          <span className="text-label-semi text-text">Eligible to rehire</span>
        </label>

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
            variant="destructive"
            size="default"
            disabled={submitting || !preview}
            onClick={() => void confirm()}
            className="h-12 px-5"
          >
            {submitting ? "Saving…" : ending ? "End access now" : "Confirm last day"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-body-s">
      <span className="text-text-secondary">{label}</span>
      <span className="text-label-semi text-text tnum">{value}</span>
    </div>
  );
}
