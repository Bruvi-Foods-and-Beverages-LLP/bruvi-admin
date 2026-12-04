"use client";

import * as React from "react";
import { Bug, RefreshCw } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormSelect } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { useStaffEvents } from "@/hooks/use-staff-events";
import { errorMessage } from "@/lib/api/staff-management";
import { StaffInsightsApi, type AppLogEntry, type AppLoggingState, type LogLevel } from "@/lib/api/staff-insights";
import { cn } from "@/lib/utils/cn";
import { Chip, Segmented, type Tone } from "./parts";

const DURATIONS = [
  { hours: 1, label: "1 hour" },
  { hours: 4, label: "4 hours" },
  { hours: 24, label: "24 hours" },
  { hours: 72, label: "3 days" },
];

const LEVEL_TONE: Record<LogLevel, Tone> = { INFO: "info", SUCCESS: "success", WARNING: "warning", ERROR: "error" };

/**
 * Staff app diagnostic logging for one person. While on, their app sends its log lines
 * (errors, failed requests, screen flows) so a problem they report can be seen here.
 */
export function StaffAppLoggingCard({ staffId, canManage }: { staffId: string; canManage: boolean }) {
  const [state, setState] = React.useState<AppLoggingState | null>(null);
  const [count, setCount] = React.useState<{ total: number; errors: number } | null>(null);
  const [failed, setFailed] = React.useState<string | null>(null);
  const [hours, setHours] = React.useState(4);
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [viewerOpen, setViewerOpen] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!canManage) return;
    try {
      const res = await StaffInsightsApi.logs(staffId, { limit: 200 });
      setState(res.logging);
      setCount({ total: res.entries.length, errors: res.entries.filter((e) => e.level === "ERROR").length });
      setFailed(null);
    } catch (error) {
      setFailed(errorMessage(error, "Could not read the app logging."));
    }
  }, [staffId, canManage]);
  React.useEffect(() => void load(), [load]);
  useStaffEvents(React.useCallback(() => void load(), [load]), staffId);

  const toggle = async (enabled: boolean) => {
    setBusy(true);
    try {
      setState(await StaffInsightsApi.setLogging(staffId, { enabled, hours, reason: reason.trim() || undefined }));
      setFailed(null);
      if (!enabled) setReason("");
    } catch (error) {
      setFailed(errorMessage(error, enabled ? "Could not switch logging on." : "Could not switch logging off."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="flex flex-col gap-3.5 rounded-[16px] p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Bug className="mt-1 h-4 w-4 shrink-0 text-text-muted" />
          <div>
            <h2 className="text-title text-text">Staff app logs</h2>
            <p className="text-caption text-text-secondary">
              Switch on to see what their app does, to look into a problem they report. Kept 14 days.
            </p>
          </div>
        </div>
        {canManage && state && (
          <Switch checked={state.enabled} disabled={busy} onCheckedChange={(v) => void toggle(v)} aria-label="Staff app logging" />
        )}
      </div>

      {!canManage && <p className="text-body-s text-text-secondary">Only managers of this person can switch logging on.</p>}
      {failed && <p className="text-caption-bold text-error">{failed}</p>}

      {canManage && state && !state.enabled && (
        <div className="flex flex-col gap-2.5 rounded-[12px] bg-background-subtle p-3.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-caption text-text-secondary">Keep on for</span>
            <FormSelect className="h-9 w-[140px] px-3" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
              {DURATIONS.map((d) => (
                <option key={d.hours} value={d.hours}>
                  {d.label}
                </option>
              ))}
            </FormSelect>
          </div>
          <input
            value={reason}
            maxLength={200}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why (optional), e.g. clock-in fails at Edappal"
            className="h-9 w-full rounded-[10px] border border-border-input bg-surface px-3 text-body-s text-text outline-none focus:border-primary"
          />
        </div>
      )}

      {state?.enabled && (
        <div className="flex flex-col gap-1.5 rounded-[12px] bg-success-surface p-3.5">
          <Chip tone="success" dot className="self-start bg-surface">
            Logging on · until {untilLabel(state.until)}
          </Chip>
          <p className="text-caption text-text-secondary">
            {[state.by ? `Switched on by ${state.by}` : null, state.reason].filter(Boolean).join(" · ") ||
              "Their app sends its logs while this is on."}
          </p>
        </div>
      )}

      {count && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-caption text-text-muted tnum">
            {count.total ? `${count.total >= 200 ? "200+" : count.total} lines · ${count.errors} errors` : "No lines received yet"}
          </p>
          <button
            type="button"
            onClick={() => setViewerOpen(true)}
            disabled={!count.total && !state?.enabled}
            className="cursor-pointer text-label-semi text-primary hover:underline disabled:cursor-default disabled:text-text-muted disabled:no-underline"
          >
            View logs →
          </button>
        </div>
      )}

      {viewerOpen && <AppLogViewer staffId={staffId} live={Boolean(state?.enabled)} onClose={() => setViewerOpen(false)} />}
    </Card>
  );
}

/** Full-height log viewer: newest first, filter by level, refreshes while logging is on. */
function AppLogViewer({ staffId, live, onClose }: { staffId: string; live: boolean; onClose: () => void }) {
  const [level, setLevel] = React.useState<LogLevel | "ALL">("ALL");
  const [entries, setEntries] = React.useState<AppLogEntry[] | null>(null);
  const [more, setMore] = React.useState(false);
  const [open, setOpen] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);

  const fetchPage = React.useCallback(
    (before?: string) => StaffInsightsApi.logs(staffId, { limit: 200, level: level === "ALL" ? undefined : level, before }),
    [staffId, level],
  );
  const refresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetchPage();
      setEntries(res.entries);
      setMore(res.entries.length === 200);
    } finally {
      setRefreshing(false);
    }
  }, [fetchPage]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);
  React.useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => void refresh(), 10_000);
    return () => clearInterval(timer);
  }, [live, refresh]);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const loadOlder = async () => {
    const last = entries?.[entries.length - 1];
    if (!last) return;
    const res = await fetchPage(last.loggedAt);
    setEntries((prev) => [...(prev ?? []), ...res.entries]);
    setMore(res.entries.length === 200);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-surface-inverse/45 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Staff app logs"
        className="flex h-full w-full max-w-[880px] flex-col gap-4 bg-surface p-6 shadow-overlay"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-heading-s text-text">Staff app logs</h2>
            {live && (
              <Chip tone="success" dot>
                Live · every 10 s
              </Chip>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="workspace" size="compact" onClick={() => void refresh()} disabled={refreshing}>
              <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
              Refresh
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] text-text-muted hover:bg-background-subtle"
            >
              <BruviIcon name="close" size="inline" />
            </button>
          </div>
        </div>

        <Segmented
          label="Level"
          value={level}
          onChange={(next) => {
            setEntries(null);
            setLevel(next);
          }}
          options={[
            { value: "ALL", label: "All" },
            { value: "ERROR", label: "Errors" },
            { value: "WARNING", label: "Warnings" },
            { value: "INFO", label: "Info" },
            { value: "SUCCESS", label: "Success" },
          ]}
        />

        <div className="min-h-0 flex-1 overflow-y-auto rounded-[12px] border border-border">
          {entries === null ? (
            <p className="p-4 text-body-s text-text-secondary">Loading…</p>
          ) : entries.length === 0 ? (
            <p className="p-4 text-body-s text-text-secondary">
              No log lines{level === "ALL" ? "" : " at this level"}. {live ? "They appear here as the app sends them." : ""}
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {entries.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setOpen((o) => (o === e.id ? null : e.id))}
                    className="flex w-full cursor-pointer items-start gap-3 px-4 py-2.5 text-left hover:bg-background-subtle"
                  >
                    <span className="w-[132px] shrink-0 pt-0.5 font-mono text-caption text-text-muted tnum">{stamp(e.loggedAt)}</span>
                    <Chip tone={LEVEL_TONE[e.level]} className="w-[76px] justify-center px-1.5">
                      {e.level.toLowerCase()}
                    </Chip>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-caption text-text">
                        {e.tag ? <span className="text-text-muted">[{e.tag}] </span> : null}
                        {e.message}
                      </span>
                      {open === e.id && (
                        <span className="mt-2 block whitespace-pre-wrap break-words font-mono text-caption text-text-secondary">
                          {e.message}
                          {e.error ? `\n\n${e.error}` : ""}
                          {`\n\napp ${e.appVersion ?? "?"} · phone ${e.installId ?? "?"}`}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {more && (
            <div className="p-3 text-center">
              <Button type="button" variant="workspace" size="compact" onClick={() => void loadOlder()}>
                Load older
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function untilLabel(iso: string | null) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    .format(new Date(iso))
    .toLowerCase();
}

function stamp(iso: string) {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short" }).format(d);
  const time = d.toLocaleTimeString("en-GB", { hour12: false });
  return `${date} ${time}`;
}
