"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhinIcon } from "@/components/icons";
import type { RecipeOptions } from "@/types/recipes";
import { cn } from "@/lib/utils/cn";
import { joinNames, type PlannedSignOff } from "./step-review-submit";
import { computeMarginPercent, computeSizeCost, formatTimeSeconds, parseVolumeMl, type NewRecipeDraft } from "./types";

interface RecipeSubmittedViewProps {
  draft: NewRecipeDraft;
  submittedAt: Date;
  submittedBy: string;
  /** Who the recipe went to, as saved. */
  signOffs: PlannedSignOff[];
  options: RecipeOptions | null;
  /** A live recipe the pilot is judged against (the copied one, or the category's best). */
  comparisonName: string | null;
  onWithdraw: () => void;
  onOpenDraft: () => void;
  isWithdrawing?: boolean;
}

const TZ = "Asia/Kolkata";

function dayLabel(d: Date) {
  const key = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: TZ });
  const now = new Date();
  if (key(d) === key(now)) return "Today";
  if (key(d) === key(new Date(now.getTime() - 86_400_000))) return "Yesterday";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: TZ });
}

const timeOf = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: TZ }).toLowerCase();
const stamp = (iso: string | null | undefined) => (iso ? `${dayLabel(new Date(iso))}, ${timeOf(new Date(iso))}` : null);

