"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ApprovePayoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApprove: () => void;
}

export function ApprovePayoutModal({
  isOpen,
  onClose,
  onApprove,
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
          WEEK OF 28 SEP · 34 RIDERS
        </p>

        <h2 id="approve-payout-title" className="mt-1.5 text-heading-s text-text">
          Approve ₹76,400 for Mon 5 Oct?
        </h2>

        <p className="mt-1.5 text-body-s text-text-secondary">
          Transfers go to riders’ verified bank accounts at 11:00 am. Tips are
          passed on in full.
        </p>

        <div className="mt-4 divide-y divide-border rounded-[16px] border border-border bg-background-subtle px-4">
          <div className="flex items-center justify-between py-3 text-body-s">
            <span className="text-text-secondary">Base</span>
            <span className="text-label-semi text-text tnum">₹44,120</span>
          </div>
          <div className="flex items-center justify-between py-3 text-body-s">
            <span className="text-text-secondary">Distance</span>
            <span className="text-label-semi text-text tnum">₹10,480</span>
          </div>
          <div className="flex items-center justify-between py-3 text-body-s">
            <span className="text-text-secondary">Incentives</span>
            <span className="text-label-semi text-text tnum">₹10,560</span>
          </div>
          <div className="flex items-center justify-between py-3 text-body-s">
            <span className="text-text-secondary">Tips · 100% to riders</span>
            <span className="text-label-semi text-text tnum">₹11,240</span>
          </div>
          <div className="flex items-center justify-between py-3 text-body-s">
            <span className="text-text-secondary">TDS 194C</span>
            <span className="text-label-semi text-text">
              deducted for 3 riders over the limit
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 text-caption-bold text-warning tnum">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            2 riders have a disputed drop · held until resolved (₹98)
          </span>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="workspace"
            size="default"
            onClick={onClose}
            className="h-12 px-5"
          >
            Back
          </Button>
          <Button
            type="button"
            variant="default"
            size="default"
            onClick={onApprove}
            className="h-12 gap-2 px-5"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Approve payout</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
