"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Pencil } from "lucide-react";
import { FormField, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { PhinIcon } from "@/components/icons";
import type { RecipeOptions, RecipeOutletOption } from "@/types/recipes";
import { cn } from "@/lib/utils/cn";
import type { RecipeDietInfo } from "./step-ingredients";
import {
  computeMarginPercent,
  computeSizeCost,
  formatTimeSeconds,
  type NewRecipeDraft,
  type NewRecipeStep,
} from "./types";
import { sizeLabel } from "./types";

interface StepReviewSubmitProps {
  draft: NewRecipeDraft;
  onChange: (updater: (prev: NewRecipeDraft) => NewRecipeDraft) => void;
  onJumpToStep: (step: NewRecipeStep) => void;
  options: RecipeOptions | null;
  /** When ingredient prices were read. */
  pricesAt: Date | null;
  diet: RecipeDietInfo;
}

export interface PlannedSignOff {
  key: string;
  initials: string;
  name: string;
  role: string;
  purpose: string;
  status: "REQUIRED" | "SKIPPED";
}

const initialsOf = (name: string) =>
  name
    .replace(/[^\p{L}\s]/gu, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";

const IST = "Asia/Kolkata";

/**
 * Start choices for the next 20 days, at the earliest opening among the given stores
 * (their saved weekly hours, IST). Days every store is closed are left out. Stores without
 * saved hours start at the beginning of the day.
 */
export function launchDateChoices(stores: RecipeOutletOption[]): Array<{ value: string; label: string }> {
  const out: Array<{ value: string; label: string }> = [];
  const withHours = stores.filter((s) => s.openingHours && Object.keys(s.openingHours).length > 0);
  const now = new Date();
  for (let i = 0; i <= 20; i += 1) {
    const day = new Date(now.getTime() + i * 86_400_000);
    const ymd = day.toLocaleDateString("en-CA", { timeZone: IST });
    const weekday = day.toLocaleDateString("en-GB", { weekday: "long", timeZone: IST });
    const opens = withHours
      .map((s) => s.openingHours?.[weekday])
      .filter((t): t is string => !!t)
      .sort()[0];
    if (withHours.length > 0 && !opens) continue;
    const at = new Date(`${ymd}T${opens ?? "00:00"}:00+05:30`);
    if (at <= now) continue;
    const label = at.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: IST });
    const time = opens ? ` (${at.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: IST }).toLowerCase()})` : "";
    out.push({ value: at.toISOString(), label: `${label}, at opening${time}` });
  }
  return out;
}

/** The stores with the most baristas pilot first. */
export function defaultPilotOutlets(outlets: RecipeOutletOption[], count = 2): string[] {
  return [...outlets]
    .sort((a, b) => (b.baristasCount ?? 0) - (a.baristasCount ?? 0) || a.name.localeCompare(b.name))
    .slice(0, count)
    .map((o) => o.id);
}

export const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** Who submitting asks: the owner, and Finance when a size is under the margin target. */
export function plannedSignOffs(draft: NewRecipeDraft, options: RecipeOptions | null): PlannedSignOff[] {
  const [ownerName = "", ownerRole = ""] = draft.owner.split(" · ").map((s) => s.trim());
  const list: PlannedSignOff[] = [];
  if (ownerName) {
    list.push({
      key: "owner",
      initials: initialsOf(ownerName),
      name: ownerName,
      role: ownerRole,
      purpose: "Taste and method sign-off",
      status: "REQUIRED",
    });
  }
  const finance = options?.financeApprover;
  if (finance && finance.name !== ownerName) {
    const below = draft.sizes
      .filter((s) => s.enabled)
      .filter((s) => computeMarginPercent(s.priceInr, computeSizeCost(draft.ingredientsBySize[s.id] ?? [])) < draft.targetMarginPercent);
    list.push({
      key: "finance",
      initials: finance.initials,
      name: finance.name,
      role: finance.role,
      purpose:
        below.length > 0
          ? `Margin under ${draft.targetMarginPercent}% on ${joinNames(below.map((s) => s.name))}`
          : `Not needed: margin is above ${draft.targetMarginPercent}%`,
      status: below.length > 0 ? "REQUIRED" : "SKIPPED",
    });
  }
  return list;
}

function CheckLine({ ok, title, detail }: { ok: boolean; title: string; detail?: string }) {
  return (
    <div className="flex items-start gap-2.5">
      {ok ? <CheckCircle2 className="h-5 w-5 text-success shrink-0" /> : <AlertTriangle className="h-5 w-5 text-warning shrink-0" />}
      <div className="flex flex-col">
        <span className="text-label-semi text-text">{title}</span>
        {detail && <span className="text-caption text-text-secondary">{detail}</span>}
      </div>
    </div>
  );
}

