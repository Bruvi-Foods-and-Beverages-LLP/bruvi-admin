"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { PilotResultsState } from "./types";

interface PilotResultsViewProps {
  state: PilotResultsState;
  onExtendPilot: () => void;
  onRollback: () => void;
  onOpenRolloutModal: () => void;
}

/**
 * A033.1 Pilot Results (Figma node 813:39515 / 813:39516)
 */
export function PilotResultsView({
  state,
  onExtendPilot,
  onRollback,
  onOpenRolloutModal,
}: PilotResultsViewProps) {
  const allTargetsMet = state.kpis.every((k) => k.targetMet);

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-14 select-none">
      {/* Header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1 min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-body-s text-text-secondary"
          >
            <Link href="/recipes" className="hover:text-text transition-colors">
              Recipes
            </Link>
            <span aria-hidden>/</span>
            <Link
              href={`/recipes/${state.recipeId}`}
              className="hover:text-text transition-colors truncate"
            >
              {state.recipeName}
            </Link>
            <span aria-hidden>/</span>
            <span>v{state.pilotVersion} pilot</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s text-text tnum">
              v{state.pilotVersion} pilot · day {state.dayNumber} of {state.totalDays}
            </h1>

            {state.status === "rolled_out" ? (
              <span className="inline-flex items-center rounded-full bg-success-surface px-3 py-1 text-caption-bold text-success">
                Live in all {state.totalStoresCount} stores
              </span>
            ) : state.status === "rolled_back" ? (
              <span className="inline-flex items-center rounded-full bg-warning-surface px-3 py-1 text-caption-bold text-warning">
                Rolled back to v{state.baseVersion}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-success-surface px-3 py-1 text-caption-bold text-success">
                Live in {state.pilotStoresCount} stores
              </span>
            )}

            <span className="text-caption text-text-muted">{state.endsLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onRollback}
            disabled={state.status !== "active"}
            className="gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5 text-text-secondary" />
            <span>Roll back to v{state.baseVersion}</span>
          </Button>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onExtendPilot}
            disabled={state.status !== "active"}
          >
            Extend 7 days
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={onOpenRolloutModal}
            disabled={state.status !== "active"}
            className="gap-1.5"
          >
            <span>
              {state.status === "rolled_out"
                ? `Rolled out to ${state.totalStoresCount} stores`
                : `Roll out to all ${state.totalStoresCount} stores`}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Targets Met Banner */}
      <div
        className={cn(
          "rounded-[16px] border px-5 py-4 flex items-start sm:items-center gap-3",
          allTargetsMet
            ? "bg-success-surface border-success/20"
            : "bg-warning-surface border-warning/20"
        )}
      >
        <CheckCircle2
          className={cn(
            "h-5 w-5 shrink-0 mt-0.5 sm:mt-0",
            allTargetsMet ? "text-success" : "text-warning"
          )}
        />
        <div className="flex flex-col">
          <span className="text-label text-text">
            {allTargetsMet ? "All three targets met" : "Pilot targets in progress"}
          </span>
          <span className="text-caption text-text-secondary">{state.planSummary}</span>
        </div>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <section className="rounded-[16px] border border-border bg-surface shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
        {state.kpis.map((kpi) => (
          <div key={kpi.id} className="p-5 flex flex-col gap-1.5">
            <span className="text-caption text-text-muted">{kpi.label}</span>
            <div className="flex items-baseline gap-2">
              <span className="text-price-l text-text tnum">{kpi.value}</span>
              <span className="text-caption text-text-muted tnum">{kpi.comparison}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 text-caption-bold text-success tnum">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{kpi.targetText}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* Pilot stores against the rest */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4">
              <h2 className="text-title text-text">Pilot stores against the rest</h2>
              <p className="text-caption text-text-muted mt-0.5">
                5–11 Oct · rating from the app, 1 to 5, 3 is just right
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                      Store
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                      Version
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Rating
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Make time
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Remakes
                    </th>
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Cups / day
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.storeRows.map((row) => (
                    <tr key={row.id} className="h-14">
                      <td className="px-6 text-label text-text">{row.storeName}</td>
                      <td className="px-3">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-caption-bold",
                            row.isPilot
                              ? "bg-warning-surface text-warning"
                              : "bg-success-surface text-success"
                          )}
                        >
                          {row.version}
                        </span>
                      </td>
                      <td
                        className={cn(
                          "px-3 text-right text-label tnum",
                          row.isPilot ? "text-success" : "text-text"
                        )}
                      >
                        {row.rating}
                      </td>
                      <td className="px-3 text-right text-label text-text tnum">
                        {row.makeTime}
                      </td>
                      <td className="px-3 text-right text-label text-text tnum">
                        {row.remakes}
                      </td>
                      <td className="px-6 text-right text-label text-text tnum">
                        {row.cupsPerDay}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* What customers said */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div>
              <h2 className="text-title text-text">What customers said</h2>
              <p className="text-caption text-text-muted mt-0.5">
                {state.commentsSummary}
              </p>
            </div>

            <div className="divide-y divide-border">
              {state.comments.map((comment) => (
                <div key={comment.id} className="py-3.5 first:pt-1 last:pb-0 flex flex-col gap-1">
                  <p className="text-body-s text-text">&ldquo;{comment.quote}&rdquo;</p>
                  <span className="text-caption text-text-muted tnum">
                    {comment.storeName} · {comment.ratingLabel} · {comment.dayLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          {/* Barista confirmations */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-title text-text">Barista confirmations</h3>
                <p className="text-caption text-text-muted mt-0.5">
                  {state.changedStepNote}
                </p>
              </div>
              <span className="inline-flex items-center rounded-full bg-success-surface px-2.5 py-0.5 text-caption-bold text-success tnum shrink-0">
                {state.baristasConfirmedCount} of {state.baristasTotalPilotCount}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {state.baristas.map((barista) => (
                <div
                  key={barista.id}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="h-8 w-8 rounded-full bg-surface-brand text-primary text-caption-bold flex items-center justify-center shrink-0">
                      {barista.initials}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="text-label text-text truncate">
                        {barista.name}
                      </span>
                      <span className="text-caption text-text-muted truncate">
                        {barista.storeName} · {barista.confirmedAt}
                      </span>
                    </div>
                  </div>
                  <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                </div>
              ))}
            </div>

            <p className="text-caption text-text-muted pt-1">
              {state.remainingBaristasNote}
            </p>
          </section>

          {/* If you roll out */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div>
              <h3 className="text-title text-text">If you roll out</h3>
              <p className="text-caption text-text-muted mt-0.5">
                Same steps as the pilot, for the other {state.rolloutStoresCount} stores.
              </p>
            </div>

            <div className="rounded-[12px] bg-background-subtle border border-border divide-y divide-border">
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-body-s text-text-secondary">Stores</span>
                <span className="text-label text-text tnum">
                  {state.rolloutStoresCount} more · {state.rolloutDateLabel}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-body-s text-text-secondary">
                  Baristas to confirm
                </span>
                <span className="text-label text-text tnum">
                  {state.baristasToConfirm}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-body-s text-text-secondary">
                  Margin · Large
                </span>
                <span className="text-label text-success tnum">
                  {state.marginBefore} → {state.marginAfter}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="default"
              size="default"
              onClick={onOpenRolloutModal}
              disabled={state.status !== "active"}
              className="w-full gap-1.5"
            >
              <span>Roll out to all {state.totalStoresCount} stores</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
