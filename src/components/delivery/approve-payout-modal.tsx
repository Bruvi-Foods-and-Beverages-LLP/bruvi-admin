"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPaiseInr } from "@/lib/api/finance";

interface ApprovePayoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApprove: () => void;
  weekLabel: string;
  ridersCount: number;
  totalPaise: number;
  basePaise: number;
  surgePaise: number;
  tipsPaise: number;
  deductionsPaise: number;
  heldCount?: number;
  submitting?: boolean;
}

export function ApprovePayoutModal({
  isOpen,
  onClose,
  onApprove,
  weekLabel,
  ridersCount,
  totalPaise,
  basePaise,
  surgePaise,
  tipsPaise,
  deductionsPaise,
  heldCount = 0,
  submitting = false,
}: ApprovePayoutModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-inverse/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="approve-payout-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] rounded-[24px] border border-border bg-surface p-6 shadow-floating"
      >
        <p className="text-overline uppercase text-text-muted tnum">
          {weekLabel} · {ridersCount} RIDERS
        </p>

        <h2 id="approve-payout-title" className="mt-1.5 text-heading-s text-text">
          Approve {formatPaiseInr(totalPaise)} payout run?
        </h2>

        <p className="mt-1.5 text-body-s text-text-secondary">
          Transfers go to riders’ verified bank accounts / UPI. Tips are passed
          on in full.
        </p>

        <div className="mt-4 divide-y divide-border rounded-[16px] border border-border bg-background-subtle px-4">
          <div className="flex items-center justify-between py-3 text-body-s">
            <span className="text-text-secondary">Base</span>
            <span className="text-label-semi text-text tnum">
              {formatPaiseInr(basePaise)}
            </span>
          </div>
          <div className="flex items-center justify-between py-3 text-body-s">
            <span className="text-text-secondary">Surge &amp; incentives</span>
            <span className="text-label-semi text-text tnum">
              {formatPaiseInr(surgePaise)}
            </span>
          </div>
          <div className="flex items-center justify-between py-3 text-body-s">
            <span className="text-text-secondary">Tips · 100% to riders</span>
            <span className="text-label-semi text-text tnum">
              {formatPaiseInr(tipsPaise)}
            </span>
          </div>
          <div className="flex items-center justify-between py-3 text-body-s">
            <span className="text-text-secondary">Deductions</span>
            <span className="text-label-semi text-text tnum">
              −{formatPaiseInr(deductionsPaise)}
            </span>
          </div>
        </div>

        {heldCount > 0 && (
          <div className="mt-4 flex items-center gap-2 text-caption-bold text-warning tnum">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{heldCount} rider payout(s) pending verification</span>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onClose}
            className="px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            disabled={submitting}
            onClick={onApprove}
            className="gap-1.5 px-4"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting
              ? "Approving..."
              : `Approve ${formatPaiseInr(totalPaise)}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
