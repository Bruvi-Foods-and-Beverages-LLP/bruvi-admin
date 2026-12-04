"use client";

import * as React from "react";
import { AlertTriangle, Loader2, Trash2, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  addDays,
  clock,
  dayLabel,
  dayMonth,
  errorDetail,
  errorMessage,
  StaffManagementApi,
  type RotaCellShift,
  type ShiftCheck,
  type ShiftForm,
  type ShiftRuleProblem,
  type ShiftTemplate,
  type StationKind,
} from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";

/** Add a shift for someone (or nobody: an open shift) on a day, or edit one. */
export type ShiftEditorTarget =
  | { mode: "create"; userId: string | null; date: string }
  | { mode: "edit"; shift: RotaCellShift };

export interface ShiftEditorPerson {
  userId: string;
  name: string;
  roleLabel: string;
}

interface ShiftEditorDrawerProps {
  /** Mount one drawer per target (give it a `key`): the form starts from it. */
  target: ShiftEditorTarget;
  outletId: string;
  storeName: string;
  people: ShiftEditorPerson[];
  templates: ShiftTemplate[];
  /** The store's today; days before it cannot be picked for a repeat. */
  today?: string;
  onClose: () => void;
  /** After a save, delete or cancel: the toast to show. */
  onDone: (message: string) => void;
}

const STATIONS: StationKind[] = ["Bar", "Counter", "Kitchen"];
const OPEN = "__open__";
const CHECK_DELAY_MS = 350;
const FIELD =
  "h-10 w-full rounded-[12px] border border-border-input bg-surface px-3 text-body-s text-text outline-none focus:border-primary disabled:opacity-60";

function initialForm(target: ShiftEditorTarget, people: ShiftEditorPerson[]): ShiftForm {
  if (target.mode === "edit") {
    const s = target.shift;
    return {
      userId: s.userId,
      date: s.date ?? "",
      start: s.start.slice(0, 5),
      end: s.end.slice(0, 5),
      breakMinutes: s.breakMinutes ?? 30,
      station: s.stationKind,
      roleLabel: s.roleLabel ?? "Barista",
      note: s.note,
      templateId: s.templateId,
    };
  }
  const person = people.find((p) => p.userId === target.userId);
  return {
    userId: target.userId,
    date: target.date,
    start: "07:00",
    end: "15:30",
    breakMinutes: 30,
    station: "Bar",
    roleLabel: person?.roleLabel || "Barista",
    note: null,
    templateId: null,
  };
}

