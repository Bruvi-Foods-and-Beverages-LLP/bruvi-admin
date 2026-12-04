"use client";

import * as React from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  clock,
  errorMessage,
  StaffManagementApi,
  type ShiftTemplate,
  type ShiftTemplateForm,
  type StationKind,
} from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";

/** Mounted while open. */
interface ShiftTemplatesDrawerProps {
  outletId: string;
  storeName: string;
  templates: ShiftTemplate[];
  canEdit: boolean;
  onClose: () => void;
  /** A template was added, changed or removed: reload them. */
  onChanged: () => void;
}

const STATIONS: StationKind[] = ["Bar", "Counter", "Kitchen"];
const FIELD =
  "h-9 w-full rounded-[10px] border border-border-input bg-surface px-2.5 text-body-s text-text outline-none focus:border-primary disabled:opacity-60";
const BLANK: ShiftTemplateForm = { name: "", start: "07:00", end: "15:30", breakMinutes: 30, station: "Bar", roleLabel: "Barista" };

/** A store's saved shift patterns ("Opening 7:00–15:30 Bar"), used to fill the shift editor. */
export function ShiftTemplatesDrawer({ outletId, storeName, templates, canEdit, onClose, onChanged }: ShiftTemplatesDrawerProps) {
  const [editingId, setEditingId] = React.useState<string | "new" | null>(null);
  const [form, setForm] = React.useState<ShiftTemplateForm>(BLANK);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const startEdit = (t: ShiftTemplate | null) => {
    setError(null);
    setEditingId(t ? t.id : "new");
    setForm(t ? { name: t.name, start: t.start, end: t.end, breakMinutes: t.breakMinutes, station: t.station, roleLabel: t.roleLabel } : BLANK);
  };

  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      setEditingId(null);
      onChanged();
    } catch (e) {
      setError(errorMessage(e, fallback));
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(
      () =>
        editingId === "new"
          ? StaffManagementApi.createShiftTemplate(outletId, { ...form, name: form.name.trim(), roleLabel: form.roleLabel.trim() })
          : StaffManagementApi.updateShiftTemplate(editingId as string, { ...form, name: form.name.trim(), roleLabel: form.roleLabel.trim() }),
      "Could not save the template.",
    );

  const valid = form.name.trim().length > 0 && form.roleLabel.trim().length > 0 && form.start !== form.end;

  const editor = (
    <div className="space-y-3 rounded-[12px] border border-primary bg-surface-brand/40 p-3.5">
      <div className="grid grid-cols-2 gap-2.5">
        <label className="col-span-2 space-y-1">
          <span className="text-caption-bold text-text">Name</span>
          <input value={form.name} maxLength={40} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Opening" className={FIELD} />
        </label>
        <label className="space-y-1">
          <span className="text-caption-bold text-text">Starts</span>
          <input type="time" step={900} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} className={cn(FIELD, "tnum")} />
        </label>
        <label className="space-y-1">
          <span className="text-caption-bold text-text">Ends</span>
          <input type="time" step={900} value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} className={cn(FIELD, "tnum")} />
        </label>
        <label className="space-y-1">
          <span className="text-caption-bold text-text">Break (min)</span>
          <input
            type="number"
            min={0}
            max={240}
            step={5}
            value={form.breakMinutes}
            onChange={(e) => setForm({ ...form, breakMinutes: Math.max(0, Math.min(240, Number(e.target.value) || 0)) })}
            className={cn(FIELD, "tnum")}
          />
        </label>
        <label className="space-y-1">
          <span className="text-caption-bold text-text">Station</span>
          <select value={form.station} onChange={(e) => setForm({ ...form, station: e.target.value as StationKind })} className={FIELD}>
            {STATIONS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="col-span-2 space-y-1">
          <span className="text-caption-bold text-text">Role</span>
          <input value={form.roleLabel} maxLength={64} onChange={(e) => setForm({ ...form, roleLabel: e.target.value })} className={FIELD} />
        </label>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="workspace" size="compact" onClick={() => setEditingId(null)}>
          Cancel
        </Button>
        <Button type="button" variant="default" size="compact" disabled={!valid || busy} onClick={() => void save()}>
          {busy ? "Saving…" : "Save template"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-surface-inverse/45 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shift-templates-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[480px] flex-col bg-surface shadow-overlay"
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-6">
          <div>
            <h2 id="shift-templates-title" className="text-heading-s text-text">
              Shift templates
            </h2>
            <p className="mt-1 text-body-s text-text-secondary">{storeName} · used to fill a shift in one click</p>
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

        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-6 pb-6">
          {templates.length === 0 && editingId !== "new" && <p className="text-body-s text-text-muted">No templates yet.</p>}
          {templates.map((t) =>
            editingId === t.id ? (
              <React.Fragment key={t.id}>{editor}</React.Fragment>
            ) : (
              <div key={t.id} className="flex items-center justify-between gap-3 rounded-[12px] border border-border p-3.5">
                <div className="min-w-0">
                  <p className="text-label-semi text-text">{t.name}</p>
                  <p className="truncate text-caption text-text-secondary tnum">
                    {clock(t.start)}–{clock(t.end)} · {t.breakMinutes} min break · {t.station} · {t.roleLabel}
                  </p>
                </div>
                {canEdit && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button type="button" variant="workspace" size="compact" disabled={busy || editingId !== null} onClick={() => startEdit(t)}>
                      Edit
                    </Button>
                    <button
                      type="button"
                      aria-label={`Remove ${t.name}`}
                      disabled={busy || editingId !== null}
                      onClick={() => void run(() => StaffManagementApi.removeShiftTemplate(t.id), "Could not remove the template.")}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] text-text-muted hover:bg-error-surface hover:text-error disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ),
          )}
          {editingId === "new" && editor}
          {error && <p className="text-caption text-error">{error}</p>}
          {canEdit && editingId === null && (
            <button
              type="button"
              onClick={() => startEdit(null)}
              className="inline-flex cursor-pointer items-center gap-1.5 pt-1 text-caption-bold text-primary hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> Add a template
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
