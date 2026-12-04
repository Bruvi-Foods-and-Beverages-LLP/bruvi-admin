"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffAvatar } from "@/components/staff/staff-avatar";
import { ApproveSwapModal } from "@/components/staff/approve-swap-modal";
import { FillOpenShiftDrawer } from "@/components/staff/fill-open-shift-drawer";
import { CoverageTargetsDrawer } from "@/components/staff/coverage-targets-drawer";
import { ShiftEditorDrawer, type ShiftEditorTarget } from "@/components/staff/shift-editor-drawer";
import { ShiftTemplatesDrawer } from "@/components/staff/shift-templates-drawer";
import { useRotaEvents } from "@/hooks/use-staff-events";
import { StaffModuleHeader, StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import {
  addDays,
  clock,
  dayLabel,
  dayMonth,
  errorMessage,
  initialsOf,
  StaffManagementApi,
  type OpenShift,
  type RotaCellShift,
  type RotaWeek,
  type ShiftTemplate,
  type SwapRequest,
} from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";

/** Rows shown before "show more". */
const COLLAPSED_ROWS = 8;
const TONES = ["sky", "cream", "coffee", "matcha"] as const;

type RotaStore = { id: string; code: string; name: string; city: string; canEdit: boolean };

function hourLabel(hour: number) {
  return `${hour % 12 || 12} ${hour >= 12 ? "pm" : "am"}`;
}

export function ShiftsManagementView() {
  const [stores, setStores] = React.useState<RotaStore[] | null>(null);
  const [storeId, setStoreId] = React.useState<string>("");
  const [weekOf, setWeekOf] = React.useState<string | undefined>(undefined);
  const [rota, setRota] = React.useState<RotaWeek | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [showAllStaff, setShowAllStaff] = React.useState(false);
  const [activeSwap, setActiveSwap] = React.useState<SwapRequest | null>(null);
  const [activeOpenShift, setActiveOpenShift] = React.useState<OpenShift | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<{ text: string; error?: boolean } | null>(null);
  const [editorTarget, setEditorTarget] = React.useState<ShiftEditorTarget | null>(null);
  const [templates, setTemplates] = React.useState<ShiftTemplate[]>([]);
  const [showTemplates, setShowTemplates] = React.useState(false);
  const [showTargets, setShowTargets] = React.useState(false);

  const showToast = (text: string, error = false) => {
    setToast({ text, error });
    setTimeout(() => setToast(null), 3200);
  };

  // Stores this user can see.
  React.useEffect(() => {
    StaffManagementApi.listRotaStores()
      .then((res) => {
        setStores(res.stores);
        // A link from a staff profile opens their store and week: /staff/shifts?store=…&week=…
        const params = new URLSearchParams(window.location.search);
        const wanted = params.get("store");
        const week = params.get("week");
        if (week && /^\d{4}-\d{2}-\d{2}$/.test(week)) setWeekOf(week);
        setStoreId((prev) => prev || (wanted && res.stores.some((s) => s.id === wanted) ? wanted : res.stores[0]?.id) || "");
      })
      .catch((e) => setLoadError(errorMessage(e, "Could not load your stores.")));
  }, []);

  /** `quiet` refreshes in place (a live change), without the loading skeleton. */
  const loadRota = React.useCallback(
    async (quiet = false) => {
      if (!storeId) return;
      if (!quiet) setLoading(true);
      try {
        setRota(await StaffManagementApi.getRota(storeId, weekOf));
        setLoadError(null);
      } catch (e) {
        if (!quiet) setLoadError(errorMessage(e, "Could not load the rota."));
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [storeId, weekOf],
  );

  React.useEffect(() => {
    void loadRota();
  }, [loadRota]);

  const loadTemplates = React.useCallback(async () => {
    if (!storeId) return;
    try {
      setTemplates((await StaffManagementApi.listShiftTemplates(storeId)).templates);
    } catch {
      setTemplates([]);
    }
  }, [storeId]);

  React.useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  // Someone else changed this store's rota (another manager, a swap, a publish): refresh in place.
  useRotaEvents(storeId || null, () => void loadRota(true));

  const store = stores?.find((s) => s.id === storeId) ?? null;
  const canEdit = store?.canEdit ?? false;

  /** A shift can be added or changed from today on (the server refuses anything already started). */
  const editableDay = (date: string) => canEdit && !!rota && date >= rota.week.today;
  const openEditor = (shift: RotaCellShift) => editableDay(shift.date ?? "") && setEditorTarget({ mode: "edit", shift });
  const addShift = (userId: string | null, date: string) => editableDay(date) && setEditorTarget({ mode: "create", userId, date });
  /** The header button: the first day of this week still open for changes. */
  const firstEditableDay = rota?.week.days.find((d) => editableDay(d)) ?? null;

  const run = async (key: string, action: () => Promise<string>) => {
    setBusy(key);
    try {
      showToast(await action());
      await loadRota();
    } catch (e) {
      showToast(errorMessage(e, "That did not work. Try again."), true);
    } finally {
      setBusy(null);
    }
  };

  const handleCopyLastWeek = () =>
    rota &&
    run("copy", async () => {
      const res = await StaffManagementApi.copyPreviousWeek(rota.store.id, rota.week.start);
      return res.copied
        ? `Copied ${res.copied} shift(s) from last week as drafts${res.skipped ? ` · ${res.skipped} skipped` : ""}`
        : "Nothing to copy: last week is empty or already on this week";
    });

  const handlePublish = () =>
    rota &&
    run("publish", async () => {
      const res = await StaffManagementApi.publishRota(rota.store.id, rota.week.start);
      return res.publishedCount
        ? `Published ${res.publishedCount} draft shift(s) for ${rota.store.name}`
        : "No draft shifts to publish this week";
    });

  const handleSwap = (swap: SwapRequest, decision: "APPROVED" | "DECLINED") =>
    run(`swap-${swap.id}`, async () => {
      await StaffManagementApi.decideSwap(swap.id, decision);
      setActiveSwap(null);
      return decision === "APPROVED" ? "Swap approved and the rota updated" : "Swap declined";
    });

  if (loadError && !rota) {
    return (
      <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
        <StaffModuleHeader overline="Staff / Shifts" title="Shift management" />
        <StaffTabBar active="shifts" />
        <Card className="rounded-[16px] p-6">
          <p className="text-body-s text-error">{loadError}</p>
          <Button type="button" variant="workspace" size="compact" className="mt-3" onClick={() => void loadRota()}>
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  if (stores && stores.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
        <StaffModuleHeader overline="Staff / Shifts" title="Shift management" />
        <StaffTabBar active="shifts" />
        <Card className="rounded-[16px] p-6 text-body-s text-text-secondary">You are not assigned to any store yet.</Card>
      </div>
    );
  }

  const rows = rota?.rows ?? [];
  const visibleRows = showAllStaff ? rows : rows.slice(0, COLLAPSED_ROWS);
  const coverage = rota?.coverage;
  const chartMax = Math.max(
    4,
    ...(coverage?.hours.map((h) => Math.max(h.scheduled, h.needed ?? 0)) ?? [0]),
  );
  const shortHours = coverage?.hours.filter((h) => h.needed !== null && h.scheduled < h.needed) ?? [];
  const nowIndex = coverage?.hours.findIndex((h) => h.isNow) ?? -1;

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <StaffModuleHeader
        overline={`Staff / Shifts${rota ? ` / ${rota.store.name}` : ""}`}
        title="Shift management"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              disabled={!rota}
              onClick={() => setShowTemplates(true)}
              className="px-4"
            >
              Templates
            </Button>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              disabled={!firstEditableDay}
              title={!canEdit ? "Only the store manager or HQ can change this rota" : !firstEditableDay ? "This week is over" : undefined}
              onClick={() => firstEditableDay && addShift(null, firstEditableDay)}
              className="gap-1.5 px-4"
            >
              <Plus className="h-4 w-4" /> Add shift
            </Button>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              disabled={!rota || !canEdit || busy !== null}
              title={canEdit ? undefined : "Only the store manager or HQ can change this rota"}
              onClick={() => void handleCopyLastWeek()}
              className="px-4"
            >
              {busy === "copy" ? "Copying…" : "Copy last week"}
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              disabled={!rota || !canEdit || busy !== null || rota.summary.draftShifts === 0}
              title={rota && rota.summary.draftShifts === 0 ? "No draft shifts this week" : undefined}
              onClick={() => void handlePublish()}
              className="px-4"
            >
              {busy === "publish" ? "Publishing…" : "Publish rota"}
            </Button>
          </>
        }
      />

      <StaffTabBar active="shifts" />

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

      {/* Weekly Rota Card */}
      <Card className="overflow-hidden rounded-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous week"
                disabled={!rota || loading}
                onClick={() => rota && setWeekOf(addDays(rota.week.start, -7))}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-text-secondary hover:bg-background-subtle disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next week"
                disabled={!rota || loading}
                onClick={() => rota && setWeekOf(addDays(rota.week.start, 7))}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-text-secondary hover:bg-background-subtle disabled:opacity-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div>
              <h2 className="text-heading-s text-text tnum">
                {rota ? `${dayMonth(rota.week.start)} – ${dayMonth(rota.week.end)}` : "Loading…"}
              </h2>
              {rota && (
                <p className="text-caption text-text-muted tnum">
                  {rota.store.name} · {rota.summary.staffCount} staff · {rota.summary.onShiftNow} on shift now ·{" "}
                  {rota.summary.scheduledHours} h scheduled
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 text-caption text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-category-coffee" />
                Bar
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-info" />
                Counter
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-category-matcha" />
                Kitchen
              </span>
            </div>

            <select
              value={storeId}
              aria-label="Store"
              onChange={(e) => {
                setStoreId(e.target.value);
                setShowAllStaff(false);
              }}
              className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-label-semi text-text outline-none focus:border-primary"
            >
              {(stores ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="w-[180px] px-5 py-2.5 text-overline uppercase text-text-muted">STAFF</th>
                {(rota?.week.days ?? []).map((day) => {
                  const isToday = day === rota?.week.today;
                  return (
                    <th
                      key={day}
                      className={cn(
                        "px-2 py-2.5 text-caption-bold",
                        isToday ? "border-t-2 border-t-primary bg-surface-brand/45 text-primary" : "text-text-secondary",
                      )}
                    >
                      {dayLabel(day)}
                      {isToday ? " · Today" : ""}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rota && !loading && (canEdit || rota.openRow.some((d) => d.shifts.length > 0)) && (
                <tr className="bg-warning-surface/30">
                  <td className="px-5 py-2.5">
                    <p className="text-label-semi text-text">Open shifts</p>
                    <p className="text-caption text-text-muted">Nobody on them yet</p>
                  </td>
                  {rota.openRow.map((day) => (
                    <td key={day.date} className={cn("px-1.5 py-2 align-middle", day.date === rota.week.today && "bg-surface-brand/30")}>
                      <div className="flex flex-col gap-1">
                        {day.shifts.map((sh) => (
                          <ShiftChip key={sh.id} shift={sh} onOpen={editableDay(day.date) ? () => openEditor(sh) : undefined} />
                        ))}
                        {editableDay(day.date) && (
                          <button
                            type="button"
                            aria-label={`Add an open shift on ${dayLabel(day.date)}`}
                            onClick={() => addShift(null, day.date)}
                            className="flex w-full cursor-pointer items-center justify-center rounded-[6px] py-1 text-text-muted opacity-60 hover:bg-background-subtle hover:text-primary hover:opacity-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              )}
              {!rota || loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-5 py-3">
                      <Skeleton className="h-9 w-full rounded-[8px]" />
                    </td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-6 text-body-s text-text-secondary">
                    No staff are assigned to this store yet.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row, rowIdx) => (
                  <tr key={row.userId} className="hover:bg-background-subtle/30">
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <StaffAvatar initials={initialsOf(row.name)} tone={TONES[rowIdx % TONES.length]} size="sm" />
                        <div className="min-w-0">
                          <Link href={`/staff/${row.userId}`} className="block truncate text-label-semi text-text hover:text-primary hover:underline">
                            {row.name}
                          </Link>
                          <p className="truncate text-caption text-text-muted">{row.roleLabel}</p>
                        </div>
                      </div>
                    </td>
                    {row.cells.map((cell) => {
                      const isToday = cell.date === rota.week.today;
                      const swap =
                        cell.kind === "swap" ? rota.swaps.find((s) => cell.shifts.some((sh) => sh.id === s.shift?.id)) : undefined;
                      return (
                        <td key={cell.date} className={cn("px-1.5 py-2 align-middle", isToday && "bg-surface-brand/30")}>
                          {cell.kind === "shift" && (
                            <div className="flex flex-col gap-1">
                              {cell.shifts.map((sh) => (
                                <ShiftChip key={sh.id} shift={sh} onOpen={editableDay(cell.date) ? () => openEditor(sh) : undefined} />
                              ))}
                            </div>
                          )}
                          {cell.kind === "swap" && (
                            <button
                              type="button"
                              onClick={() => swap && setActiveSwap(swap)}
                              className="w-full cursor-pointer rounded-[6px] border border-dashed border-warning bg-warning-surface px-2.5 py-1.5 text-left text-caption-bold text-warning tnum hover:opacity-90"
                            >
                              {cell.label}
                            </button>
                          )}
                          {cell.kind === "leave" && (
                            <div className="rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-caption text-text-muted">
                              {cell.label}
                            </div>
                          )}
                          {cell.kind === "off" &&
                            (editableDay(cell.date) ? (
                              <button
                                type="button"
                                aria-label={`Add a shift for ${row.name} on ${dayLabel(cell.date)}`}
                                onClick={() => addShift(row.userId, cell.date)}
                                className="group flex w-full cursor-pointer items-center rounded-[6px] px-2 py-1.5 text-caption text-text-muted hover:bg-background-subtle"
                              >
                                <span className="group-hover:hidden">{cell.label}</span>
                                <span className="hidden items-center gap-1 text-caption-bold text-primary group-hover:inline-flex">
                                  <Plus className="h-3.5 w-3.5" /> Add
                                </span>
                              </button>
                            ) : (
                              <span className="px-2 text-caption text-text-muted">{cell.label}</span>
                            ))}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
          {rows.length > COLLAPSED_ROWS ? (
            <button
              type="button"
              onClick={() => setShowAllStaff((v) => !v)}
              className="cursor-pointer text-caption-bold text-primary hover:underline"
            >
              {showAllStaff ? "Show fewer staff" : `+ ${rows.length - COLLAPSED_ROWS} more staff`}
            </button>
          ) : (
            <span />
          )}
          {rota && (
            <span className="text-caption text-text-muted">
              {rota.summary.draftShifts
                ? `${rota.summary.draftShifts} draft shift(s) not published yet`
                : "All shifts published"}
              {rota.summary.openShifts ? ` · ${rota.summary.openShifts} open` : ""}
            </span>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Coverage */}
        <Card className="flex flex-col gap-5 rounded-[16px] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text">
                Coverage{coverage && coverage.date === rota?.week.today ? " · today" : coverage ? ` · ${dayMonth(coverage.date)}` : ""}
              </h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Staff scheduled per hour
                {coverage?.hasTargets ? " vs staff needed" : " · no staffing targets set for this day"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
            {rota && (
              <Button type="button" variant="workspace" size="compact" onClick={() => setShowTargets(true)} className="px-3">
                {canEdit ? "Set staff needed" : "Staff needed"}
              </Button>
            )}
            {shortHours.length > 0 && (
              <span className="inline-flex items-center rounded-[12px] bg-error-surface px-2.5 py-1 text-caption-bold text-error tnum">
                Short {Math.min(...shortHours.map((h) => (h.needed ?? 0) - h.scheduled))}–
                {Math.max(...shortHours.map((h) => (h.needed ?? 0) - h.scheduled))} staff · {shortHours.length} hour(s)
              </span>
            )}
            </div>
          </div>

          {coverage && (
            <div className="relative pt-4">
              <div className="relative flex h-[220px] items-end gap-2 border-b border-border pb-1">
                {[1, 2, 3, 4].map((line) => (
                  <div
                    key={line}
                    aria-hidden
                    className="pointer-events-none absolute left-0 right-0 border-t border-border/60"
                    style={{ bottom: `${line * 20}%` }}
                  />
                ))}
                {nowIndex >= 0 && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute bottom-0 top-0 border-l border-dashed border-text-muted"
                    style={{ left: `${((nowIndex + 0.5) / coverage.hours.length) * 100}%` }}
                  />
                )}
                {coverage.hours.map((pt) => {
                  const isShort = pt.needed !== null && pt.scheduled < pt.needed;
                  return (
                    <div
                      key={pt.hour}
                      className="relative z-10 flex h-full flex-1 flex-col items-center justify-end"
                      title={`${hourLabel(pt.hour)}: ${pt.scheduled} scheduled${pt.needed !== null ? `, ${pt.needed} needed` : ""}`}
                    >
                      <div
                        className={cn("w-full max-w-[26px] rounded-t-[4px] transition-all", isShort ? "bg-error" : "bg-primary")}
                        style={{ height: `${Math.round((pt.scheduled / chartMax) * 100)}%` }}
                      />
                    </div>
                  );
                })}
                {coverage.hasTargets && (
                  <svg
                    viewBox={`0 0 ${coverage.hours.length * 10} 100`}
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                  >
                    <polyline
                      fill="none"
                      stroke="#6b4430"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={coverage.hours
                        .map((pt, idx) => `${idx * 10 + 5},${100 - Math.round(((pt.needed ?? 0) / chartMax) * 100)}`)
                        .join(" ")}
                    />
                  </svg>
                )}
              </div>
              <div className="mt-2 flex items-center justify-between text-caption text-text-muted tnum">
                {coverage.hours
                  .filter((_, i) => i % 3 === 0 || i === coverage.hours.length - 1)
                  .map((pt) => (
                    <span key={pt.hour} className={pt.isNow ? "text-label-semi text-text" : undefined}>
                      {hourLabel(pt.hour)}
                      {pt.isNow ? " · now" : ""}
                    </span>
                  ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-5 text-caption text-text-secondary">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-primary" />
              Scheduled staff
            </span>
            {coverage?.hasTargets && (
              <>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-error" />
                  Under target
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-0.5 w-3.5 bg-category-coffee" />
                  Needed
                </span>
              </>
            )}
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          {/* Open shifts */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-title text-text">Open shifts · next 2 weeks</h2>
              <span className="inline-flex items-center rounded-[12px] bg-warning-surface px-2.5 py-0.5 text-caption-bold text-warning tnum">
                {(rota?.openShifts ?? []).length} unfilled
              </span>
            </div>

            {(rota?.openShifts ?? []).length === 0 ? (
              <p className="text-body-s text-text-muted">No open shifts at your stores.</p>
            ) : (
              <div className="divide-y divide-border">
                {rota!.openShifts.map((os, idx) => {
                  const editable = stores?.find((s) => s.id === os.store.id)?.canEdit ?? false;
                  return (
                    <div key={os.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          aria-hidden
                          className={cn(
                            "mt-0.5 h-8 w-1 shrink-0 rounded-full",
                            os.severity === "urgent" && "bg-error",
                            os.severity === "warning" && "bg-warning",
                            os.severity === "normal" && "bg-border-strong",
                          )}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-label-semi text-text">
                            {os.store.name} · {os.roleLabel}
                          </p>
                          <p className={cn("truncate text-caption", os.severity === "urgent" ? "text-error" : "text-text-secondary")}>
                            {dayMonth(os.date)} · {clock(os.start)}–{clock(os.end)}
                            {os.uncovered ? " · uncovered now" : ""}
                            {os.offersSent ? ` · offered to ${os.offersSent}` : ""}
                            {os.claims?.length ? ` · ${os.claims.length} asked for it` : ""}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant={(idx === 0 && !os.offersSent) || os.claims?.length ? "default" : "workspace"}
                        size="compact"
                        disabled={!editable}
                        title={editable ? undefined : "Only that store’s manager or HQ can offer this shift"}
                        onClick={() => setActiveOpenShift(os)}
                        className="shrink-0 px-3"
                      >
                        {os.claims?.length ? "Review requests" : os.offersSent ? "Offer to more" : "Offer to staff"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Swap requests */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-title text-text">Swap requests</h2>
              <span className="text-caption text-text-muted tnum">{(rota?.swaps ?? []).length} pending</span>
            </div>

            {(rota?.swaps ?? []).length === 0 ? (
              <p className="text-body-s text-text-muted">No swap requests waiting.</p>
            ) : (
              rota!.swaps.map((sw) => (
                <div key={sw.id} className="space-y-3 rounded-[12px] bg-background-subtle p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-label-semi text-text">{sw.from?.name ?? "—"}</p>
                      <p className="text-caption text-text-secondary tnum">
                        {sw.shift ? `${dayLabel(sw.shift.date)} · ${clock(sw.shift.start)}–${clock(sw.shift.end)}` : "—"}
                      </p>
                    </div>
                    <span className="text-body-s text-text-muted">⇄</span>
                    <div className="text-right">
                      <p className="text-label-semi text-text">{sw.to?.name ?? "—"}</p>
                      <p className={cn("text-caption", sw.checks.toIsFree ? "text-text-secondary" : "text-error")}>
                        {sw.checks.toIsFree ? `${sw.checks.toHoursThisWeek} h this week` : "Already working then"}
                      </p>
                    </div>
                  </div>
                  <p className="text-caption text-text-muted">
                    Requested {dayMonth(sw.requestedAt.slice(0, 10))}
                    {sw.reason ? ` · ${sw.reason}` : ""}
                    {sw.checks.sameRole ? " · same role" : " · different roles"}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      type="button"
                      variant="workspace"
                      size="compact"
                      disabled={busy !== null}
                      onClick={() => void handleSwap(sw, "DECLINED")}
                    >
                      Decline
                    </Button>
                    <Button type="button" variant="default" size="compact" disabled={busy !== null} onClick={() => setActiveSwap(sw)}>
                      Review swap
                    </Button>
                  </div>
                </div>
              ))
            )}
          </Card>
        </div>
      </div>

      <ApproveSwapModal
        swap={activeSwap}
        storeName={rota?.store.name ?? ""}
        busy={activeSwap ? busy === `swap-${activeSwap.id}` : false}
        onClose={() => setActiveSwap(null)}
        onDecision={(decision) => activeSwap && void handleSwap(activeSwap, decision)}
      />

      {rota && editorTarget && (
        <ShiftEditorDrawer
          key={editorTarget.mode === "edit" ? editorTarget.shift.id : `new-${editorTarget.userId ?? "open"}-${editorTarget.date}`}
          target={editorTarget}
          outletId={rota.store.id}
          storeName={rota.store.name}
          people={rota.rows.map((r) => ({ userId: r.userId, name: r.name, roleLabel: r.roleLabel }))}
          templates={templates}
          today={rota.week.today}
          onClose={() => setEditorTarget(null)}
          onDone={(message) => {
            setEditorTarget(null);
            showToast(message);
            void loadRota(true);
          }}
        />
      )}
      {rota && showTemplates && (
        <ShiftTemplatesDrawer
          outletId={rota.store.id}
          storeName={rota.store.name}
          templates={templates}
          canEdit={canEdit}
          onClose={() => setShowTemplates(false)}
          onChanged={() => void loadTemplates()}
        />
      )}
      {rota && showTargets && (
        <CoverageTargetsDrawer
          key={rota.store.id}
          outletId={rota.store.id}
          storeName={rota.store.name}
          canEdit={canEdit}
          onClose={() => setShowTargets(false)}
          onSaved={() => {
            setShowTargets(false);
            showToast("Staff needed per hour saved");
            void loadRota(true);
          }}
        />
      )}

      <FillOpenShiftDrawer
        shift={activeOpenShift}
        onClose={() => setActiveOpenShift(null)}
        onSent={(offered, bonus) => {
          setActiveOpenShift(null);
          showToast(`Offered the shift to ${offered} ${offered === 1 ? "person" : "people"}${bonus ? " (+₹200 bonus)" : ""}`);
          void loadRota();
        }}
        onDecided={(message) => {
          setActiveOpenShift(null);
          showToast(message);
          void loadRota();
        }}
      />
    </div>
  );
}

const ATTENDANCE_LABEL = { on_time: "On time", late: "Late", not_in: "Not in yet", no_show: "No-show" } as const;

/** One shift in the grid, coloured by station; dashed while a draft. Opens the editor when editable. */
function ShiftChip({ shift, onOpen }: { shift: RotaCellShift; onOpen?: () => void }) {
  const draft = shift.status === "DRAFT";
  const open = shift.status === "OPEN";
  const title = [
    open ? "Open shift" : draft ? "Draft · not published yet" : "Published",
    shift.changedAfterPublish ? "changed after publishing" : null,
    shift.attendance ? ATTENDANCE_LABEL[shift.attendance] : null,
    shift.roleLabel,
    shift.note,
  ]
    .filter(Boolean)
    .join(" · ");
  const className = cn(
    "relative w-full rounded-[6px] px-2.5 py-1.5 text-left text-caption-bold tnum",
    shift.station === "counter" && "bg-info-surface text-primary",
    shift.station === "bar" && "bg-category-coffee-surface text-category-coffee",
    shift.station === "kitchen" && "bg-category-matcha-surface text-category-matcha",
    !shift.station && "bg-background-subtle text-text",
    (draft || open) && "border border-dashed border-border-strong",
    onOpen && "cursor-pointer hover:opacity-85",
  );
  const body = (
    <>
      {shift.label}
      {open && shift.roleLabel ? <span className="block truncate text-caption font-normal">{shift.roleLabel}</span> : null}
      {shift.attendance && shift.attendance !== "on_time" ? (
        <span
          className={cn(
            "mt-0.5 block w-fit rounded-[4px] px-1 text-[10px] font-semibold uppercase leading-4 tracking-wide",
            shift.attendance === "late" && "bg-warning-surface text-warning",
            shift.attendance === "no_show" && "bg-error-surface text-error",
            shift.attendance === "not_in" && "bg-surface text-text-secondary",
          )}
        >
          {ATTENDANCE_LABEL[shift.attendance]}
        </span>
      ) : null}
      {shift.changedAfterPublish && <span aria-hidden className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-warning" />}
    </>
  );
  return onOpen ? (
    <button type="button" title={title} onClick={onOpen} className={className}>
      {body}
    </button>
  ) : (
    <div title={title} className={className}>
      {body}
    </div>
  );
}
