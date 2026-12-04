"use client";

import * as React from "react";
import { Check, Loader2, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";
import {
  StaffChecklistsApi,
  type ChecklistItem,
  type ChecklistItemType,
  type ChecklistRole,
} from "@/lib/api/staff-checklists";

const ITEM_TYPES: Array<{ type: ChecklistItemType; label: string }> = [
  { type: "TICK", label: "Tick" },
  { type: "NUMBER", label: "Number" },
  { type: "CHOICE", label: "Choice" },
  { type: "PHOTO", label: "Photo" },
  { type: "TIME", label: "Time" },
  { type: "SIGN_OFF", label: "Sign-off" },
];

export interface AddChecklistItemDrawerProps {
  open: boolean;
  templateId: string;
  templateTitle: string;
  draftVersion: number;
  sectionId: string;
  sectionTitle: string;
  /** Store roles from the backend, for "Only some roles can tick it". */
  roles: ChecklistRole[];
  editingItem?: ChecklistItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export function AddChecklistItemDrawer({
  open,
  templateId,
  templateTitle,
  draftVersion,
  sectionId,
  sectionTitle,
  roles,
  editingItem,
  onClose,
  onSaved,
}: AddChecklistItemDrawerProps) {
  const [label, setLabel] = React.useState("");
  const [helpText, setHelpText] = React.useState("");
  const [itemType, setItemType] = React.useState<ChecklistItemType>("NUMBER");
  const [unit, setUnit] = React.useState("°C");
  const [minValue, setMinValue] = React.useState("1");
  const [maxValue, setMaxValue] = React.useState("8");
  const [choicesText, setChoicesText] = React.useState("In date, Out of date");
  const [isRequired, setIsRequired] = React.useState(true);
  const [photoRequired, setPhotoRequired] = React.useState(false);
  const [restrictRoles, setRestrictRoles] = React.useState(false);
  const [restrictedRoleIds, setRestrictedRoleIds] = React.useState<string[]>([]);

  const [showInstructions, setShowInstructions] = React.useState(true);
  const [instructions, setInstructions] = React.useState(
    "Move pastries to the kitchen fridge and call Facilities.",
  );
  const [recheck30m, setRecheck30m] = React.useState(true);
  const [tellManager, setTellManager] = React.useState(true);
  const [raiseIssue, setRaiseIssue] = React.useState(false);
  const [blockSubmit, setBlockSubmit] = React.useState(false);

  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (editingItem) {
      setLabel(editingItem.label);
      setHelpText(editingItem.helpText ?? "");
      setItemType(editingItem.itemType);
      setUnit(editingItem.unit ?? "");
      setMinValue(editingItem.minValue !== null ? String(editingItem.minValue) : "");
      setMaxValue(editingItem.maxValue !== null ? String(editingItem.maxValue) : "");
      setChoicesText(editingItem.choices?.join(", ") || "Pass, Fail");
      setIsRequired(editingItem.isRequired);
      setPhotoRequired(editingItem.photoRequired);
      setRestrictRoles((editingItem.restrictedRoleIds ?? []).length > 0);
      setRestrictedRoleIds(editingItem.restrictedRoleIds ?? []);
      setShowInstructions(Boolean(editingItem.failActions?.showInstructions));
      setInstructions(editingItem.failActions?.instructions ?? "");
      setRecheck30m(Boolean(editingItem.failActions?.recheckMinutes));
      setTellManager(Boolean(editingItem.failActions?.tellManager));
      setRaiseIssue(Boolean(editingItem.failActions?.raiseIssue));
      setBlockSubmit(Boolean(editingItem.failActions?.blockSubmit));
    } else {
      setLabel("");
      setHelpText("");
      setItemType("TICK");
      setUnit("°C");
      setMinValue("");
      setMaxValue("");
      setChoicesText("In date, Out of date");
      setIsRequired(true);
      setPhotoRequired(false);
      setRestrictRoles(false);
      setRestrictedRoleIds([]);
      setShowInstructions(false);
      setInstructions("");
      setRecheck30m(false);
      setTellManager(false);
      setRaiseIssue(false);
      setBlockSubmit(false);
    }
  }, [open, editingItem]);

  if (!open) return null;

  const toggleRole = (id: string) => {
    setRestrictedRoleIds((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id],
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (label.trim().length < 1) {
      setErrorMsg("Enter an item label.");
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    try {
      const payload = {
        sectionId,
        label: label.trim(),
        helpText: helpText.trim() || null,
        itemType,
        unit: itemType === "NUMBER" ? unit.trim() || null : null,
        minValue: itemType === "NUMBER" && minValue !== "" ? Number(minValue) : null,
        maxValue: itemType === "NUMBER" && maxValue !== "" ? Number(maxValue) : null,
        choices:
          itemType === "CHOICE"
            ? choicesText
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        isRequired,
        photoRequired,
        restrictedRoleIds: restrictRoles ? restrictedRoleIds : [],
        failActions: {
          showInstructions,
          instructions: showInstructions ? instructions.trim() || null : null,
          recheckMinutes: recheck30m ? 30 : null,
          tellManager,
          raiseIssue,
          blockSubmit,
        },
      };

      if (editingItem) {
        await StaffChecklistsApi.updateItem(templateId, editingItem.id, payload);
      } else {
        await StaffChecklistsApi.addItem(templateId, payload);
      }
      onSaved();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save item.");
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!editingItem) return;
    setBusy(true);
    try {
      await StaffChecklistsApi.deleteItem(templateId, editingItem.id);
      onSaved();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not delete item.");
      setBusy(false);
    }
  };

  const rangeLabel =
    itemType === "NUMBER" && minValue && maxValue
      ? `If the reading is outside ${minValue} – ${maxValue}${unit ? ` ${unit}` : ""}`
      : "If this check fails";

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
              {editingItem ? "Edit item" : "Add an item"}
            </h2>
            <p className="mt-0.5 text-[12px] text-text-muted">
              {templateTitle} · {sectionTitle} · draft v{draftVersion}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close item drawer"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary hover:bg-background-subtle cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {errorMsg && (
              <div className="rounded-[10px] bg-error-surface px-3.5 py-2.5 text-[12px] text-error">
                {errorMsg}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text">Label</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Cold display temperature"
                className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text">Help in the app</label>
              <input
                type="text"
                value={helpText}
                onChange={(e) => setHelpText(e.target.value)}
                placeholder="Probe the middle shelf"
                className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus"
              />
              <p className="text-[11px] text-text-muted">Shown under the label</p>
            </div>

            <div className="space-y-2">
              <label className="block text-[12px] font-bold text-text">Type</label>
              <div className="flex flex-wrap gap-2">
                {ITEM_TYPES.map((t) => {
                  const active = itemType === t.type;
                  return (
                    <button
                      key={t.type}
                      type="button"
                      onClick={() => setItemType(t.type)}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors cursor-pointer",
                        active
                          ? "border-surface-inverse bg-surface-inverse text-white"
                          : "border-border-input bg-white text-text hover:bg-background-subtle",
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {itemType === "NUMBER" && (
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Unit</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="°C"
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Lowest</label>
                  <input
                    type="number"
                    step="any"
                    value={minValue}
                    onChange={(e) => setMinValue(e.target.value)}
                    placeholder="1"
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Highest</label>
                  <input
                    type="number"
                    step="any"
                    value={maxValue}
                    onChange={(e) => setMaxValue(e.target.value)}
                    placeholder="8"
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
                  />
                </div>
              </div>
            )}

            {itemType === "CHOICE" && (
              <div className="space-y-1.5">
                <label className="block text-[12px] font-bold text-text">
                  Options (comma-separated)
                </label>
                <input
                  type="text"
                  value={choicesText}
                  onChange={(e) => setChoicesText(e.target.value)}
                  placeholder="In date, Out of date"
                  className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus"
                />
              </div>
            )}

            <div className="space-y-3.5 pt-1">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold text-text">Required</p>
                  <p className="text-[11px] text-text-muted">Can&apos;t submit without it</p>
                </div>
                <Switch checked={isRequired} onCheckedChange={setIsRequired} />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-[13px] font-bold text-text">Photo required</p>
                <Switch checked={photoRequired} onCheckedChange={setPhotoRequired} />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] font-bold text-text">Only some roles can tick it</p>
                  <Switch checked={restrictRoles} onCheckedChange={setRestrictRoles} />
                </div>
                {restrictRoles && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {roles.map((r) => {
                      const active = restrictedRoleIds.includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => toggleRole(r.id)}
                          className={cn(
                            "h-7 rounded-full border px-3 text-[11px] font-bold cursor-pointer",
                            active
                              ? "border-surface-inverse bg-surface-inverse text-white"
                              : "border-border-input bg-white text-text",
                          )}
                        >
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Fail actions */}
            <div className="space-y-3 pt-2 border-t border-border">
              <p className="text-[12px] font-bold text-text">{rangeLabel}</p>

              <div className="space-y-2.5">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={showInstructions}
                    onCheckedChange={(v) => setShowInstructions(Boolean(v))}
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <span className="block text-[13px] font-semibold text-text">
                      Show instructions
                    </span>
                    {showInstructions ? (
                      <input
                        type="text"
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        placeholder="Move pastries to the kitchen fridge and call Facilities."
                        className="mt-1.5 h-9 w-full rounded-[8px] border border-border-input px-2.5 text-[12px] text-text outline-none focus:border-focus"
                      />
                    ) : (
                      <span className="block text-[11px] text-text-muted">
                        Guided steps shown to staff on failure
                      </span>
                    )}
                  </div>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={recheck30m}
                    onCheckedChange={(v) => setRecheck30m(Boolean(v))}
                  />
                  <span className="text-[13px] font-semibold text-text">Check again in 30 min</span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={tellManager}
                    onCheckedChange={(v) => setTellManager(Boolean(v))}
                    className="mt-0.5"
                  />
                  <div>
                    <span className="block text-[13px] font-semibold text-text">
                      Tell the store manager
                    </span>
                    <span className="block text-[11px] text-text-muted">
                      Push to the manager on shift
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={raiseIssue}
                    onCheckedChange={(v) => setRaiseIssue(Boolean(v))}
                    className="mt-0.5"
                  />
                  <div>
                    <span className="block text-[13px] font-semibold text-text">Raise an issue</span>
                    <span className="block text-[11px] text-text-muted">Food safety · urgent</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={blockSubmit}
                    onCheckedChange={(v) => setBlockSubmit(Boolean(v))}
                  />
                  <span className="text-[13px] font-semibold text-text">
                    Block submit until it passes
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center gap-3 border-t border-border px-6 py-4 bg-white">
            {editingItem && (
              <Button
                type="button"
                variant="workspace"
                onClick={() => void handleDelete()}
                disabled={busy}
                className="h-10 px-3 text-error hover:text-error"
                aria-label="Delete item"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
            <Button
              type="button"
              variant="workspace"
              onClick={onClose}
              disabled={busy}
              className="flex-1 h-10"
            >
              Cancel
            </Button>
            <Button type="submit" variant="default" disabled={busy} className="flex-1 h-10 gap-1.5">
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : !editingItem ? (
                <Plus className="h-4 w-4" />
              ) : null}
              <span>{editingItem ? "Save changes" : `Add to ${sectionTitle}`}</span>
            </Button>
          </div>
        </form>
      </aside>
    </div>
  );
}