function RadioCard({
  selected,
  title,
  subtitle,
  onSelect,
  children,
}: {
  selected: boolean;
  title: string;
  subtitle: string;
  onSelect: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-[12px] transition-colors",
        selected ? "border-2 border-primary bg-surface-brand/40" : "border border-border bg-surface hover:bg-background-subtle"
      )}
    >
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={onSelect}
        className={cn("w-full text-left flex items-start gap-3 cursor-pointer", selected ? "px-[15px] py-[13px]" : "px-4 py-3.5")}
      >
        <span
          className={cn(
            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
            selected ? "border-primary" : "border-border-input"
          )}
        >
          {selected && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
        </span>
        <span className="flex flex-col min-w-0">
          <span className="text-label text-text">{title}</span>
          <span className="text-caption text-text-secondary">{subtitle}</span>
        </span>
      </button>
      {selected && children && <div className="px-4 pb-3.5 pl-12">{children}</div>}
    </div>
  );
}

export function StepReviewSubmit({ draft, onChange, onJumpToStep, options, pricesAt, diet }: StepReviewSubmitProps) {
  const [pickingStores, setPickingStores] = React.useState(false);
  const outlets = React.useMemo(() => options?.outlets ?? [], [options]);
  const enabledSizes = draft.sizes.filter((s) => s.enabled);
  const totalMethodSeconds = draft.method.reduce((sum, s) => sum + (s.timeSeconds || 0), 0);
  const launchStores = React.useMemo(
    () => (draft.launchMode === "pilot" ? outlets.filter((o) => draft.launchOutletIds.includes(o.id)) : outlets),
    [draft.launchMode, draft.launchOutletIds, outlets]
  );
  const dateChoices = React.useMemo(() => launchDateChoices(launchStores), [launchStores]);

  // Defaults: the two best-staffed stores pilot, starting a week from now.
  React.useEffect(() => {
    onChange((prev) => {
      const outletIds = prev.launchOutletIds.length > 0 || outlets.length === 0 ? prev.launchOutletIds : defaultPilotOutlets(outlets);
      const start = prev.launchStartAt || dateChoices[Math.min(7, dateChoices.length - 1)]?.value || "";
      if (outletIds === prev.launchOutletIds && start === prev.launchStartAt) return prev;
      return { ...prev, launchOutletIds: outletIds, launchStartAt: start };
    });
  }, [outlets, dateChoices, onChange]);

  const sizeMetrics = enabledSizes.map((s) => {
    const rows = draft.ingredientsBySize[s.id] ?? [];
    const cost = computeSizeCost(rows);
    return { size: s, count: rows.length, cost, margin: computeMarginPercent(s.priceInr, cost) };
  });
  const allCosted = sizeMetrics.length > 0 && sizeMetrics.every((m) => m.count > 0 && m.size.priceInr > 0);
  const below = sizeMetrics.filter((m) => m.margin < draft.targetMarginPercent);
  const allergens = Array.from(
    new Set(enabledSizes.flatMap((s) => (draft.ingredientsBySize[s.id] ?? []).map((r) => r.allergen)).filter(Boolean) as string[])
  );
  const untimed = draft.method.filter((s) => !(s.timeSeconds > 0));
  const servedLabel = [draft.servedHot && "Hot", draft.servedIced && "Iced"].filter(Boolean).join(" · ") || "—";
  const sizesWord =
    sizeMetrics.length === 1 ? sizeMetrics[0].size.name : sizeMetrics.length === 2 ? "Both sizes" : "Every size";
  const pilotStores = outlets.filter((o) => draft.launchOutletIds.includes(o.id));
  const signOffs = plannedSignOffs(draft, options);
  const startChoices =
    draft.launchStartAt && !dateChoices.some((d) => d.value === draft.launchStartAt)
      ? [{ value: draft.launchStartAt, label: new Date(draft.launchStartAt).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + ", at opening" }, ...dateChoices]
      : dateChoices;

  const dietParts = [
    allergens.length > 0 ? allergens.join(", ").toLowerCase() : "no allergens",
    diet.caffeineMg > 0 ? `caffeine about ${diet.caffeineMg} mg` : null,
    diet.isVegan ? "vegan" : diet.isVegetarian ? "veg" : null,
  ].filter(Boolean);

  const toggleStore = (id: string) =>
    onChange((prev) => ({
      ...prev,
      launchOutletIds: prev.launchOutletIds.includes(id)
        ? prev.launchOutletIds.filter((x) => x !== id)
        : [...prev.launchOutletIds, id],
    }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-4 items-start">
      <div className="flex flex-col gap-4 min-w-0">
        <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col sm:flex-row gap-5">
          <div className="h-[168px] w-[168px] rounded-[12px] bg-surface-warm flex items-center justify-center shrink-0 overflow-hidden">
            {draft.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draft.photoUrl} alt={draft.name || "Recipe"} className="h-full w-full object-cover" />
            ) : (
              <PhinIcon size={40} categoryColor />
            )}
          </div>

          <div className="flex-1 flex flex-col gap-3 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-heading-s text-text">{draft.name || "Untitled recipe"}</h2>
                <p className="text-caption text-text-secondary">
                  {[draft.code, draft.category, draft.stationDetail || draft.station].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onJumpToStep(1)}
                className="inline-flex items-center gap-1.5 text-label text-text hover:text-primary shrink-0 cursor-pointer"
              >
                <Pencil className="h-4 w-4" />
                <span>Edit basics</span>
              </button>
            </div>
            <p className="text-body-s text-text-secondary pb-3 border-b border-border">
              {draft.description || "No description for training yet."}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Fact label="Sizes" value={enabledSizes.map((s) => s.name).join(" · ") || "—"} />
              <Fact label="Served" value={servedLabel} />
              <Fact label="Method" value={`${draft.method.length} steps · ${formatTimeSeconds(totalMethodSeconds)}`} />
              <Fact label="Owner" value={draft.owner.split(" · ")[0] || "—"} />
            </div>
          </div>
        </section>

        <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
          <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text">Costing by size</h2>
              <p className="text-caption text-text-secondary">
                {pricesAt
                  ? `Supplier prices as of today, ${pricesAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).toLowerCase()}`
                  : "Supplier prices from inventory"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToStep(2)}
              className="inline-flex items-center gap-1.5 text-label text-text hover:text-primary shrink-0 cursor-pointer"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit ingredients</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse">
              <thead>
                <tr className="h-9 border-y border-border bg-background-subtle text-left">
                  <th className="px-5 text-caption-bold uppercase tracking-wider text-text-secondary">Size</th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-secondary text-right">Ingredients</th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-secondary text-right">Cost / serve</th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-secondary text-right">Menu price</th>
                  <th className="px-5 text-caption-bold uppercase tracking-wider text-text-secondary text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sizeMetrics.map(({ size, count, cost, margin }) => (
                  <tr key={size.id} className="h-12">
                    <td className="px-5 text-label text-text">
                      {sizeLabel(size)}
                    </td>
                    <td className="px-3 text-right text-body-s text-text-secondary tnum">{count}</td>
                    <td className="px-3 text-right text-price-xs text-text tnum">₹{cost.toFixed(2)}</td>
                    <td className="px-3 text-right text-price-xs text-text tnum">{size.priceInr > 0 ? `₹${size.priceInr}` : "—"}</td>
                    <td
                      className={cn(
                        "px-5 text-right text-price-xs tnum",
                        margin >= draft.targetMarginPercent ? "text-success" : "text-warning"
                      )}
                    >
                      {size.priceInr > 0 ? `${margin.toFixed(1)}%` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-3">
          <h2 className="text-heading-s text-text">Checks</h2>
          <div className="flex flex-col gap-2.5">
            <CheckLine
              ok={allCosted && below.length === 0}
              title={
                !allCosted
                  ? `Not every size has ingredients and a menu price yet`
                  : below.length === 0
                    ? `${sizesWord} ${sizeMetrics.length === 1 ? "is" : "are"} costed and above the ${draft.targetMarginPercent}% margin target`
                    : `${joinNames(below.map((m) => m.size.name))} ${below.length === 1 ? "is" : "are"} under the ${draft.targetMarginPercent}% margin target`
              }
              detail={below.length > 0 && allCosted ? "Finance signs off before it goes live." : undefined}
            />
            <CheckLine ok title={`Allergens set: ${dietParts.join(", ")}`} />
            <CheckLine
              ok={draft.method.length > 0 && untimed.length === 0}
              title={
                draft.method.length === 0
                  ? "No method steps yet"
                  : untimed.length > 0
                    ? `${untimed.length} step${untimed.length === 1 ? " has" : "s have"} no time`
                    : `Every step has a time; hands-on ${formatTimeSeconds(totalMethodSeconds)} against a ${formatTimeSeconds(draft.targetMakeSeconds)} target`
              }
            />
            {draft.trainingVideoUrl ? (
              <CheckLine ok title="Training video added" />
            ) : (
              <CheckLine
                ok={false}
                title="No training video"
                detail={
                  draft.baristasConfirmMethod
                    ? "Optional. Baristas will still confirm the written method before their first make."
                    : "Optional."
                }
              />
            )}
          </div>
        </section>
      </div>

      <div className="flex flex-col gap-4">
        <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-3">
          <div>
            <h3 className="text-heading-s text-text">Launch</h3>
            <p className="text-caption text-text-secondary">Where the drink goes live once it is approved.</p>
          </div>
          <div role="radiogroup" aria-label="Launch" className="flex flex-col gap-3">
            <RadioCard
              selected={draft.launchMode === "pilot"}
              title={`Pilot in ${pilotStores.length} store${pilotStores.length === 1 ? "" : "s"} first`}
              subtitle={
                pilotStores.length > 0
                  ? `${joinNames(pilotStores.map((o) => o.name))} for ${draft.launchPilotDays} days, then review`
                  : "Pick the pilot stores"
              }
              onSelect={() => onChange((prev) => ({ ...prev, launchMode: "pilot" }))}
            >
              {pickingStores ? (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {outlets.map((o) => {
                      const on = draft.launchOutletIds.includes(o.id);
                      return (
                        <button
                          key={o.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggleStore(o.id)}
                          className={cn(
                            "h-7 px-2.5 rounded-full text-caption-bold cursor-pointer",
                            on ? "bg-primary text-white" : "bg-surface border border-border-input text-text"
                          )}
                        >
                          {o.name}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <label htmlFor="pilot-days" className="text-caption text-text-secondary">
                      Pilot for
                    </label>
                    <FormSelect
                      id="pilot-days"
                      value={String(draft.launchPilotDays)}
                      onChange={(e) => onChange((prev) => ({ ...prev, launchPilotDays: Number(e.target.value) }))}
                      className="h-8 w-28 text-caption"
                    >
                      {[3, 5, 7, 10, 14, 21, 28].map((d) => (
                        <option key={d} value={d}>
                          {d} days
                        </option>
                      ))}
                    </FormSelect>
                    <button
                      type="button"
                      onClick={() => setPickingStores(false)}
                      disabled={draft.launchOutletIds.length === 0}
                      className="ml-auto text-caption-bold text-primary hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setPickingStores(true)}
                  className="text-caption-bold text-primary hover:underline cursor-pointer"
                >
                  Change stores or days
                </button>
              )}
            </RadioCard>
            <RadioCard
              selected={draft.launchMode === "all"}
              title={`All ${outlets.length} stores`}
              subtitle="Straight onto every menu and KDS"
              onSelect={() => onChange((prev) => ({ ...prev, launchMode: "all" }))}
            />
          </div>
          <FormField
            label="Start"
            htmlFor="launch-start"
            hint={
              draft.launchMode === "pilot"
                ? "The menu item stays hidden in other stores until rollout."
                : "Every store's menu and KDS get it that morning."
            }
          >
            <FormSelect
              id="launch-start"
              value={draft.launchStartAt}
              onChange={(e) => onChange((prev) => ({ ...prev, launchStartAt: e.target.value }))}
              className="h-12"
            >
              {startChoices.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </FormSelect>
          </FormField>
        </section>

        <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-3">
          <div>
            <h3 className="text-heading-s text-text">Approval</h3>
            <p className="text-caption text-text-secondary">Submitting sends the recipe to these people.</p>
          </div>
          <div className="flex flex-col gap-3">
            {signOffs.map((a) => (
              <div key={a.key} className="flex items-center gap-3">
                <span className="h-9 w-9 shrink-0 rounded-full bg-surface-brand text-primary text-caption-bold flex items-center justify-center">
                  {a.initials}
                </span>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-label text-text truncate">{[a.name, a.role].filter(Boolean).join(" · ")}</span>
                  <span className="text-caption text-text-secondary">{a.purpose}</span>
                </div>
                <span
                  className={cn(
                    "shrink-0 inline-flex items-center rounded-full px-2.5 py-1 text-caption-bold",
                    a.status === "REQUIRED" ? "bg-background-subtle text-text" : "bg-success-surface text-success"
                  )}
                >
                  {a.status === "REQUIRED" ? "Required" : "Skipped"}
                </span>
              </div>
            ))}
          </div>
          <FormField label="Note for the approver" htmlFor="approver-note">
            <FormTextarea
              id="approver-note"
              value={draft.approverNote}
              maxLength={2000}
              onChange={(e) => onChange((prev) => ({ ...prev, approverNote: e.target.value }))}
              placeholder="Where you tasted it and anything they should know."
              className="min-h-20"
            />
          </FormField>
        </section>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col min-w-0">
      <span className="text-caption text-text-secondary">{label}</span>
      <span className="text-label text-text truncate">{value}</span>
    </div>
  );
}
