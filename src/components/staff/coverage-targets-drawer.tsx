"use client";

import * as React from "react";
import { Loader2, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage, StaffManagementApi, type CoverageTarget } from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";

/** Mounted while open; loads the store's targets on mount. */
interface CoverageTargetsDrawerProps {
  outletId: string;
  storeName: string;
  canEdit: boolean;
  onClose: () => void;
  onSaved: () => void;
}

/** The hours the coverage chart shows. */
const HOURS = Array.from({ length: 17 }, (_, i) => 6 + i);
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_NEEDED = 30;

type Grid = number[][]; // [weekday 0..6][hour index]

function hourLabel(hour: number) {
  return `${hour % 12 || 12} ${hour >= 12 ? "pm" : "am"}`;
}

/** How many people a store needs each hour of each weekday; the chart turns red below it. */
export function CoverageTargetsDrawer({ outletId, storeName, canEdit, onClose, onSaved }: CoverageTargetsDrawerProps) {
  const [grid, setGrid] = React.useState<Grid | null>(null);
  /** Weekdays that already had targets: saved even when set back to zero. */
  const [hadTargets, setHadTargets] = React.useState<Set<number>>(new Set());
  const [day, setDay] = React.useState(0);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    StaffManagementApi.getCoverageTargets(outletId)
      .then(({ targets }) => {
        if (cancelled) return;
        const next: Grid = WEEKDAYS.map(() => HOURS.map(() => 0));
        for (const t of targets) {
          const h = HOURS.indexOf(t.hour);
          if (h >= 0) next[t.weekday - 1][h] = t.needed;
        }
        setGrid(next);
        setHadTargets(new Set(targets.map((t) => t.weekday - 1)));
      })
      .catch((e) => !cancelled && setError(errorMessage(e, "Could not load the targets.")));
    return () => {
      cancelled = true;
    };
  }, [outletId]);

  const setCell = (hourIndex: number, value: number) =>
    setGrid((g) => g && g.map((row, d) => (d === day ? row.map((v, h) => (h === hourIndex ? Math.max(0, Math.min(MAX_NEEDED, value)) : v)) : row)));

  const copyToAll = () => setGrid((g) => g && g.map(() => [...g[day]]));

  const save = async () => {
    if (!grid) return;
    setSaving(true);
    setError(null);
    const targets: CoverageTarget[] = [];
    grid.forEach((row, d) => {
      if (!hadTargets.has(d) && row.every((v) => v === 0)) return;
      row.forEach((needed, h) => targets.push({ weekday: d + 1, hour: HOURS[h], needed }));
    });
    try {
      if (targets.length) await StaffManagementApi.setCoverageTargets(outletId, targets);
      onSaved();
    } catch (e) {
      setError(errorMessage(e, "Could not save the targets."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-surface-inverse/45 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coverage-targets-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[480px] flex-col justify-between bg-surface shadow-overlay"
      >
        <div className="flex min-h-0 flex-col">
          <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-6">
            <div>
              <h2 id="coverage-targets-title" className="text-heading-s text-text">
                Staff needed per hour
              </h2>
              <p className="mt-1 text-body-s text-text-secondary">{storeName} · the coverage chart compares the rota with this</p>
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

          <div className="flex gap-1.5 px-6 pb-3">
            {WEEKDAYS.map((w, d) => (
              <button
                key={w}
                type="button"
                onClick={() => setDay(d)}
                className={cn(
                  "h-8 flex-1 cursor-pointer rounded-[10px] text-caption-bold transition-colors",
                  d === day ? "bg-primary text-white" : "bg-background-subtle text-text-secondary hover:text-text",
                )}
              >
                {w}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-4">
            {!grid ? (
              error ? (
                <p className="text-body-s text-error">{error}</p>
              ) : (
                <p className="flex items-center gap-2 text-body-s text-text-secondary">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading…
                </p>
              )
            ) : (
              <div className="divide-y divide-border">
                {HOURS.map((hour, h) => (
                  <div key={hour} className="flex items-center justify-between py-1.5">
                    <span className="text-body-s text-text-secondary tnum">
                      {hourLabel(hour)} – {hourLabel(hour + 1)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Fewer at ${hourLabel(hour)}`}
                        disabled={!canEdit || grid[day][h] === 0}
                        onClick={() => setCell(h, grid[day][h] - 1)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] border border-border text-text-secondary hover:bg-background-subtle disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-label-semi text-text tnum">{grid[day][h]}</span>
                      <button
                        type="button"
                        aria-label={`More at ${hourLabel(hour)}`}
                        disabled={!canEdit || grid[day][h] >= MAX_NEEDED}
                        onClick={() => setCell(h, grid[day][h] + 1)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] border border-border text-text-secondary hover:bg-background-subtle disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {grid && canEdit && (
              <button type="button" onClick={copyToAll} className="mt-3 cursor-pointer text-caption-bold text-primary hover:underline">
                Use {WEEKDAYS[day]}&rsquo;s numbers for every day
              </button>
            )}
            {grid && error && <p className="mt-2 text-caption text-error">{error}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-border p-6">
          <Button type="button" variant="workspace" size="default" onClick={onClose} className="h-12">
            Close
          </Button>
          <Button type="button" variant="default" size="default" disabled={!grid || !canEdit || saving} onClick={() => void save()} className="h-12">
            {saving ? "Saving…" : "Save targets"}
          </Button>
        </div>
      </div>
    </div>
  );
}
