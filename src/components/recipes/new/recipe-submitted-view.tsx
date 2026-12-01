"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhinIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";
import {
  computeMarginPercent,
  computeSizeCost,
  formatTimeSeconds,
  type NewRecipeDraft,
} from "./types";

interface RecipeSubmittedViewProps {
  draft: NewRecipeDraft;
  submittedAtLabel: string;
  onWithdraw: () => void;
  onOpenDraft: () => void;
}

/**
 * A030.6 Recipe Submitted (Figma node 813:36297)
 * Displays approval status, next steps timeline, activity log, hero photo, and at-a-glance metrics.
 */
export function RecipeSubmittedView({
  draft,
  submittedAtLabel,
  onWithdraw,
  onOpenDraft,
}: RecipeSubmittedViewProps) {
  const displayName = draft.name.split(" · ")[0].trim() || "Untitled recipe";
  const approverShort = draft.owner.split(" · ")[0].trim() || "Tran L.";

  const enabledSizes = draft.sizes.filter((s) => s.enabled);
  const primarySizeId = enabledSizes[0]?.id ?? "large";
  const methodSteps = draft.methodBySize[primarySizeId] ?? [];
  const totalMethodSeconds = methodSteps.reduce((sum, s) => sum + s.timeSeconds, 0);

  const primaryIngredients = draft.ingredientsBySize[primarySizeId] ?? [];
  const prepCount = primaryIngredients.filter((r) => r.isPrep).length;
  const allIngredients = enabledSizes.flatMap((s) => draft.ingredientsBySize[s.id] ?? []);
  const uniqueAllergens = Array.from(
    new Set(allIngredients.map((r) => r.allergen).filter(Boolean) as string[])
  );

  const sizeMetrics = enabledSizes.map((s) => {
    const rows = draft.ingredientsBySize[s.id] ?? [];
    const cost = computeSizeCost(rows);
    const margin = computeMarginPercent(s.priceInr, cost);
    return { size: s, margin };
  });

  const startFromLabel =
    draft.startFrom === "copy"
      ? "an existing recipe"
      : draft.startFrom === "lab"
      ? "a BRUVI LAB batch"
      : "a blank recipe";

  const nextSteps = [
    {
      num: 1,
      title: `${approverShort} reviews taste and method`,
      description:
        "Usually within a working day. Sent back with notes if anything needs changing.",
      badge: "In review",
      active: true,
    },
    {
      num: 2,
      title:
        draft.launchMode === "pilot"
          ? "Pilot at Indiranagar and Koramangala"
          : "Go live across all 12 stores",
      description:
        draft.launchMode === "pilot"
          ? `From ${draft.launchStart}. The drink appears on both menus, the KDS gets the steps and 9 baristas confirm the method.`
          : `From ${draft.launchStart}. The drink appears on every menu and KDS once approved.`,
      active: false,
    },
    {
      num: 3,
      title: "Review after 7 days",
      description:
        "Customer rating, make time and sales against existing drinks decide whether it goes wider.",
      active: false,
    },
    ...(draft.launchMode === "pilot"
      ? [
          {
            num: 4,
            title: "All 12 stores",
            description: "Rolled out from this recipe page with one more approval.",
            active: false,
          },
        ]
      : []),
  ];

  const activityItems = [
    {
      title: "Submitted for approval by Kavya R.",
      subtitle: draft.approverNote.trim()
        ? `Today, ${submittedAtLabel} · note: "${draft.approverNote.trim()}"`
        : `Today, ${submittedAtLabel}`,
    },
    {
      title: `Method written: ${methodSteps.length} steps, ${formatTimeSeconds(totalMethodSeconds)} hands-on`,
      subtitle: `Today, ${submittedAtLabel}`,
    },
    {
      title: `Ingredients added for ${enabledSizes.map((s) => s.name).join(" and ")}`,
      subtitle: `Today · ${primaryIngredients.length} ingredients${prepCount > 0 ? `, ${prepCount} prep recipe` : ""}`,
    },
    {
      title: `Draft started from ${startFromLabel}`,
      subtitle: "Today",
    },
  ];

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-14 select-none">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1 min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-body-s text-text-secondary"
          >
            <Link href="/recipes" className="hover:text-text transition-colors">
              Recipes
            </Link>
            <span aria-hidden>/</span>
            <span className="truncate">{displayName}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s text-text truncate">{displayName}</h1>
            <span className="inline-flex items-center rounded-full bg-warning-surface px-3 py-1 text-caption-bold text-warning">
              v1 · Awaiting approval
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button type="button" variant="workspace" size="compact" onClick={onWithdraw}>
            Withdraw
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={onOpenDraft}
            className="gap-1.5"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Open draft</span>
          </Button>
        </div>
      </header>

      {/* Success Banner */}
      <div className="rounded-[16px] bg-success-surface border border-success/20 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5 sm:mt-0" />
          <div className="flex flex-col">
            <span className="text-label text-text">
              Sent to {approverShort} for approval
            </span>
            <span className="text-caption text-text-secondary">
              Today, {submittedAtLabel}. Nothing changes on any menu or KDS until it is approved.
            </span>
          </div>
        </div>

        <Link
          href="/recipes"
          className="inline-flex items-center gap-1.5 text-label text-text hover:text-primary transition-colors shrink-0"
        >
          <ArrowRight className="h-4 w-4" />
          <span>View recipes</span>
        </Link>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left Column: What happens next + Activity */}
        <div className="flex flex-col gap-6 min-w-0">
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-5">
            <div>
              <h2 className="text-title text-text">What happens next</h2>
              <p className="text-caption text-text-muted">
                You get a notification at each step.
              </p>
            </div>

            <ol className="flex flex-col">
              {nextSteps.map((item, idx) => {
                const isLast = idx === nextSteps.length - 1;
                return (
                  <li key={item.num} className="relative flex gap-3.5 pb-5 last:pb-0">
                    {!isLast && (
                      <span
                        aria-hidden
                        className="absolute left-3 top-7 bottom-0 w-px bg-border"
                      />
                    )}
                    <span
                      className={cn(
                        "relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-caption-bold tnum",
                        item.active
                          ? "bg-primary text-white"
                          : "border border-border-input bg-surface text-text-muted"
                      )}
                    >
                      {item.num}
                    </span>

                    <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-label text-text">{item.title}</span>
                        {item.badge && (
                          <span className="inline-flex items-center rounded-full bg-warning-surface px-2.5 py-0.5 text-caption-bold text-warning">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-body-s text-text-muted">{item.description}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-5">
            <h2 className="text-title text-text">Activity</h2>

            <ol className="flex flex-col">
              {activityItems.map((act, idx) => {
                const isLast = idx === activityItems.length - 1;
                return (
                  <li key={idx} className="relative flex gap-3.5 pb-5 last:pb-0">
                    {!isLast && (
                      <span
                        aria-hidden
                        className="absolute left-3 top-7 bottom-0 w-px bg-border"
                      />
                    )}
                    <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success text-white">
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-label text-text">{act.title}</span>
                      <span className="text-caption text-text-muted">{act.subtitle}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        {/* Right Column: Photo + At a glance */}
        <div className="flex flex-col gap-6">
          <div className="rounded-[16px] border border-border bg-surface-warm overflow-hidden h-56 flex items-center justify-center shadow-2xs">
            {draft.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={draft.photoUrl}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-text-muted">
                <PhinIcon size={40} categoryColor />
                <span className="text-caption">No recipe photo uploaded</span>
              </div>
            )}
          </div>

          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-3">
            <h3 className="text-title text-text">At a glance</h3>

            <dl className="divide-y divide-border">
              {sizeMetrics.map(({ size, margin }) => (
                <div
                  key={size.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <dt className="text-body-s text-text-muted">
                    Margin · {size.name}
                  </dt>
                  <dd className="text-label text-text tnum">
                    {margin.toFixed(1)}% at ₹{size.priceInr}
                  </dd>
                </div>
              ))}

              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-body-s text-text-muted">Hands-on time</dt>
                <dd className="text-label text-text tnum">
                  {formatTimeSeconds(totalMethodSeconds)}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-body-s text-text-muted">Allergens</dt>
                <dd className="text-label text-text text-right">
                  {uniqueAllergens.length > 0 ? uniqueAllergens.join(", ") : "None"}
                </dd>
              </div>

              <div className="pt-3 flex items-center justify-between gap-4">
                <dt className="text-body-s text-text-muted">Station</dt>
                <dd className="text-label text-text text-right">{draft.station}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
