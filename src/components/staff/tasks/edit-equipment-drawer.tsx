"use client";

import * as React from "react";
import { CheckCircle2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  errorText,
  StaffTasksApi,
  type EquipmentPayload,
  type EquipmentType,
  type StoreEquipment,
  type TemperaturePage,
} from "@/lib/api/staff-tasks";

export interface EditEquipmentDrawerProps {
  open: boolean;
  storeId: string;
  storeName: string;
  equipment?: StoreEquipment | null;
  types: TemperaturePage["equipmentTypes"];
  onClose: () => void;
  onSaved: (equipment: StoreEquipment) => void;
  onRetired?: (equipment: StoreEquipment) => void;
}

export function EditEquipmentDrawer({
  open,
  storeId,
  storeName,
  equipment,
  types,
  onClose,
  onSaved,
  onRetired,
}: EditEquipmentDrawerProps) {
  const [name, setName] = React.useState("");
  const [type, setType] = React.useState<EquipmentType>("FRIDGE");
  const [location, setLocation] = React.useState("");
  const [safeMin, setSafeMin] = React.useState("1");
  const [safeMax, setSafeMax] = React.useState("5");
  const [instructions, setInstructions] = React.useState("");
  const [recheck30m, setRecheck30m] = React.useState(true);
  const [tellManager, setTellManager] = React.useState(true);
  const [twiceRaiseFoodSafety, setTwiceRaiseFoodSafety] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setSaving(false);
    if (equipment) {
      setName(equipment.name);
      setType(equipment.type);
      setLocation(equipment.location);
      setSafeMin(equipment.safeMin === null ? "" : String(equipment.safeMin));
      setSafeMax(equipment.safeMax === null ? "" : String(equipment.safeMax));
      setInstructions(equipment.instructions);
      setRecheck30m(equipment.recheck30m);
      setTellManager(equipment.tellManager);
      setTwiceRaiseFoodSafety(equipment.twiceRaiseFoodSafety);
    } else {
      setName("");
      setType("FRIDGE");
      setLocation("");
      setSafeMin("1");
      setSafeMax("5");
      setInstructions("");
      setRecheck30m(true);
      setTellManager(true);
      setTwiceRaiseFoodSafety(true);
    }
  }, [open, equipment]);

  if (!open) return null;

  const cold = ["FRIDGE", "CHILLER", "FREEZER"].includes(type);
  const typeMeta = types.find((t) => t.type === type);

  const handleTypeChange = (nextType: EquipmentType) => {
    setType(nextType);
    if (!equipment) {
      const range = types.find((t) => t.type === nextType);
      setSafeMin(range?.safeMin == null ? "" : String(range.safeMin));
      setSafeMax(range?.safeMax == null ? "" : String(range.safeMax));
    }
  };

  const toNum = (v: string) => (v.trim() === "" ? null : Number(v));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setErrorMsg("Enter the equipment name.");
      return;
    }
    const min = toNum(safeMin);
    const max = toNum(safeMax);
    if (cold && min === null && max === null) {
      setErrorMsg("Set the safe range.");
      return;
    }
    if ((min !== null && Number.isNaN(min)) || (max !== null && Number.isNaN(max))) {
      setErrorMsg("Use numbers for the safe range.");
      return;
    }
    if (min !== null && max !== null && min > max) {
      setErrorMsg("Lowest is above highest.");
      return;
    }
    const payload: EquipmentPayload = {
      name: name.trim(),
      location: location.trim() || null,
      type,
      safeMin: cold ? min : null,
      safeMax: cold ? max : null,
      instructions: instructions.trim() || null,
      recheckAfterMin: cold && recheck30m ? 30 : null,
      tellManager: cold && tellManager,
      raiseIssueAfter: cold && twiceRaiseFoodSafety ? 2 : null,
    };
    setSaving(true);
    setErrorMsg(null);
    try {
      const saved = equipment
        ? await StaffTasksApi.updateEquipment(equipment.id, payload)
        : await StaffTasksApi.createEquipment(storeId, payload);
      onSaved(saved);
    } catch (err) {
      setErrorMsg(errorText(err, "Could not save the equipment."));
      setSaving(false);
    }
  };

  const handleRetire = async () => {
    if (!equipment || !onRetired) return;
    if (!window.confirm(`Retire ${equipment.name}? It leaves every check; its readings stay in the log.`)) return;
    setSaving(true);
    try {
      await StaffTasksApi.retireEquipment(equipment.id);
      onRetired(equipment);
    } catch (err) {
      setErrorMsg(errorText(err, "Could not retire the equipment."));
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
          <div>
            <h2 className="font-display text-[20px] font-extrabold text-text">
              {equipment ? equipment.name : "Add equipment"}
            </h2>
            <p className="mt-0.5 text-[12px] text-text-muted">
              {equipment
                ? `${storeName} · ${equipment.typeLabel.toLowerCase()}${equipment.since ? ` · since ${equipment.since}` : ""}`
                : `${storeName} · checked at every temperature check`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close equipment drawer"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary hover:bg-background-subtle cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {errorMsg && (
              <div className="rounded-[10px] bg-error-surface px-3.5 py-2.5 text-[12px] text-error">
                {errorMsg}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Kitchen fridge"
                className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-[12px] font-bold text-text">Type</label>
                <select
                  value={type}
                  onChange={(e) => handleTypeChange(e.target.value as EquipmentType)}
                  className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-medium text-text outline-none cursor-pointer"
                >
                  {types.map((t) => (
                    <option key={t.type} value={t.type}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-[12px] font-bold text-text">Where</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Kitchen, left wall"
                  className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus"
                />
              </div>
            </div>

            {cold && (
            <div className="space-y-2">
              <label className="block text-[12px] font-bold text-text">Safe range</label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="block text-[11px] font-semibold text-text-muted">Lowest (°C)</span>
                  <input
                    type="number"
                    step="any"
                    value={safeMin}
                    onChange={(e) => setSafeMin(e.target.value)}
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
                  />
                </div>
                <div className="space-y-1">
                  <span className="block text-[11px] font-semibold text-text-muted">Highest (°C)</span>
                  <input
                    type="number"
                    step="any"
                    value={safeMax}
                    onChange={(e) => setSafeMax(e.target.value)}
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
                  />
                </div>
              </div>
              <p className="text-[11px] text-text-muted">
                {typeMeta?.label ?? "Default"} default. Change only if the supplier says so.
              </p>
            </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text">
                {cold ? "Instructions when it\u2019s out of range" : "Notes for staff"}
              </label>
              <textarea
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Check the door seal, move paneer and cream to the milk fridge, and check again in 30 minutes."
                className="w-full rounded-[10px] border border-border-input p-3 text-[13px] text-text outline-none focus:border-focus resize-none"
              />
            </div>

            {cold && (
            <div className="space-y-3 pt-1">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <Checkbox
                  checked={recheck30m}
                  onCheckedChange={(v) => setRecheck30m(Boolean(v))}
                />
                <span className="text-[13px] font-semibold text-text">Check again in 30 min</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <Checkbox
                  checked={tellManager}
                  onCheckedChange={(v) => setTellManager(Boolean(v))}
                />
                <span className="text-[13px] font-semibold text-text">Tell the store manager</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <Checkbox
                  checked={twiceRaiseFoodSafety}
                  onCheckedChange={(v) => setTwiceRaiseFoodSafety(Boolean(v))}
                />
                <span className="text-[13px] font-semibold text-text">
                  Twice in a row: raise a Food safety issue
                </span>
              </label>
            </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center gap-3 border-t border-border px-6 py-4 bg-white">
            {equipment && onRetired ? (
              <Button
                type="button"
                variant="workspace"
                disabled={saving}
                onClick={() => void handleRetire()}
                className="flex-1 h-10 gap-1.5"
              >
                <Trash2 className="h-4 w-4 text-text-muted" />
                <span>Retire</span>
              </Button>
            ) : (
              <Button type="button" variant="workspace" onClick={onClose} className="flex-1 h-10">
                Cancel
              </Button>
            )}
            <Button type="submit" variant="default" disabled={saving} className="flex-1 h-10 gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              <span>{saving ? "Saving…" : "Save"}</span>
            </Button>
          </div>
        </form>
      </aside>
    </div>
  );
}