/** Monday to Sunday of the week [date] falls in. */
function weekOf(date: string): string[] {
  if (!date) return [];
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay() || 7;
  const monday = addDays(date, 1 - weekday);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function minutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function ShiftEditorDrawer({ target, outletId, storeName, people, templates, today = localToday(), onClose, onDone }: ShiftEditorDrawerProps) {
  const [form, setForm] = React.useState<ShiftForm>(() => initialForm(target, people));
  const [lastCheck, setCheck] = React.useState<ShiftCheck | null>(null);
  const [checking, setChecking] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  /** Warnings the server raised on save that the manager has not confirmed yet. */
  const [pendingWarnings, setPendingWarnings] = React.useState<ShiftRuleProblem[] | null>(null);
  const [removing, setRemoving] = React.useState<"idle" | "ask" | "busy">("idle");
  const [reason, setReason] = React.useState("");
  const checkSeq = React.useRef(0);
  /** Other days of the same week to add this shift on too (new shifts only). */
  const [repeat, setRepeat] = React.useState<string[]>([]);
  /** Days already added from this drawer, so a retry after a warning does not add them twice. */
  const [added, setAdded] = React.useState<string[]>([]);

  const shiftId = target.mode === "edit" ? target.shift.id : undefined;
  const checkable = Boolean(form.date && form.start && form.end && form.start !== form.end);

  // The rules, live, as the form changes (the server checks again on save).
  React.useEffect(() => {
    if (!checkable) return;
    const seq = ++checkSeq.current;
    const timer = setTimeout(() => {
      setChecking(true);
      StaffManagementApi.checkShift(outletId, form, shiftId)
        .then((res) => seq === checkSeq.current && setCheck(res))
        .catch(() => seq === checkSeq.current && setCheck(null))
        .finally(() => seq === checkSeq.current && setChecking(false));
    }, CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [form, checkable, outletId, shiftId]);

  const check = checkable ? lastCheck : null;
  const editing = target.mode === "edit" ? target.shift : null;
  const published = editing?.published ?? false;
  const overnight = form.start && form.end && minutes(form.end) <= minutes(form.start);
  const blocks = check?.blocks ?? [];
  const warnings = pendingWarnings ?? check?.warnings ?? [];
  const sameTimes = form.start === form.end;
  const canSave = !saving && !sameTimes && blocks.length === 0 && Boolean(form.date) && form.roleLabel.trim().length > 0;
  const personName = people.find((p) => p.userId === form.userId)?.name ?? null;
  const weekDays = weekOf(form.date);
  const extraDays = repeat.filter((d) => d !== form.date && weekDays.includes(d) && d >= today);

  const toggleRepeat = (date: string) => {
    setPendingWarnings(null);
    setError(null);
    setRepeat((prev) => (prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date]));
  };

  const set = <K extends keyof ShiftForm>(key: K, value: ShiftForm[K]) => {
    setPendingWarnings(null);
    setError(null);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const applyTemplate = (t: ShiftTemplate) => {
    setPendingWarnings(null);
    setForm((prev) => ({ ...prev, start: t.start, end: t.end, breakMinutes: t.breakMinutes, station: t.station, roleLabel: t.roleLabel, templateId: t.id }));
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    const body: ShiftForm = { ...form, note: form.note?.trim() || null, confirm: warnings.length > 0 };
    if (!editing) {
      await createAll(body);
      setSaving(false);
      return;
    }
    try {
      await StaffManagementApi.updateShift(editing.id, body);
      onDone(published ? "Shift changed · it is live now" : "Shift saved as a draft");
    } catch (e) {
      const { code, details } = errorDetail(e);
      if (code === "NEEDS_CONFIRMATION") {
        setPendingWarnings((details?.warnings as ShiftRuleProblem[]) ?? []);
      } else {
        setError(errorMessage(e, "Could not save the shift."));
      }
    } finally {
      setSaving(false);
    }
  };

  /** Adds the shift on its day and every repeat day; days that need a confirmation wait for "Save anyway". */
  const createAll = async (body: ShiftForm) => {
    const dates = [form.date, ...extraDays].filter((d) => !added.includes(d)).sort();
    const several = dates.length + added.length > 1;
    const ok: string[] = [];
    const toConfirm: ShiftRuleProblem[] = [];
    const failed: string[] = [];
    for (const date of dates) {
      try {
        await StaffManagementApi.createShift(outletId, { ...body, date });
        ok.push(date);
      } catch (e) {
        const { code, details } = errorDetail(e);
        const prefix = several ? `${dayLabel(date)}: ` : "";
        if (code === "NEEDS_CONFIRMATION") {
          for (const w of (details?.warnings as ShiftRuleProblem[]) ?? []) toConfirm.push({ ...w, message: prefix + w.message });
        } else {
          failed.push(prefix + errorMessage(e, "Could not save the shift."));
        }
      }
    }
    const total = added.length + ok.length;
    setAdded((prev) => [...prev, ...ok]);
    if (!toConfirm.length && !failed.length) {
      const what = total > 1 ? `${total} shifts` : "Shift";
      onDone(form.userId ? `${what} added for ${personName ?? "them"} · publish the week to share it` : `${total > 1 ? `${total} open shifts` : "Open shift"} added`);
      return;
    }
    if (toConfirm.length) setPendingWarnings(toConfirm);
    if (failed.length || total) setError([total ? `${total} added.` : "", ...failed].filter(Boolean).join(" "));
  };

  const remove = async () => {
    if (!editing) return;
    setRemoving("busy");
    setError(null);
    try {
      const res = await StaffManagementApi.removeShift(editing.id, published ? reason.trim() : undefined);
      onDone(res.outcome === "cancelled" ? "Shift cancelled" : "Shift deleted");
    } catch (e) {
      setError(errorMessage(e, "Could not remove the shift."));
      setRemoving("ask");
    }
  };

  const statusLabel = !editing
    ? null
    : editing.status === "OPEN"
      ? "Open shift"
      : published
        ? editing.changedAfterPublish
          ? "Published · changed since"
          : "Published"
        : "Draft";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-surface-inverse/45 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shift-editor-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[480px] flex-col justify-between bg-surface shadow-overlay"
      >
        <div className="min-h-0 overflow-y-auto">
          <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-6">
            <div>
              <h2 id="shift-editor-title" className="text-heading-s text-text">
                {editing ? "Edit shift" : "Add a shift"}
              </h2>
              <p className="mt-1 text-body-s text-text-secondary">
                {storeName}
                {statusLabel ? ` · ${statusLabel}` : ""}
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

          <div className="space-y-5 px-6 pb-6 pt-2">
            {templates.length > 0 && (
              <div className="space-y-2">
                <p className="text-label-semi text-text">Start from a template</p>
                <div className="flex flex-wrap gap-2">
                  {templates.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => applyTemplate(t)}
                      className={cn(
                        "cursor-pointer rounded-[12px] border px-3 py-1.5 text-left text-caption transition-colors",
                        form.templateId === t.id ? "border-primary bg-surface-brand text-text" : "border-border bg-surface text-text-secondary hover:border-border-input",
                      )}
                    >
                      <span className="text-caption-bold text-text">{t.name}</span> · {clock(t.start)}–{clock(t.end)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="block space-y-1.5">
              <span className="text-label-semi text-text">Who</span>
              <select
                value={form.userId ?? OPEN}
                onChange={(e) => {
                  const userId = e.target.value === OPEN ? null : e.target.value;
                  set("userId", userId);
                  const role = people.find((p) => p.userId === userId)?.roleLabel;
                  if (role && !form.templateId) set("roleLabel", role);
                }}
                className={FIELD}
              >
                <option value={OPEN}>Nobody yet · open shift</option>
                {people.map((p) => (
                  <option key={p.userId} value={p.userId}>
                    {p.name} · {p.roleLabel}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-3">
              <label className="col-span-3 block space-y-1.5">
                <span className="text-label-semi text-text">Day</span>
                <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} className={FIELD} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-label-semi text-text">Starts</span>
                <input type="time" step={900} value={form.start} onChange={(e) => set("start", e.target.value)} className={cn(FIELD, "tnum")} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-label-semi text-text">Ends</span>
                <input type="time" step={900} value={form.end} onChange={(e) => set("end", e.target.value)} className={cn(FIELD, "tnum")} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-label-semi text-text">Break (min)</span>
                <input
                  type="number"
                  min={0}
                  max={240}
                  step={5}
                  value={form.breakMinutes}
                  onChange={(e) => set("breakMinutes", Math.max(0, Math.min(240, Number(e.target.value) || 0)))}
                  className={cn(FIELD, "tnum")}
                />
              </label>
            </div>
            <p className="-mt-3 text-caption text-text-muted tnum">
              {sameTimes
                ? "Start and end cannot be the same."
                : `${form.date ? dayMonth(form.date) : "—"} · ${clock(form.start)} – ${clock(form.end)}${overnight ? " (next day)" : ""}`}
              {check && !sameTimes ? ` · ${check.hours} h paid` : ""}
              {check && form.userId && !sameTimes ? ` · ${check.weekHours} h that week` : ""}
            </p>

            {!editing && weekDays.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-label-semi text-text">Also on</span>
                <div className="grid grid-cols-7 gap-1.5">
                  {weekDays.map((d) => {
                    const main = d === form.date;
                    const on = main || extraDays.includes(d);
                    const past = d < today;
                    const done = added.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={main || past || done}
                        aria-pressed={on}
                        onClick={() => toggleRepeat(d)}
                        title={main ? "The day above" : past ? "Already over" : done ? "Added" : undefined}
                        className={cn(
                          "h-9 cursor-pointer rounded-[10px] border text-caption-bold transition-colors disabled:cursor-default",
                          on || done ? "border-primary bg-surface-brand text-text" : "border-border bg-surface text-text-secondary hover:border-border-input",
                          past && "opacity-40",
                        )}
                      >
                        {dayLabel(d).split(" ")[0]}
                      </button>
                    );
                  })}
                </div>
                <p className="text-caption text-text-muted">
                  {extraDays.length ? `Adds ${extraDays.length + 1} shifts, the same times each day.` : "Pick more days to add the same shift on each."}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-label-semi text-text">Station</span>
              <div className="grid grid-cols-3 gap-2">
                {STATIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => set("station", s)}
                    className={cn(
                      "h-10 cursor-pointer rounded-[12px] border text-label-semi transition-colors",
                      form.station === s ? "border-primary bg-surface-brand text-text" : "border-border bg-surface text-text-secondary hover:border-border-input",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-label-semi text-text">Role on this shift</span>
              <input value={form.roleLabel} maxLength={64} onChange={(e) => set("roleLabel", e.target.value)} className={FIELD} />
            </label>

            <label className="block space-y-1.5">
              <span className="text-label-semi text-text">Note for the team</span>
              <textarea
                rows={2}
                maxLength={280}
                value={form.note ?? ""}
                onChange={(e) => set("note", e.target.value)}
                placeholder="Optional, e.g. Opens the store and does the bank run"
                className="w-full rounded-[12px] border border-border-input p-3 text-body-s text-text outline-none focus:border-primary"
              />
            </label>

            <div aria-live="polite" className="space-y-2">
              {checking && !check && (
                <p className="flex items-center gap-2 text-caption text-text-secondary">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking the rules…
                </p>
              )}
              {blocks.map((b) => (
                <p key={b.code} className="flex items-start gap-2 rounded-[12px] bg-error-surface px-3 py-2 text-caption text-error">
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {b.message}
                </p>
              ))}
              {warnings.map((w, i) => (
                <p key={`${w.code}-${i}`} className="flex items-start gap-2 rounded-[12px] bg-warning-surface px-3 py-2 text-caption text-warning">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {w.message}
                </p>
              ))}
              {published && editing?.status !== "OPEN" && (
                <p className="text-caption text-text-muted">This shift is published: changes go live as soon as you save.</p>
              )}
              {error && <p className="text-caption text-error">{error}</p>}
            </div>

            {editing && (
              <div className="space-y-2 border-t border-border pt-4">
                {removing === "idle" ? (
                  <button
                    type="button"
                    onClick={() => setRemoving("ask")}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-caption-bold text-error hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {published ? "Cancel this shift" : "Delete this shift"}
                  </button>
                ) : (
                  <div className="space-y-2 rounded-[12px] bg-background-subtle p-3">
                    {published ? (
                      <>
                        <p className="text-caption text-text">They have already seen this shift. Say why it is cancelled.</p>
                        <input
                          value={reason}
                          maxLength={200}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="e.g. Store closed for repairs"
                          className={FIELD}
                        />
                      </>
                    ) : (
                      <p className="text-caption text-text">Delete this shift? Nobody has seen it yet.</p>
                    )}
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="workspace" size="compact" onClick={() => setRemoving("idle")}>
                        Keep it
                      </Button>
                      <Button
                        type="button"
                        variant="default"
                        size="compact"
                        className="bg-error hover:bg-error/90"
                        disabled={removing === "busy" || (published && reason.trim().length < 3)}
                        onClick={() => void remove()}
                      >
                        {removing === "busy" ? "Removing…" : published ? "Cancel shift" : "Delete shift"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-border p-6">
          <Button type="button" variant="workspace" size="default" onClick={onClose} className="h-12">
            Close
          </Button>
          <Button type="button" variant="default" size="default" disabled={!canSave} onClick={() => void save()} className="h-12">
            {saving ? "Saving…" : warnings.length ? "Save anyway" : editing ? "Save changes" : extraDays.length ? `Add ${extraDays.length + 1 - added.length} shifts` : "Add shift"}
          </Button>
        </div>
      </div>
    </div>
  );
}
