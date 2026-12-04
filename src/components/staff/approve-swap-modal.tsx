"use client";

import * as React from "react";
import { useStaffCatalog } from "@/lib/api/staff-catalog";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clock, dayMonth, type SwapRequest } from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";


interface ApproveSwapModalProps {
  swap: SwapRequest | null;
  storeName: string;
  busy?: boolean;
  onClose: () => void;
  onDecision: (decision: "APPROVED" | "DECLINED") => void;
}

export function ApproveSwapModal({ swap, storeName, busy = false, onClose, onDecision }: ApproveSwapModalProps) {
  // The scheduling rules come from the backend; no warning until they have loaded.
  const policy = useStaffCatalog()?.policy ?? null;
  if (!swap) return null;

  const fromName = swap.from?.name ?? "Unknown";
  // A request from the staff app names nobody: approving it opens the shift to everyone.
  const toName = swap.to?.name ?? "Open shift";
  const fromFirst = fromName.replace(/\.$/, "").split(/\s+/)[0] || fromName;
  const toFirst = toName.replace(/\.$/, "").split(/\s+/)[0] || toName;
  const shift = swap.shift;
  const shiftText = shift ? `${dayMonth(shift.date).split(" ")[0]} ${clock(shift.start)} – ${clock(shift.end)}` : "—";
  const { checks } = swap;
  const overHours = policy !== null && checks.toHoursAfter > policy.maxWeeklyHours;
  const shortRest = policy !== null && checks.restHours !== null && checks.restHours < policy.minRestHours;
  const blocked = !checks.toIsFree;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-inverse/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="approve-swap-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] rounded-[24px] border border-border bg-surface p-6 shadow-floating"
      >
        <p className="text-overline uppercase text-text-muted">
          {storeName.toUpperCase()}
          {shift ? ` · ${dayMonth(shift.date).toUpperCase()}` : ""}
        </p>

        <h2 id="approve-swap-title" className="mt-1.5 text-heading-s text-text">
          Approve {fromFirst} and {toFirst}’s swap?
        </h2>

        <p className="mt-1.5 text-body-s text-text-secondary">
          {fromFirst} asked on {dayMonth(swap.requestedAt.slice(0, 10))}
          {swap.reason ? ` · “${swap.reason}”` : ""}.
        </p>

        <div className="mt-4 flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-label-semi text-text">{fromName}</p>
            <p className="mt-0.5 text-caption text-text-secondary tnum">{shiftText} → off</p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-text-muted" />
          <div className="min-w-0 flex-1">
            <p className="text-label-semi text-text">{toName}</p>
            <p className="mt-0.5 text-caption text-text-secondary tnum">off → {shiftText}</p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-border rounded-[16px] border border-border bg-background-subtle px-4">
          <Row
            label="Role"
            value={checks.sameRole ? `Same role · ${swap.to?.roleLabel ?? ""}` : `${swap.from?.roleLabel} → ${swap.to?.roleLabel}`}
            tone={checks.sameRole ? "default" : "warning"}
          />
          <Row
            label={`${toFirst} is free then`}
            value={checks.toIsFree ? "Yes" : "No · already working or on leave"}
            tone={checks.toIsFree ? "default" : "error"}
          />
          <Row
            label={`${toFirst}’s hours this week`}
            value={`${checks.toHoursThisWeek} → ${checks.toHoursAfter} h · ${overHours ? "over" : "within"} ${policy?.maxWeeklyHours ?? "—"}`}
            tone={overHours ? "warning" : "default"}
          />
          <Row
            label="Rest between shifts"
            value={checks.restHours === null ? "No shift the day before or after" : `${checks.restHours} h · ${shortRest ? "short" : "OK"}`}
            tone={shortRest ? "warning" : "default"}
          />
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="workspace"
            size="default"
            disabled={busy}
            onClick={() => onDecision("DECLINED")}
            className="h-12 px-5"
          >
            Decline
          </Button>
          <Button
            type="button"
            variant="default"
            size="default"
            disabled={busy || blocked}
            title={blocked ? `${toFirst} is already working then` : undefined}
            onClick={() => onDecision("APPROVED")}
            className="h-12 gap-2 px-5"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{busy ? "Saving…" : "Approve swap"}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "warning" | "error" }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-body-s">
      <span className="text-text-secondary">{label}</span>
      <span
        className={cn(
          "text-right text-label-semi tnum",
          tone === "default" && "text-text",
          tone === "warning" && "text-warning",
          tone === "error" && "text-error",
        )}
      >
        {value}
      </span>
    </div>
  );
}
