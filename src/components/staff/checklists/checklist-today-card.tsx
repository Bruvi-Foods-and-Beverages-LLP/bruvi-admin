"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { useChecklistEvents } from "@/hooks/use-staff-events";
import { clockAt } from "@/lib/api/staff-management";
import {
  StaffChecklistsApi,
  type ChecklistStoreState,
  type ChecklistStoreToday,
  type ChecklistToday,
} from "@/lib/api/staff-checklists";
import { cn } from "@/lib/utils/cn";

const STATE: Record<ChecklistStoreState, { label: string; tone: string }> = {
  ON_TIME: { label: "Done", tone: "bg-success-surface text-success" },
  LATE: { label: "Done late", tone: "bg-warning-surface text-warning" },
  IN_PROGRESS: { label: "In progress", tone: "bg-info-surface text-info" },
  NOT_STARTED: { label: "Not started", tone: "bg-gray-100 text-text-secondary" },
  NOT_OPEN: { label: "Not open yet", tone: "bg-gray-100 text-text-muted" },
  MISSED: { label: "Missed", tone: "bg-error-surface text-error" },
  CLOSED: { label: "Closed today", tone: "bg-gray-100 text-text-muted" },
};

/** States go from open to late to missed with the clock, so the card re-reads every minute too. */
const REFRESH_MS = 60_000;

/** What happened at a store, in its own time zone: "Started 6:12 am · Rohan M." */
function detailLines(s: ChecklistStoreToday): string[] {
  const at = (iso: string | null) => clockAt(iso, s.timeZone);
  const by = (name: string | null) => (name ? ` · ${name}` : "");
  const lines: string[] = [];
  switch (s.state) {
    case "ON_TIME":
    case "LATE":
      lines.push(`Submitted ${at(s.submittedAt)}${by(s.submittedBy)}`);
      if (s.startedAt) lines.push(`Started ${at(s.startedAt)}${by(s.startedBy)}`);
      break;
    case "IN_PROGRESS":
      lines.push(`Started ${at(s.startedAt)}${by(s.startedBy)}`);
      if (s.lastActivityAt && s.lastActivityAt !== s.startedAt) lines.push(`Last tick ${at(s.lastActivityAt)}`);
      break;
    case "NOT_STARTED":
      lines.push(`Opened ${at(s.opensAt)} · due ${at(s.dueAt)}`);
      break;
    case "NOT_OPEN":
      lines.push(`Opens ${at(s.opensAt)} · due ${at(s.dueAt)}`);
      break;
    case "MISSED":
      lines.push(
        s.startedAt
          ? `Started ${at(s.startedAt)}${by(s.startedBy)} · not submitted`
          : `Due ${at(s.dueAt)} · nothing done`,
      );
      break;
    case "CLOSED":
      lines.push("Store closed or not on today's days");
      break;
  }
  return lines;
}

export function ChecklistTodayCard({
  checklistId,
  initial,
}: {
  checklistId: string;
  initial: ChecklistToday | null;
}) {
  // A refetch wins until the page loads the checklist again (a publish, an edit).
  const [fresh, setFresh] = React.useState<{ from: ChecklistToday | null; value: ChecklistToday | null } | null>(null);
  const today = fresh && fresh.from === initial ? fresh.value : initial;
  const [now, setNow] = React.useState(() => Date.now());

  const refresh = React.useCallback(() => {
    StaffChecklistsApi.getToday(checklistId)
      .then((value) => {
        setFresh({ from: initial, value });
        setNow(Date.now());
      })
      .catch(() => {
        // keep what is shown; the next change or minute tries again
      });
  }, [checklistId, initial]);

  useChecklistEvents(refresh, checklistId);

  React.useEffect(() => {
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  if (!today) return null;

  const open = today.stores.filter((s) => s.state !== "CLOSED");
  const summary = [
    today.lateCount ? `${today.lateCount} late` : null,
    today.inProgressCount ? `${today.inProgressCount} in progress` : null,
    today.missedCount ? `${today.missedCount} missed` : null,
  ].filter(Boolean);

  return (
    <Card className="rounded-[16px] border border-border bg-white p-5 space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-[17px] font-extrabold text-text">Today</h3>
        <span className="text-[12px] font-bold text-text tnum">
          {today.doneCount} of {today.storesCount} {today.hourly ? "on this round" : "done"}
        </span>
      </div>
      {summary.length > 0 && <p className="-mt-3 text-[11px] text-text-muted">{summary.join(" · ")}</p>}

      {open.length === 0 && today.stores.length === 0 ? (
        <p className="text-[12px] text-text-muted">No stores get this checklist.</p>
      ) : (
        <ul className="divide-y divide-border">
          {today.stores.map((s) => {
            const state = STATE[s.state];
            const overdue =
              (s.state === "IN_PROGRESS" || s.state === "NOT_STARTED") &&
              s.lateAt !== null &&
              now > new Date(s.lateAt).getTime();
            const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
            return (
              <li key={s.storeId} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-[13px] font-bold text-text" title={s.storeName}>
                    {s.storeName}
                  </p>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold",
                      overdue ? "bg-warning-surface text-warning" : state.tone,
                    )}
                  >
                    {overdue ? "Overdue" : state.label}
                  </span>
                </div>

                {s.state !== "CLOSED" && s.state !== "NOT_OPEN" && s.total > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-track">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          s.state === "MISSED" ? "bg-error" : s.state === "LATE" ? "bg-warning" : "bg-primary",
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold text-text-secondary tnum">
                      {s.done}/{s.total}
                    </span>
                  </div>
                )}

                <div className="text-[11px] text-text-muted tnum">
                  {s.rounds && (
                    <p>
                      {s.windowLabel} round · {s.rounds.done} of {s.rounds.started} rounds done
                      {s.rounds.late ? ` · ${s.rounds.late} late` : ""}
                      {s.rounds.missed ? ` · ${s.rounds.missed} missed` : ""}
                    </p>
                  )}
                  {detailLines(s).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