export function RecipeSubmittedView({
  draft,
  submittedAt,
  submittedBy,
  signOffs,
  options,
  comparisonName,
  onWithdraw,
  onOpenDraft,
  isWithdrawing = false,
}: RecipeSubmittedViewProps) {
  const displayName = draft.name.split(" · ")[0].trim() || "Untitled recipe";
  const outlets = options?.outlets ?? [];
  const enabledSizes = draft.sizes.filter((s) => s.enabled);
  const required = signOffs.filter((s) => s.status === "REQUIRED");
  const reviewers = required.length > 0 ? required : signOffs.slice(0, 1);
  const reviewerNames = joinNames(reviewers.map((r) => r.name));
  const totalSeconds = draft.method.reduce((sum, s) => sum + (s.timeSeconds || 0), 0);
  const pilotStores = outlets.filter((o) => draft.launchOutletIds.includes(o.id));
  const baristas = pilotStores.reduce((sum, o) => sum + (o.baristasCount ?? 0), 0);
  const startLabel = draft.launchStartAt
    ? new Date(draft.launchStartAt).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: TZ })
    : "the start date";
  const allRows = enabledSizes.flatMap((s) => draft.ingredientsBySize[s.id] ?? []);
  const uniqueIngredients = new Set(allRows.map((r) => r.ingredientId ?? r.name));
  const prepCount = new Set(allRows.filter((r) => r.isPrep).map((r) => r.ingredientId ?? r.name)).size;
  const allergens = Array.from(new Set(allRows.map((r) => r.allergen).filter(Boolean) as string[]));
  const margins = [...enabledSizes]
    .sort((a, b) => parseVolumeMl(b.volumeLabel) - parseVolumeMl(a.volumeLabel))
    .map((s) => ({
      size: s,
      margin: computeMarginPercent(s.priceInr, computeSizeCost(draft.ingredientsBySize[s.id] ?? [])),
    }));

  const nextSteps: Array<{ title: string; detail: string; badge?: string }> = [
    {
      title: `${reviewerNames} review${reviewers.length === 1 ? "s" : ""} ${required.length > 1 ? "taste, method and margin" : "taste and method"}`,
      detail: "Usually within a working day. Sent back with notes if anything needs changing.",
      badge: "In review",
    },
  ];
  if (draft.launchMode === "pilot") {
    nextSteps.push(
      {
        title: `Pilot at ${joinNames(pilotStores.map((o) => o.name)) || "the pilot stores"}`,
        detail: `From ${startLabel}. The drink appears on ${pilotStores.length === 2 ? "both menus" : pilotStores.length === 1 ? "its menu" : "their menus"}, the KDS gets the steps${
          draft.baristasConfirmMethod && baristas > 0 ? ` and ${baristas} barista${baristas === 1 ? "" : "s"} confirm the method` : ""
        }.`,
      },
      {
        title: `Review after ${draft.launchPilotDays} days`,
        detail: `Customer rating, make time and sales${comparisonName ? ` against ${comparisonName}` : ""} decide whether it goes wider.`,
      },
      {
        title: `All ${outlets.length} stores`,
        detail: "Rolled out from this recipe page with one more approval.",
      }
    );
  } else {
    nextSteps.push({
      title: `Live in all ${outlets.length} stores`,
      detail: `From ${startLabel}. Every menu and KDS gets it${draft.baristasConfirmMethod ? "; baristas confirm the method before their first make" : ""}.`,
    });
  }

  const startedFrom =
    draft.startFrom === "blank"
      ? "a blank recipe"
      : draft.startFrom === "lab"
        ? `BRUVI LAB batch ${draft.startFromLabel || ""}`.trim()
        : draft.startFromLabel || "an existing recipe";

  const activity = [
    {
      title: `Submitted for approval by ${submittedBy}`,
      detail: [stamp(submittedAt.toISOString()), draft.approverNote.trim() ? `note: “${truncate(draft.approverNote.trim(), 40)}”` : null]
        .filter(Boolean)
        .join(" · "),
    },
    draft.method.length > 0 && {
      title: `Method written: ${draft.method.length} step${draft.method.length === 1 ? "" : "s"}, ${formatTimeSeconds(totalSeconds)} hands-on`,
      detail: stamp(draft.activity.methodAt) ?? "",
    },
    allRows.length > 0 && {
      title: `Ingredients added for ${joinNames(enabledSizes.map((s) => s.name))}`,
      detail: [
        stamp(draft.activity.ingredientsAt),
        `${uniqueIngredients.size} ingredient${uniqueIngredients.size === 1 ? "" : "s"}`,
        prepCount > 0 ? `${prepCount} prep recipe${prepCount === 1 ? "" : "s"}` : null,
      ]
        .filter(Boolean)
        .join(" · ")
        .replace(/ · (\d+ prep)/, ", $1"),
    },
    { title: `Draft started from ${startedFrom}`, detail: stamp(draft.activity.startedAt) ?? "" },
  ].filter(Boolean) as Array<{ title: string; detail: string }>;

  return (
    <div className="w-full flex flex-col gap-6 pb-14">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1 min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-body-s text-text-secondary">
            <Link href="/recipes" className="hover:text-text transition-colors">
              Recipes
            </Link>
            <span aria-hidden>/</span>
            <span>{displayName}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s text-text truncate">{displayName}</h1>
            <span className="inline-flex items-center rounded-full bg-warning-surface px-2.5 py-1 text-caption-bold text-warning">
              v1 · Awaiting approval
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button type="button" variant="workspace" onClick={onWithdraw} disabled={isWithdrawing}>
            {isWithdrawing ? "Withdrawing…" : "Withdraw"}
          </Button>
          <Button type="button" variant="default" onClick={onOpenDraft} className="gap-1.5">
            <Pencil className="h-4 w-4" />
            <span>Open draft</span>
          </Button>
        </div>
      </header>

      <div className="rounded-[16px] bg-success-surface px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-success shrink-0" />
          <div className="flex flex-col">
            <span className="text-label text-text">Sent to {reviewerNames} for approval</span>
            <span className="text-caption text-text-secondary">
              {submittedAt.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: TZ })},{" "}
              {timeOf(submittedAt)}. Nothing changes on any menu or KDS until it is approved.
            </span>
          </div>
        </div>
        <Link href="/recipes" className="inline-flex items-center gap-2 text-label text-text hover:text-primary shrink-0 px-2">
          <ArrowRight className="h-4 w-4" />
          <span>View recipes</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-4 items-start">
        <div className="flex flex-col gap-4 min-w-0">
          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-4">
            <div>
              <h2 className="text-heading-s text-text">What happens next</h2>
              <p className="text-caption text-text-secondary">You get a notification at each step.</p>
            </div>
            <ol className="flex flex-col">
              {nextSteps.map((st, i) => {
                const first = i === 0;
                const last = i === nextSteps.length - 1;
                return (
                  <li key={st.title} className="relative flex gap-3 pb-5 last:pb-0">
                    {!last && <span aria-hidden className="absolute left-3 top-7 bottom-1 w-px bg-border" />}
                    <span
                      className={cn(
                        "relative z-10 h-6 w-6 shrink-0 rounded-full flex items-center justify-center text-caption-bold tnum",
                        first ? "bg-primary text-white" : "border border-border-input bg-surface text-text"
                      )}
                    >
                      {i + 1}
                    </span>
                    <div className="flex-1 flex items-start justify-between gap-3 min-w-0">
                      <div className="flex flex-col">
                        <span className={cn("text-label", first ? "text-text" : "text-text")}>{st.title}</span>
                        <span className="text-caption text-text-secondary">{st.detail}</span>
                      </div>
                      {st.badge && (
                        <span className="shrink-0 inline-flex items-center rounded-full bg-warning-surface px-2.5 py-1 text-caption-bold text-warning">
                          {st.badge}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-4">
            <h2 className="text-heading-s text-text">Activity</h2>
            <ol className="flex flex-col">
              {activity.map((a, i) => (
                <li key={a.title} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < activity.length - 1 && <span aria-hidden className="absolute left-3 top-7 bottom-1 w-px bg-border" />}
                  <span className="relative z-10 h-6 w-6 shrink-0 rounded-full bg-success text-white flex items-center justify-center">
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                  <div className="flex flex-col">
                    <span className="text-label text-text">{a.title}</span>
                    {a.detail && <span className="text-caption text-text-secondary">{a.detail}</span>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <div className="h-60 rounded-[16px] overflow-hidden bg-surface-warm border border-border flex items-center justify-center">
            {draft.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draft.photoUrl} alt={displayName} className="h-full w-full object-cover" />
            ) : (
              <PhinIcon size={48} categoryColor />
            )}
          </div>

          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-1">
            <h2 className="text-heading-s text-text pb-2">At a glance</h2>
            <dl className="flex flex-col divide-y divide-border">
              {margins.map(({ size, margin }) => (
                <Glance
                  key={size.id}
                  label={`Margin · ${size.name}`}
                  value={size.priceInr > 0 ? `${margin.toFixed(1)}% at ₹${size.priceInr}` : "No menu price"}
                />
              ))}
              <Glance label="Hands-on time" value={formatTimeSeconds(totalSeconds)} />
              <Glance label="Allergens" value={allergens.length > 0 ? allergens.join(", ") : "None"} />
              <Glance label="Station" value={draft.stationDetail || draft.station} />
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}

function Glance({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="text-body-s text-text-secondary">{label}</dt>
      <dd className="text-label text-text text-right tnum">{value}</dd>
    </div>
  );
}

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}
