"use client";

import * as React from "react";
import { useStaffCatalog } from "@/lib/api/staff-catalog";
import { AlertTriangle, Check, Loader2, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  clock,
  dayMonth,
  errorDetail,
  errorMessage,
  StaffManagementApi,
  type ShiftRuleProblem,
  type OpenShift,
  type ShiftCandidate,
} from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";


interface FillOpenShiftDrawerProps {
  shift: OpenShift | null;
  onClose: () => void;
  onSent: (offered: number, bonus: boolean) => void;
  /** A claim was approved or declined. */
  onDecided?: (message: string) => void;
}

export function FillOpenShiftDrawer({ shift, onClose, onSent, onDecided }: FillOpenShiftDrawerProps) {
  const catalog = useStaffCatalog();
  const policy = catalog?.policy ?? null;
  const [loaded, setLoaded] = React.useState<{ shiftId: string; candidates: ShiftCandidate[]; hoursAway: number } | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [bonus, setBonus] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [sendError, setSendError] = React.useState<string | null>(null);
  const [deciding, setDeciding] = React.useState<string | null>(null);
  // Keyed by claim id, so a different shift never shows another's problems.
  const [claimError, setClaimError] = React.useState<{ claimId: string; message: string } | null>(null);
  const [claimWarnings, setClaimWarnings] = React.useState<{ claimId: string; warnings: ShiftRuleProblem[] } | null>(null);

  React.useEffect(() => {
    if (!shift) return;
    let cancelled = false;
    StaffManagementApi.shiftCandidates(shift.id)
      .then((res) => {
        if (cancelled) return;
        const hoursAway = (Date.parse(`${shift.date}T${shift.start}`) - Date.now()) / 3_600_000;
        setLoaded({ shiftId: shift.id, candidates: res.candidates, hoursAway });
        setSelectedIds(res.candidates.filter((c) => c.sameRole && !c.offerStatus).slice(0, 2).map((c) => c.userId));
        setLoadError(null);
      })
      .catch((e) => !cancelled && setLoadError(errorMessage(e, "Could not load who can take this shift.")));
    return () => {
      cancelled = true;
    };
  }, [shift]);

  if (!shift) return null;

  const current = loaded?.shiftId === shift.id ? loaded : null;
  const candidates = current?.candidates ?? null;
  // Short notice and the bonus follow the scheduling rules (the server checks both again).
  const shortNotice = Boolean(current && policy && current.hoursAway < policy.shortNoticeHours);

  const toggle = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const claims = shift.claims ?? [];

  const decide = async (claimId: string, name: string, decision: "APPROVED" | "DECLINED", confirm = false) => {
    setDeciding(claimId);
    setClaimError(null);
    try {
      await StaffManagementApi.decideClaim(shift.id, claimId, decision, confirm);
      setClaimWarnings(null);
      onDecided?.(decision === "APPROVED" ? `Shift given to ${name}` : `Declined ${name}’s request`);
    } catch (e) {
      const { code, details } = errorDetail(e);
      if (code === "NEEDS_CONFIRMATION") setClaimWarnings({ claimId, warnings: (details?.warnings as ShiftRuleProblem[]) ?? [] });
      else setClaimError({ claimId, message: errorMessage(e, "Could not answer the request.") });
    } finally {
      setDeciding(null);
    }
  };

  const send = async () => {
    setSending(true);
    setSendError(null);
    try {
      const res = await StaffManagementApi.offerShift(shift.id, selectedIds, bonus && shortNotice && policy ? policy.shortNoticeBonusPaise : 0);
      onSent(res.offered, bonus && shortNotice);
    } catch (e) {
      setSendError(errorMessage(e, "Could not send the offers."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-surface-inverse/45 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fill-open-shift-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[480px] flex-col justify-between bg-surface shadow-overlay"
      >
        <div className="min-h-0 overflow-y-auto">
          <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-6">
            <div>
              <h2 id="fill-open-shift-title" className="text-heading-s text-text">
                Fill an open shift
              </h2>
              <p className="mt-1 text-body-s text-text-secondary">
                {[shift.store.name, shift.roleLabel].filter(Boolean).join(" · ")} · {dayMonth(shift.date)} · {clock(shift.start)} –{" "}
                {clock(shift.end)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[12px] text-text-muted hover:bg-background-subtle hover:text-text"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {claims.length > 0 && (
            <div className="space-y-2.5 px-6 pb-4 pt-2">
              <p className="text-label-semi text-text">Asked for it in the app</p>
              {claims.map((c) => {
                const warn = claimWarnings?.claimId === c.id ? claimWarnings.warnings : null;
                const busy = deciding === c.id;
                return (
                  <div key={c.id} className="rounded-[12px] border border-border p-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-label-semi text-text">{c.name}</p>
                        <p className="text-caption text-text-secondary">
                          Asked {dayMonth(c.at.slice(0, 10))} · {clock(c.at.slice(11, 16))}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button
                          type="button"
                          variant="workspace"
                          size="compact"
                          disabled={deciding !== null}
                          onClick={() => void decide(c.id, c.name, "DECLINED")}
                          className="px-3"
                        >
                          Decline
                        </Button>
                        <Button
                          type="button"
                          variant="default"
                          size="compact"
                          disabled={deciding !== null}
                          onClick={() => void decide(c.id, c.name, "APPROVED", Boolean(warn))}
                          className="gap-1.5 px-3"
                        >
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                          {warn ? "Approve anyway" : "Approve"}
                        </Button>
                      </div>
                    </div>
                    {warn && (
                      <ul className="mt-3 space-y-1.5 rounded-[10px] bg-warning-surface p-3">
                        {warn.map((w, i) => (
                          <li key={`${w.code}-${i}`} className="flex gap-2 text-caption text-text">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                            {w.message}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
              {claimError && claims.some((c) => c.id === claimError.claimId) && (
                <p className="text-caption text-error">{claimError.message}</p>
              )}
            </div>
          )}

          <div className="space-y-4 px-6 pt-2">
            <p className="text-label-semi text-text">{claims.length ? "Or offer it to" : "Offer it to"}</p>
            {loadError ? (
              <p className="text-body-s text-error">{loadError}</p>
            ) : !candidates ? (
              <p className="flex items-center gap-2 text-body-s text-text-secondary">
                <Loader2 className="h-4 w-4 animate-spin" /> Finding who is free…
              </p>
            ) : candidates.length === 0 ? (
              <p className="text-body-s text-text-secondary">No one at this store is free at that time.</p>
            ) : (
              <div className="space-y-2.5">
                {candidates.map((c) => {
                  const checked = selectedIds.includes(c.userId);
                  const over = policy !== null && c.hoursIfTaken > policy.maxWeeklyHours;
                  return (
                    <button
                      key={c.userId}
                      type="button"
                      onClick={() => toggle(c.userId)}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border p-3.5 text-left transition-colors",
                        checked ? "border-primary bg-surface-brand" : "border-border bg-surface hover:border-border-input",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Checkbox checked={checked} onCheckedChange={() => toggle(c.userId)} />
                        <div className="min-w-0">
                          <p className="text-label-semi text-text">{c.name}</p>
                          <p className="truncate text-caption text-text-secondary">
                            {c.roleLabel}
                            {c.sameRole ? "" : " · different role"}
                            {c.offerStatus ? ` · offer ${c.offerStatus.toLowerCase()}` : ""}
                          </p>
                        </div>
                      </div>
                      <span className={cn("shrink-0 text-caption tnum", over ? "text-warning" : "text-text-secondary")}>
                        {c.hoursThisWeek} h this week{over ? ` → ${c.hoursIfTaken} h` : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-caption text-text-muted">First to accept gets it. Others see it as taken.</p>

            <div className="flex items-start gap-3 pt-2">
              <Switch
                checked={bonus && shortNotice}
                disabled={!shortNotice}
                onCheckedChange={setBonus}
                aria-label="Add a short-notice bonus"
              />
              <div>
                <p className="text-label-semi text-text">Add a short-notice bonus</p>
                <p className="text-caption text-text-secondary tnum">
                  {policy
                    ? shortNotice
                      ? `+₹${Math.round(policy.shortNoticeBonusPaise / 100)} for shifts under ${policy.shortNoticeHours} hours away`
                      : `Only for shifts under ${policy.shortNoticeHours} hours away`
                    : "Loading the rules…"}
                </p>
              </div>
            </div>
            {sendError && <p className="text-caption text-error">{sendError}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-border p-6">
          <Button type="button" variant="workspace" size="default" onClick={onClose} className="h-12">
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            size="default"
            disabled={selectedIds.length === 0 || sending}
            onClick={() => void send()}
            className="h-12 gap-2"
          >
            <Send className="h-4 w-4" />
            <span>
              {sending ? "Sending…" : `Send to ${selectedIds.length} ${selectedIds.length === 1 ? "person" : "people"}`}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
