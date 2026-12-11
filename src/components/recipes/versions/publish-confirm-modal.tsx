"use client";

import * as React from "react";
import { Info } from "lucide-react";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { cn } from "@/lib/utils/cn";
import { Switch } from "@/components/ui/switch";
import type { RecipeLaunchPlan, RecipeOutletOption } from "@/types/recipes";

export interface PublishConfirmPayload {
  /** PILOT: chosen stores for a trial period. NETWORK: live in every store now. */
  target: "PILOT" | "NETWORK";
  outletIds: string[];
  pilotDays: number;
  effectiveFrom: string;
  /** Push the change to the affected stores' baristas on the staff app. */
  notifyBaristas: boolean;
}

export interface PublishConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (payload: PublishConfirmPayload) => void;
  recipeName: string;
  versionLabel: string;
  /** e.g. "v4", or null when this is the recipe's first version. */
  liveVersionLabel: string | null;
  outlets: RecipeOutletOption[];
  changes: Array<{ id: string; label: string; value: string; highlight?: boolean }>;
  /** Launch plan picked when the version was submitted (A030.5); decides pilot vs all stores. */
  launch?: RecipeLaunchPlan | null;
  isPublishing?: boolean;
  errorMessage?: string | null;
}

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/**
 * Publish to pilot confirmation (Figma Frame 474:230835).
 * Lets the approver pick real pilot stores, a start date and the pilot length.
 */
export function PublishConfirmModal(props: PublishConfirmModalProps) {
  // Mount the form only while open, so each opening starts from the submitted launch plan
  // (state initialisers) instead of syncing props into state in an effect.
  if (!props.isOpen) return null;
  return <PublishConfirmForm {...props} />;
}

