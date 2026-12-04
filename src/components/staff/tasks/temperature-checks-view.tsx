"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Bell, Check, Clock, Eye, Info, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { EditEquipmentDrawer } from "@/components/staff/tasks/edit-equipment-drawer";
import { useTasksEvents } from "@/hooks/use-staff-events";
import {
  clock12,
  errorText,
  StaffTasksApi,
  type StoreEquipment,
  type TemperaturePage,
  type TemperatureReading,
} from "@/lib/api/staff-tasks";
import { cn } from "@/lib/utils/cn";

/** Every hour from 6 am to 11 pm, offered when editing check times. */
const TIME_OPTIONS = Array.from({ length: 18 }, (_, i) => `${String(i + 6).padStart(2, "0")}:00`);

const TONE: Record<"success" | "warning" | "error", string> = {
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  error: "bg-error-surface text-error",
};

const EQUIPMENT_STATUS: Record<StoreEquipment["status"], { label: string; className: string }> = {
  OK: { label: "OK", className: "bg-success-surface text-success" },
  OUT: { label: "Out of range", className: "bg-error-surface text-error" },
  PENDING: { label: "Not yet", className: "bg-gray-100 text-text-secondary" },
};

export function TemperatureChecksView() {
  const [data, setData] = React.useState<TemperaturePage | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [selectedStoreId, setSelectedStoreId] = React.useState<string | null>(null);
  const [editingTimes, setEditingTimes] = React.useState(false);
  const [draft, setDraft] = React.useState<{ times: string[]; roleIds: string[]; lateAfterMin: number } | null>(null);
  const [savingTimes, setSavingTimes] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingEquipment, setEditingEquipment] = React.useState<StoreEquipment | null>(null);
  const [logOpen, setLogOpen] = React.useState(false);
  const [log, setLog] = React.useState<TemperatureReading[] | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const load = React.useCallback((storeId: string | null) => {
    return StaffTasksApi.getTemperature(storeId)
      .then((res) => {
        setData(res);
        setLoadError(null);
        if (res.store) setSelectedStoreId(res.store.id);
      })
      .catch((err) => setLoadError(errorText(err, "Could not load temperature checks.")))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    void load(null);
  }, [load]);

  const loadLog = React.useCallback((storeId: string | null) => {
    setLog(null);
    StaffTasksApi.getReadings(storeId)
      .then((res) => setLog(res.readings))
      .catch(() => setLog([]));
  }, []);

  // New readings at any store refresh the summary; the log refreshes when it is open.
  const refreshTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  useTasksEvents(
    React.useCallback(() => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => {
        void load(selectedStoreId);
        if (logOpen) loadLog(selectedStoreId);
      }, 600);
    }, [load, loadLog, logOpen, selectedStoreId]),
    ["temperature", "tasks"],
  );

  if (loading || (!data && !loadError)) {
    return (
      <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
        <Skeleton className="h-16 w-full rounded-[16px]" />
        <Skeleton className="h-96 w-full rounded-[16px]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col gap-4 w-full max-w-[1136px] mx-auto pb-10">
        <div className="rounded-[12px] bg-error-surface px-4 py-3 text-[13px] text-error">{loadError}</div>
        <Button type="button" variant="workspace" onClick={() => void load(selectedStoreId)} className="self-start">
          Try again
        </Button>
      </div>
    );
  }

  const activeStore = data.store;
  const rule = data.rule;
  const checkLabel = data.check?.label ?? "Latest";

  const changeStore = (id: string) => {
    setSelectedStoreId(id);
    void load(id);
  };

  const handleSaved = (eq: StoreEquipment) => {
    setDrawerOpen(false);
    setEditingEquipment(null);
    showToast(`Saved ${eq.name}`);
    void load(selectedStoreId);
  };

  const handleRetired = (eq: StoreEquipment) => {
    setDrawerOpen(false);
    setEditingEquipment(null);
    showToast(`${eq.name} retired`);
    void load(selectedStoreId);
  };

  const startEditingTimes = () => {
    setDraft({ times: rule?.times ?? [], roleIds: rule?.roleIds ?? [], lateAfterMin: rule?.lateAfterMin ?? 15 });
    setEditingTimes(true);
  };

  const saveTimes = async () => {
    if (!draft) return;
    if (!draft.times.length) return showToast("Keep at least one check time.");
    if (!draft.roleIds.length) return showToast("Pick who does the checks.");
    setSavingTimes(true);
    try {
      const res = await StaffTasksApi.updateTemperatureSchedule(draft);
      setData(res);
      setEditingTimes(false);
      setDraft(null);
      showToast("Check times updated");
    } catch (err) {
      showToast(errorText(err, "Could not save the check times."));
    } finally {
      setSavingTimes(false);
    }
  };

  const shownTimes = editingTimes && draft ? [...new Set([...TIME_OPTIONS, ...draft.times])].sort() : (rule?.times ?? []);

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      {/* Header matching A147.2 */}
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-text-muted">
            <Link href="/staff" className="hover:text-text">
              Staff
            </Link>
            <span>/</span>
            <Link href="/staff/tasks" className="hover:text-text">
              Tasks
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">
              Temperature checks
            </h1>
            <span
              className={cn(
                "inline-flex items-center rounded-full px-3 py-1 text-[12px] font-bold",
                TONE[data.statusTone ?? "success"],
              )}
            >
              {data.statusLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-end">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => {
              setLogOpen(true);
              loadLog(selectedStoreId);
            }}
            className="gap-1.5"
          >
            <Eye className="h-4 w-4 text-text-muted" />
            <span>Readings log</span>
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            disabled={!activeStore}
            onClick={() => {
              setEditingEquipment(null);
              setDrawerOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Add equipment</span>
          </Button>
        </div>
      </div>

      <StaffTabBar active="tasks" />

      {toast && (
        <div className="rounded-[12px] bg-gray-900 text-white px-4 py-2.5 text-[13px] font-medium flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2-Column Layout matching A147.2 */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left Column */}
        <div className="space-y-4">
          <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-extrabold text-text">
                  Equipment at {activeStore?.name ?? "—"}
                </h2>
                <p className="text-[12px] text-text-muted mt-0.5">
                  Each one is checked at every temperature check
                </p>
              </div>
              <select
                aria-label="Select store"
                value={activeStore?.id ?? ""}
                onChange={(e) => changeStore(e.target.value)}
                className="h-9 rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-bold text-text outline-none cursor-pointer"
              >
                {data.stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-white text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                    <th className="py-3 pl-6 pr-3">Equipment</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Safe range</th>
                    <th className="py-3 px-3 text-right">{checkLabel}</th>
                    <th className="py-3 pl-3 pr-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {!data.equipment.length && (
                    <tr>
                      <td colSpan={5} className="py-8 px-6 text-center text-[13px] text-text-muted">
                        No fridges or freezers at this store yet. Add equipment to start checks.
                      </td>
                    </tr>
                  )}
                  {data.equipment.map((eq) => (
                    <tr
                      key={eq.id}
                      onClick={() => {
                        setEditingEquipment(eq);
                        setDrawerOpen(true);
                      }}
                      className="bg-white hover:bg-background-subtle transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-6 pr-3">
                        <p className="text-[13px] font-bold text-text">{eq.name}</p>
                        <p className="text-[11px] text-text-muted">{eq.location}</p>
                      </td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary">{eq.typeLabel}</td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary tnum">
                        {eq.safeRangeLabel}
                      </td>
                      <td className="py-3.5 px-3 text-right text-[13px] font-bold text-text tnum">
                        {eq.latestReading}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right">
                        <Badge
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-bold border-0",
                            EQUIPMENT_STATUS[eq.status].className,
                          )}
                        >
                          {EQUIPMENT_STATUS[eq.status].label}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
            <div>
              <h2 className="font-display text-[17px] font-extrabold text-text">
                If a reading is out of range
              </h2>
              <p className="text-[12px] text-text-muted mt-0.5">The same for every store</p>
            </div>
            <div className="space-y-3.5">
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                <div>
                  <p className="text-[13px] font-bold text-text">
                    Show the equipment&apos;s instructions
                  </p>
                  <p className="text-[12px] text-text-muted">Set on each piece of equipment</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                <div>
                  <p className="text-[13px] font-bold text-text">Check again in 30 min</p>
                  <p className="text-[12px] text-text-muted">Shows as a recheck in the app</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                <div>
                  <p className="text-[13px] font-bold text-text">Tell the store manager</p>
                  <p className="text-[12px] text-text-muted">Push to the manager and shift leads</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
                <div>
                  <p className="text-[13px] font-bold text-text">
                    Twice in a row: raise a Food safety issue
                  </p>
                  <p className="text-[12px] text-text-muted">Urgent · HQ Ops told at once</p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          <Card className="rounded-[16px] border border-border bg-white p-5 space-y-4">
            <h3 className="font-display text-[17px] font-extrabold text-text">When</h3>
            {!rule && !editingTimes && (
              <p className="text-[12px] text-text-muted">No temperature checks yet. Set the times to start them.</p>
            )}
            <div className="flex flex-wrap gap-2">
              {shownTimes.map((slot) => {
                const active = editingTimes && draft ? draft.times.includes(slot) : true;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={!editingTimes}
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((d) =>
                        d
                          ? {
                              ...d,
                              times: d.times.includes(slot) ? d.times.filter((t) => t !== slot) : [...d.times, slot].sort(),
                            }
                          : d,
                      )
                    }
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-bold tnum",
                      active ? "border-surface-inverse bg-surface-inverse text-white" : "border-border-input bg-white text-text",
                      editingTimes ? "cursor-pointer" : "cursor-default",
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    <span>{clock12(slot)}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 divide-y divide-border pt-1 text-[12px]">
              <div>
                <p className="text-[13px] font-bold text-text">Who</p>
                {editingTimes && draft ? (
                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                    {data.roles.map((r) => {
                      const active = draft.roleIds.includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              roleIds: active ? draft.roleIds.filter((x) => x !== r.id) : [...draft.roleIds, r.id],
                            })
                          }
                          className={cn(
                            "inline-flex h-7 items-center rounded-full border px-2.5 text-[11px] font-bold cursor-pointer",
                            active ? "border-surface-inverse bg-surface-inverse text-white" : "border-border-input bg-white text-text",
                          )}
                        >
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-text-muted">{rule?.whoLabel ?? "Not set"}</p>
                )}
              </div>
              <div className="pt-3">
                <p className="text-[13px] font-bold text-text">Late after</p>
                {editingTimes && draft ? (
                  <input
                    type="number"
                    min={0}
                    max={240}
                    aria-label="Late after minutes"
                    value={draft.lateAfterMin}
                    onChange={(e) => setDraft({ ...draft, lateAfterMin: Math.max(0, Math.min(240, Number(e.target.value) || 0)) })}
                    className="mt-1.5 h-9 w-24 rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
                  />
                ) : (
                  <p className="text-text-muted">{rule ? `${rule.lateAfterMin} min` : "—"}</p>
                )}
              </div>
            </div>

            {editingTimes ? (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="workspace"
                  onClick={() => {
                    setEditingTimes(false);
                    setDraft(null);
                  }}
                  className="flex-1 h-10"
                >
                  Cancel
                </Button>
                <Button type="button" variant="default" disabled={savingTimes} onClick={() => void saveTimes()} className="flex-1 h-10">
                  {savingTimes ? "Saving…" : "Save times"}
                </Button>
              </div>
            ) : (
              <Button type="button" variant="workspace" onClick={startEditingTimes} className="w-full h-10 gap-2">
                <Clock className="h-4 w-4 text-text-muted" />
                <span>Edit times</span>
              </Button>
            )}
          </Card>

          {data.summary && (
            <Card className="rounded-[16px] border border-border bg-white p-5 space-y-4">
              <h3 className="font-display text-[17px] font-extrabold text-text">{data.summary.label}</h3>
              <div className="space-y-3 divide-y divide-border">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-bold text-text">Readings</p>
                    <p className="text-[11px] text-text-muted">{data.summary.readingsDetail}</p>
                  </div>
                  <span className="text-[14px] font-extrabold text-text tnum">
                    {data.summary.readingsTotal}
                    <span className="text-text-muted font-semibold"> / {data.summary.expected}</span>
                  </span>
                </div>
                <div className="pt-3 flex items-center justify-between gap-2">
                  <p className="text-[13px] font-bold text-text">In range</p>
                  <span className="text-[14px] font-extrabold text-text tnum">{data.summary.inRange}</span>
                </div>
                <div className="pt-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-bold text-text">Rechecked</p>
                    <p className="text-[11px] text-text-muted">{data.summary.recheckedDetail}</p>
                  </div>
                  <span className="text-[14px] font-extrabold text-text tnum">{data.summary.recheckedCount}</span>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* A147.3 Edit / Add Equipment Drawer */}
      {activeStore && (
        <EditEquipmentDrawer
          open={drawerOpen}
          storeId={activeStore.id}
          storeName={activeStore.name}
          equipment={editingEquipment}
          types={data.equipmentTypes}
          onClose={() => {
            setDrawerOpen(false);
            setEditingEquipment(null);
          }}
          onSaved={handleSaved}
          onRetired={handleRetired}
        />
      )}

      {/* Readings Log Drawer */}
      {logOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]"
            onClick={() => setLogOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
              <div>
                <h2 className="font-display text-[20px] font-extrabold text-text">Readings log</h2>
                <p className="mt-0.5 text-[12px] text-text-muted">Today at {activeStore?.name ?? "this store"}, newest first</p>
              </div>
              <button
                type="button"
                onClick={() => setLogOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-border px-6">
              {log === null && (
                <div className="py-4 space-y-2">
                  <Skeleton className="h-10 w-full rounded-[8px]" />
                  <Skeleton className="h-10 w-full rounded-[8px]" />
                </div>
              )}
              {log?.length === 0 && <p className="py-8 text-center text-[13px] text-text-muted">No readings yet today.</p>}
              {(log ?? []).map((row) => (
                <div key={row.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-bold text-text">{row.equipment}</p>
                    <p className={cn("text-[12px]", row.passed ? "text-text-muted" : "text-error")}>{row.note}</p>
                    <p className="text-[11px] text-text-muted mt-0.5">
                      {row.when}
                      {row.by ? ` · ${row.by}` : ""}
                    </p>
                  </div>
                  <span className={cn("text-[13px] font-extrabold tnum", row.passed ? "text-text" : "text-error")}>{row.value}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
