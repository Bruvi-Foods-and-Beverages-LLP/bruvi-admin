"use client";

import * as React from "react";
import { Archive, Check, Pause, Play, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";
import {
  clock12,
  errorText,
  StaffTasksApi,
  type TaskAnchor,
  type TaskDay,
  type TaskOption,
  type TaskRule,
  type TaskRulePayload,
  type TaskRuleType,
  type TaskStoreOption,
} from "@/lib/api/staff-tasks";

const TASK_TYPES: Array<{ type: TaskRuleType; label: string }> = [
  { type: "CUSTOM", label: "Custom" },
  { type: "STOCK_COUNT", label: "Stock count" },
  { type: "TEMPERATURE", label: "Temperature" },
  { type: "LAB_PRACTICE", label: "LAB practice" },
];

const DAYS: Array<{ id: TaskDay; label: string }> = [
  { id: "MON", label: "Mon" },
  { id: "TUE", label: "Tue" },
  { id: "WED", label: "Wed" },
  { id: "THU", label: "Thu" },
  { id: "FRI", label: "Fri" },
  { id: "SAT", label: "Sat" },
  { id: "SUN", label: "Sun" },
];

const ANCHORS: Array<{ id: TaskAnchor; label: string }> = [
  { id: "TIME", label: "At a time" },
  { id: "STORE_CLOSE", label: "By closing" },
  { id: "ANY_SHIFT", label: "Any time in the day" },
];

const chip = (active: boolean) =>
  cn(
    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors cursor-pointer",
    active
      ? "border-surface-inverse bg-surface-inverse text-white"
      : "border-border-input bg-white text-text hover:bg-background-subtle",
  );

const input =
  "h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] text-text outline-none focus:border-focus";

export interface NewTaskDrawerProps {
  open: boolean;
  editingTask?: TaskRule | null;
  stores: TaskStoreOption[];
  roles: TaskOption[];
  onClose: () => void;
  onSaved: (task: TaskRule, created: boolean) => void;
  onStatus?: (task: TaskRule, action: "pause" | "resume" | "archive") => void;
}

function tomorrow(): string {
  const d = new Date(Date.now() + 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function NewTaskDrawer({ open, editingTask, stores, roles, onClose, onSaved, onStatus }: NewTaskDrawerProps) {
  const [title, setTitle] = React.useState("");
  const [type, setType] = React.useState<TaskRuleType>("CUSTOM");
  const [scheduleMode, setScheduleMode] = React.useState<"ONCE" | "REPEATS">("ONCE");
  const [onceDate, setOnceDate] = React.useState("");
  const [days, setDays] = React.useState<TaskDay[]>([]);
  const [anchor, setAnchor] = React.useState<TaskAnchor>("TIME");
  const [times, setTimes] = React.useState<string[]>(["06:30"]);
  const [lateAfterMin, setLateAfterMin] = React.useState(15);
  const [allStores, setAllStores] = React.useState(true);
  const [storeIds, setStoreIds] = React.useState<string[]>([]);
  const [roleIds, setRoleIds] = React.useState<string[]>(["shift_lead"]);
  const [photoWhenDone, setPhotoWhenDone] = React.useState(true);
  const [instructions, setInstructions] = React.useState("");
  const [countItems, setCountItems] = React.useState("");
  const [targetCount, setTargetCount] = React.useState(1);
  const [saving, setSaving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setSaving(false);
    const t = editingTask;
    setTitle(t?.title ?? "");
    setType(t?.type ?? "CUSTOM");
    setScheduleMode(t?.scheduleMode ?? "ONCE");
    setOnceDate(t?.onceDate ?? tomorrow());
    setDays(t && t.daysOfWeek.length < 7 ? t.daysOfWeek : []);
    setAnchor(t?.anchor ?? "TIME");
    setTimes(t?.times.length ? t.times : ["06:30"]);
    setLateAfterMin(t?.lateAfterMin ?? 15);
    setAllStores((t?.storeScope ?? "ALL") === "ALL");
    setStoreIds(t?.storeIds ?? []);
    setRoleIds(t?.roles.length ? t.roles : ["shift_lead"]);
    setPhotoWhenDone(t?.photoWhenDone ?? true);
    setInstructions(t?.instructions ?? "");
    setCountItems((t?.countItems ?? []).join("\n"));
    setTargetCount(t?.targetCount ?? 1);
  }, [open, editingTask]);

  if (!open) return null;

  const toggle = <T,>(list: T[], value: T, keepOne = false): T[] =>
    list.includes(value) ? (keepOne && list.length === 1 ? list : list.filter((v) => v !== value)) : [...list, value];

  const setTime = (i: number, value: string) => setTimes((prev) => prev.map((t, j) => (j === i ? value : t)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) return setErrorMsg("Enter a task name.");
    if (scheduleMode === "ONCE" && !onceDate) return setErrorMsg("Pick the day.");
    const cleanTimes = [...new Set(times.filter(Boolean))].sort();
    if (anchor === "TIME" && !cleanTimes.length) return setErrorMsg("Add a due time.");
    if (!allStores && !storeIds.length) return setErrorMsg("Pick at least one store.");
    const items = countItems
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (type === "STOCK_COUNT" && !items.length) return setErrorMsg("Add the items to count, one per line.");

    const payload: TaskRulePayload = {
      title: title.trim(),
      type,
      scheduleMode,
      onceDate: scheduleMode === "ONCE" ? onceDate : null,
      daysOfWeek: scheduleMode === "REPEATS" ? (days.length ? days : DAYS.map((d) => d.id)) : undefined,
      times: anchor === "TIME" ? cleanTimes : [],
      anchor,
      lateAfterMin,
      storeScope: allStores ? "ALL" : "CUSTOM",
      storeIds: allStores ? [] : storeIds,
      roleIds,
      photoRequired: photoWhenDone,
      instructions: instructions.trim() || null,
      countItems: type === "STOCK_COUNT" ? items : undefined,
      targetCount: type === "LAB_PRACTICE" ? targetCount : undefined,
    };
    setSaving(true);
    setErrorMsg(null);
    try {
      const saved = editingTask
        ? await StaffTasksApi.updateRule(editingTask.id, payload)
        : await StaffTasksApi.createRule(payload);
      onSaved(saved, !editingTask);
    } catch (err) {
      setErrorMsg(errorText(err, "Could not save the task."));
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-task-title"
        className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
          <div>
            <h2 id="new-task-title" className="font-display text-[20px] font-extrabold text-text">
              {editingTask ? "Edit task" : "New task"}
            </h2>
            <p className="mt-0.5 text-[13px] text-text-muted">Shows in Today&apos;s tasks in the staff app</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task drawer"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary hover:bg-background-subtle cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {errorMsg && (
              <div className="rounded-[10px] bg-error-surface px-3.5 py-2.5 text-[12px] text-error">{errorMsg}</div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="task-title" className="block text-[12px] font-bold text-text">
                Task
              </label>
              <input
                id="task-title"
                type="text"
                value={title}
                maxLength={160}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Put up the Diwali gift card standee"
                className={input}
              />
            </div>

            <div className="space-y-2">
              <span className="block text-[12px] font-bold text-text">Type</span>
              <div className="flex flex-wrap gap-2">
                {TASK_TYPES.map((t) => (
                  <button
                    key={t.type}
                    type="button"
                    disabled={!!editingTask && editingTask.type !== t.type}
                    onClick={() => setType(t.type)}
                    className={cn(chip(type === t.type), "disabled:opacity-40 disabled:cursor-not-allowed")}
                  >
                    {type === t.type && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
              {type === "TEMPERATURE" && (
                <p className="text-[11px] text-text-muted">
                  One temperature rule covers every store. Its equipment is set in Temperature checks.
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <span className="block text-[12px] font-bold text-text">When</span>
              <div className="flex flex-wrap gap-2">
                {(["ONCE", "REPEATS"] as const).map((mode) => (
                  <button key={mode} type="button" onClick={() => setScheduleMode(mode)} className={chip(scheduleMode === mode)}>
                    {scheduleMode === mode && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    <span>{mode === "ONCE" ? "Once" : "Repeats"}</span>
                  </button>
                ))}
              </div>

              {scheduleMode === "ONCE" ? (
                <div className="space-y-1.5 pt-1">
                  <label htmlFor="task-day" className="block text-[12px] font-bold text-text">
                    Day
                  </label>
                  <input id="task-day" type="date" value={onceDate} onChange={(e) => setOnceDate(e.target.value)} className={cn(input, "tnum")} />
                </div>
              ) : (
                <div className="space-y-1.5 pt-1">
                  <span className="block text-[12px] font-bold text-text">Days</span>
                  <div className="flex flex-wrap gap-1.5">
                    {DAYS.map((d) => {
                      const active = days.length === 0 || days.includes(d.id);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() =>
                            setDays((prev) => toggle(prev.length ? prev : DAYS.map((x) => x.id), d.id, true))
                          }
                          className={cn(chip(active), "px-3")}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-text-muted">{days.length === 0 || days.length === 7 ? "Every day" : `${days.length} days a week`}</p>
                </div>
              )}

              <div className="space-y-1.5 pt-1">
                <span className="block text-[12px] font-bold text-text">Due by</span>
                <div className="flex flex-wrap gap-2">
                  {ANCHORS.map((a) => (
                    <button key={a.id} type="button" onClick={() => setAnchor(a.id)} className={chip(anchor === a.id)}>
                      {a.label}
                    </button>
                  ))}
                </div>
                {anchor === "TIME" && (
                  <div className="space-y-2 pt-1">
                    {times.map((t, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input
                          type="time"
                          aria-label={`Due time ${i + 1}`}
                          value={t}
                          onChange={(e) => setTime(i, e.target.value)}
                          className={cn(input, "tnum")}
                        />
                        {times.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Remove ${clock12(t)}`}
                            onClick={() => setTimes((prev) => prev.filter((_, j) => j !== i))}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-border text-text-secondary hover:bg-background-subtle cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                    {scheduleMode === "REPEATS" && times.length < 12 && (
                      <button
                        type="button"
                        onClick={() => setTimes((prev) => [...prev, ""])}
                        className="inline-flex items-center gap-1 text-[12px] font-bold text-text-secondary hover:text-text cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add a time
                      </button>
                    )}
                  </div>
                )}
                {anchor === "STORE_CLOSE" && <p className="text-[11px] text-text-muted">Due when each store closes.</p>}
                {anchor === "ANY_SHIFT" && <p className="text-[11px] text-text-muted">Open all day; due when the store closes.</p>}
              </div>

              <div className="space-y-1.5 pt-1">
                <label htmlFor="task-late" className="block text-[12px] font-bold text-text">
                  Late after (minutes)
                </label>
                <input
                  id="task-late"
                  type="number"
                  min={0}
                  max={240}
                  value={lateAfterMin}
                  onChange={(e) => setLateAfterMin(Math.max(0, Math.min(240, Number(e.target.value) || 0)))}
                  className={cn(input, "tnum")}
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-[12px] font-bold text-text">Stores</span>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setAllStores(true)} className={chip(allStores)}>
                  {allStores && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  <span>All {stores.length} stores</span>
                </button>
                <button type="button" onClick={() => setAllStores(false)} className={chip(!allStores)}>
                  {!allStores && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  <span>Pick stores</span>
                </button>
              </div>
              {!allStores && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {stores.map((s) => (
                    <button key={s.id} type="button" onClick={() => setStoreIds((prev) => toggle(prev, s.id))} className={chip(storeIds.includes(s.id))}>
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <span className="block text-[12px] font-bold text-text">Who</span>
              <div className="flex flex-wrap gap-2">
                {roles.map((r) => {
                  const active = roleIds.includes(r.id);
                  return (
                    <button key={r.id} type="button" onClick={() => setRoleIds((prev) => toggle(prev, r.id, true))} className={chip(active)}>
                      {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      <span>{r.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {type === "STOCK_COUNT" && (
              <div className="space-y-1.5">
                <label htmlFor="task-items" className="block text-[12px] font-bold text-text">
                  Items to count
                </label>
                <textarea
                  id="task-items"
                  rows={5}
                  value={countItems}
                  onChange={(e) => setCountItems(e.target.value)}
                  placeholder={"Whole milk (1 L)\nOat milk (1 L)\nEspresso beans (1 kg)"}
                  className="w-full rounded-[10px] border border-border-input p-3 text-[13px] text-text outline-none focus:border-focus resize-none"
                />
                <p className="text-[11px] text-text-muted">One per line</p>
              </div>
            )}

            {type === "LAB_PRACTICE" && (
              <div className="space-y-1.5">
                <label htmlFor="task-target" className="block text-[12px] font-bold text-text">
                  Practice goes per shift
                </label>
                <input
                  id="task-target"
                  type="number"
                  min={1}
                  max={20}
                  value={targetCount}
                  onChange={(e) => setTargetCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                  className={cn(input, "tnum")}
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-[13px] font-bold text-text">Photo when done</span>
              <Switch checked={photoWhenDone} onCheckedChange={setPhotoWhenDone} aria-label="Photo when done" />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-instructions" className="block text-[12px] font-bold text-text">
                Instructions
              </label>
              <textarea
                id="task-instructions"
                rows={3}
                maxLength={1000}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Stand it next to the POS, facing the door. Gift cards in the holder below."
                className="w-full rounded-[10px] border border-border-input p-3 text-[13px] text-text outline-none focus:border-focus resize-none"
              />
            </div>

            {editingTask && onStatus && (
              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                {editingTask.status === "PAUSED" ? (
                  <Button type="button" variant="workspace" size="compact" onClick={() => onStatus(editingTask, "resume")} className="gap-1.5">
                    <Play className="h-3.5 w-3.5" /> Resume
                  </Button>
                ) : (
                  <Button type="button" variant="workspace" size="compact" onClick={() => onStatus(editingTask, "pause")} className="gap-1.5">
                    <Pause className="h-3.5 w-3.5" /> Pause
                  </Button>
                )}
                <Button
                  type="button"
                  variant="workspace"
                  size="compact"
                  onClick={() => {
                    if (window.confirm(`Archive "${editingTask.title}"? It stops showing in the staff app.`)) onStatus(editingTask, "archive");
                  }}
                  className="gap-1.5 text-error"
                >
                  <Archive className="h-3.5 w-3.5" /> Archive
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 border-t border-border px-6 py-4 bg-white">
            <Button type="button" variant="workspace" onClick={onClose} className="flex-1 h-10">
              Cancel
            </Button>
            <Button type="submit" variant="default" disabled={saving} className="flex-1 h-10 gap-1.5">
              {!editingTask && <Plus className="h-4 w-4" />}
              <span>{saving ? "Saving…" : editingTask ? "Save changes" : "Create task"}</span>
            </Button>
          </div>
        </form>
      </aside>
    </div>
  );
}