function PublishConfirmForm({
  onClose,
  onConfirm,
  recipeName,
  versionLabel,
  liveVersionLabel,
  outlets,
  changes,
  launch,
  isPublishing = false,
  errorMessage,
}: PublishConfirmModalProps) {
  const [picked, setSelected] = React.useState<string[]>(() => launch?.outletIds ?? []);
  const [startDate, setStartDate] = React.useState<string>(() => {
    const startAt = launch?.startAt ? launch.startAt.slice(0, 10) : null;
    return startAt && startAt > todayIso() ? startAt : todayIso();
  });
  const [pilotDays, setPilotDays] = React.useState<number>(() => launch?.pilotDays ?? 7);
  const [notifyBaristas, setNotifyBaristas] = React.useState(true);
  // Only stores that are still active count, even if the store list arrives after opening.
  const selected = picked.filter((id) => outlets.some((o) => o.id === id));

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  // Follow the launch picked at submit (A030.5): pilot stores first, or straight to every store.
  const isAll = launch?.mode === "ALL";
  const remaining = Math.max(0, outlets.length - selected.length);
  // The same people the server pushes to: active baristas whose home store is affected.
  const affected = isAll ? outlets : outlets.filter((o) => selected.includes(o.id));
  const baristas = affected.reduce((sum, o) => sum + (o.baristasCount ?? 0), 0);
  const storesLabel = isAll
    ? `all ${outlets.length} stores`
    : affected.length === 1
      ? affected[0]!.name
      : `${affected.length} stores`;
  const canSubmit = !isPublishing && (isAll ? outlets.length > 0 : selected.length > 0 && pilotDays >= 1);

  const handleConfirm = () => {
    const start = new Date(`${startDate}T00:00:00`);
    const effectiveFrom = startDate === todayIso() ? new Date().toISOString() : start.toISOString();
    onConfirm(
      isAll
        ? { target: "NETWORK", outletIds: [], pilotDays, effectiveFrom: new Date().toISOString(), notifyBaristas }
        : { target: "PILOT", outletIds: selected, pilotDays, effectiveFrom, notifyBaristas }
    );
  };


  const title = isAll ? `Publish ${versionLabel} to all ${outlets.length} stores?` : `Publish ${versionLabel} to pilot stores`;
  const subtitle = `${
    isAll
      ? liveVersionLabel
        ? `${versionLabel} goes live everywhere and ${liveVersionLabel} is retired. It stays in the version history.`
        : `${versionLabel} goes live on every menu and KDS straight away.`
      : liveVersionLabel
        ? `${versionLabel} replaces ${liveVersionLabel} in the stores you pick. The other ${remaining} store${remaining === 1 ? "" : "s"} stay on ${liveVersionLabel} until you roll out from Pilot results.`
        : `${versionLabel} starts in the stores you pick. Roll it out to every store from Pilot results.`
  }`;

  return (
    <SlideOverDrawer
      open
      onClose={isPublishing ? () => {} : onClose}
      overline={recipeName}
      title={title}
      subtitle={subtitle}
      widthClassName="max-w-[520px]"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isPublishing}
            className="h-10 px-5 rounded-[12px] border border-border-input bg-surface hover:bg-background-subtle text-text text-label font-bold transition-colors cursor-pointer select-none"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!canSubmit}
            className="h-10 px-5 rounded-[12px] bg-primary hover:bg-primary-pressed text-text-inverse text-label font-bold transition-colors cursor-pointer select-none shadow-2xs inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPublishing
              ? "Publishing…"
              : isAll
                ? `Go live in all ${outlets.length} stores`
                : `Publish to ${selected.length || ""} store${selected.length === 1 ? "" : "s"}`.replace("  ", " ")}
          </button>
        </>
      }
    >
      {changes.length > 0 && (
        <div className="w-full rounded-[16px] bg-background-subtle px-4 py-1 divide-y divide-border">
          {changes.map((c) => (
            <div key={c.id} className="min-h-10 py-2 flex items-center justify-between gap-3">
              <span className="text-body-s text-text-secondary">{c.label}</span>
              <span className={cn("text-body-s font-bold text-right", c.highlight ? "text-success" : "text-text")}>
                {c.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {!isAll && (
      <>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-label text-text font-bold mb-1">Pilot stores</legend>
        {outlets.length === 0 ? (
          <p className="text-caption text-text-secondary">No active stores found.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {outlets.map((o) => {
              const isOn = selected.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={isOn}
                  onClick={() => toggle(o.id)}
                  className={cn(
                    "h-8 px-3 rounded-full border text-caption-bold inline-flex items-center transition-colors cursor-pointer",
                    isOn
                      ? "border-primary bg-surface-brand text-primary"
                      : "border-border bg-surface text-text-secondary hover:text-text"
                  )}
                >
                  {o.name}
                  {o.code ? ` · ${o.code}` : ""}
                </button>
              );
            })}
          </div>
        )}
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-label text-text font-bold">Starts</span>
          <input
            type="date"
            value={startDate}
            min={todayIso()}
            onChange={(e) => setStartDate(e.target.value || todayIso())}
            className="h-10 px-3 rounded-[12px] border border-border-input bg-surface text-body-s text-text"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-label text-text font-bold">Pilot length (days)</span>
          <input
            type="number"
            min={1}
            max={60}
            value={pilotDays}
            onChange={(e) => setPilotDays(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
            className="h-10 px-3 rounded-[12px] border border-border-input bg-surface text-body-s text-text tnum"
          />
        </label>
      </div>

      </>
      )}

      {/* A033: what stores see, then who is told (video frame "Recipe Change Confirmation"). */}
      <div className="w-full rounded-[16px] bg-surface-brand p-3 flex items-start gap-3 border border-border/50">
        <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <span className="flex flex-col gap-0.5">
          <span className="text-caption-bold text-text">KDS and staff app will show the new steps</span>
          <span className="text-caption text-text-secondary leading-relaxed">
            {isAll
              ? `Every store makes ${versionLabel} as soon as you confirm.`
              : `Pilot stores make ${versionLabel} from the start date. Track it, extend it or roll it out from Pilot results.`}
          </span>
        </span>
      </div>

      <div className="flex items-center justify-between gap-4">
        <span className="flex min-w-0 flex-col">
          <span className="text-label text-text font-bold" id="notify-baristas-label">
            Notify baristas
          </span>
          <span className="text-caption text-text-muted">
            {affected.length === 0
              ? "Pick a store to see who is told"
              : baristas === 0
                ? `No baristas are assigned to ${storesLabel} yet`
                : `Push to ${baristas} barista${baristas === 1 ? "" : "s"} at ${storesLabel} now`}
          </span>
        </span>
        <Switch
          checked={notifyBaristas}
          onCheckedChange={setNotifyBaristas}
          disabled={isPublishing}
          aria-label="Notify baristas"
        />
      </div>

      {errorMessage && (
        <p className="text-body-s text-error" role="alert">
          {errorMessage}
        </p>
      )}
    </SlideOverDrawer>
  );
}
