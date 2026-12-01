"use client";

import * as React from "react";
import { Loader2, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  clock,
  dayMonth,
  errorMessage,
  StaffManagementApi,
  type OpenShift,
  type ShiftCandidate,
} from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";

/** The short-notice bonus, in paise, for shifts under 48 hours away. */
const SHORT_NOTICE_BONUS_PAISE = 200_00;
const WEEKLY_HOURS_LIMIT = 48;

interface FillOpenShiftDrawerProps {
  shift: OpenShift | null;
  onClose: () => void;
  onSent: (offered: number, bonus: boolean) => void;
}

export function FillOpenShiftDrawer({ shift, onClose, onSent }: FillOpenShiftDrawerProps) {
  const [loaded, setLoaded] = React.useState<{ shiftId: string; candidates: ShiftCandidate[]; shortNotice: boolean } | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [bonus, setBonus] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [sendError, setSendError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!shift) return;
    let cancelled = false;
    StaffManagementApi.shiftCandidates(shift.id)
      .then((res) => {
        if (cancelled) return;
        const hoursAway = (Date.parse(`${shift.date}T${shift.start}`) - Date.now()) / 3_600_000;
        setLoaded({ shiftId: shift.id, candidates: res.candidates, shortNotice: hoursAway < 48 });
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
  const shortNotice = current?.shortNotice ?? false;

  const toggle = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const send = async () => {
    setSending(true);
    setSendError(null);
    try {
      const res = await StaffManagementApi.offerShift(shift.id, selectedIds, bonus && shortNotice ? SHORT_NOTICE_BONUS_PAISE : 0);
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

          <div className="space-y-4 px-6 pt-2">
            <p className="text-label-semi text-text">Offer it to</p>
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
                  const over = c.hoursIfTaken > WEEKLY_HOURS_LIMIT;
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
                  {shortNotice ? "+₹200 for shifts under 48 hours away" : "Only for shifts under 48 hours away"}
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
