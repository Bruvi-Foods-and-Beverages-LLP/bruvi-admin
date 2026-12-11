"use client";

import { CardEmpty } from "@/components/ui/card-states";
import * as React from "react";
import Link from "next/link";
import { Clock, GitCompare, Info, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { RecipeVersionRecord } from "./types";

interface VersionHistoryViewProps {
  recipeId: string;
  recipeName: string;
  versions: RecipeVersionRecord[];
  onRestoreClick: (version: RecipeVersionRecord) => void;
}

/**
 * A035 Version History (Figma node 813:43327)
 */
export function VersionHistoryView({
  recipeId,
  recipeName,
  versions,
  onRestoreClick,
}: VersionHistoryViewProps) {
  const draftVersion = versions.find((v) => v.status === "draft");
  const sortedForChart = [...versions]
    .filter((v) => v.costInr !== null)
    .sort((a, b) => a.versionNumber - b.versionNumber);
  const maxCost = Math.max(...sortedForChart.map((v) => v.costInr ?? 0), 1);
  const first = sortedForChart[0];
  const latest = sortedForChart[sortedForChart.length - 1];
  const costDelta = first && latest ? (first.costInr ?? 0) - (latest.costInr ?? 0) : 0;
  const oldest = [...versions].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  const sinceLabel = oldest
    ? new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(new Date(oldest.createdAt))
    : "";

  return (
    <div className="w-full flex flex-col gap-6 pb-14 select-none">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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
              href={`/recipes/${recipeId}`}
              className="hover:text-text transition-colors truncate"
            >
              {recipeName}
            </Link>
            <span aria-hidden>/</span>
            <span>Versions</span>
          </nav>

          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-display-s text-text">Version history</h1>
            <span className="text-caption text-text-muted tnum">
              {versions.length} version{versions.length === 1 ? "" : "s"}
              {sinceLabel ? ` since ${sinceLabel}` : ""}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="workspace" size="compact" asChild className="gap-1.5">
            <Link href={`/recipes/${recipeId}/versions`}>
              <GitCompare className="h-4 w-4 text-text-secondary" />
              <span>Compare draft with live</span>
            </Link>
          </Button>
          {draftVersion && (
            <Button variant="default" size="compact" asChild className="gap-1.5">
              <Link href={`/recipes/${recipeId}/edit`}>
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit {draftVersion.label} draft</span>
              </Link>
            </Button>
          )}
        </div>
      </header>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left: Version List Card */}
        <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden divide-y divide-border">
          {versions.map((ver) => (
            <div
              key={ver.id}
              className={cn(
                "p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors",
                ver.status === "live" && "bg-success-surface/45"
              )}
            >
              <div className="flex items-start gap-4 min-w-0">
                <span
                  className={cn(
                    "h-9 w-9 rounded-[10px] flex items-center justify-center text-label shrink-0 tnum",
                    ver.status === "draft" && "bg-warning-surface text-warning",
                    ver.status === "pilot" && "bg-info-surface text-info",
                    ver.status === "live" && "bg-success text-white",
                    ver.status === "retired" && "bg-background-subtle text-text"
                  )}
                >
                  {ver.label}
                </span>

                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-caption-bold",
                        ver.status === "draft" && "bg-warning-surface text-warning",
                        ver.status === "pilot" && "bg-info-surface text-info",
                        ver.status === "live" && "bg-success-surface text-success",
                        ver.status === "retired" &&
                          "bg-background-subtle text-text-secondary border border-border"
                      )}
                    >
                      {ver.statusBadge}
                    </span>
                    <span className="text-caption text-text-muted">
                      {ver.authorDateMeta}
                    </span>
                  </div>

                  <p className="text-label text-text">{ver.summary}</p>

                  <div className="flex items-center gap-3 text-caption text-text-muted tnum">
                    {ver.costInr !== null ? (
                      <>
                        <span className="text-price-xs text-text">
                          {ver.sizeLabel ?? "Cost"} ₹{ver.costInr.toFixed(2)}
                        </span>
                        {ver.marginPercent !== null && <span>margin {ver.marginPercent.toFixed(1)}%</span>}
                      </>
                    ) : (
                      <span>No sizes costed</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0 sm:pl-2">
                {ver.status === "draft" ? (
                  <Link
                    href={`/recipes/${recipeId}/versions?version=${ver.id}`}
                    className="text-label text-text hover:text-primary transition-colors"
                  >
                    Review draft
                  </Link>
                ) : (
                  <Link
                    href={`/recipes/${recipeId}/history/${ver.id}`}
                    className="text-label text-text hover:text-primary transition-colors"
                  >
                    View
                  </Link>
                )}

                {ver.status === "retired" && (
                  <button
                    type="button"
                    onClick={() => onRestoreClick(ver)}
                    className="inline-flex items-center gap-1.5 text-label text-text hover:text-primary transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-text-secondary" />
                    <span>Restore</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>

        {/* Right Column: Cost per Large Chart + How versions work */}
        <div className="flex flex-col gap-6">
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-5">
            <div>
              <h2 className="text-title text-text">Cost per serve</h2>
              <p className="text-caption text-text-muted mt-0.5">
                Default size of each version, as costed when it was saved
              </p>
            </div>

            <div className="h-40 flex items-end justify-between gap-3 pt-4">
              {sortedForChart.map((v) => {
                const heightPct = Math.max(28, Math.round(((v.costInr ?? 0) / maxCost) * 100));
                return (
                  <div
                    key={v.id}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <span className="text-caption-bold text-text tnum">
                      ₹{(v.costInr ?? 0).toFixed(2)}
                    </span>
                    <div
                      className={cn(
                        "w-full rounded-t-[8px] transition-all",
                        v.status === "live" && "bg-primary",
                        v.status === "draft" && "bg-accent",
                        v.status === "pilot" && "bg-info",
                        v.status === "retired" && "bg-border-input/70"
                      )}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-caption text-text-muted tnum">
                      {v.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {sortedForChart.length > 1 && first && latest ? (
              <p className="text-caption text-text-muted tnum">
                {latest.label} is ₹{Math.abs(costDelta).toFixed(2)} {costDelta >= 0 ? "cheaper" : "dearer"} than{" "}
                {first.label}
                {first.marginPercent !== null && latest.marginPercent !== null
                  ? `; margin ${first.marginPercent.toFixed(1)}% → ${latest.marginPercent.toFixed(1)}%`
                  : ""}
              </p>
            ) : sortedForChart.length === 0 ? (
              <CardEmpty compact icon="chart" title="No costed versions yet" description="Each version's cost per serve appears here once it has sizes." />
            ) : null}
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <h2 className="text-title text-text">How versions work</h2>

            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="text-label text-text">
                    A live version is never edited
                  </span>
                  <span className="text-caption text-text-muted">
                    Changes start a new draft; stores keep the live one until the draft is approved
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <RotateCcw className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="text-label text-text">
                    Restoring copies an old version into a new draft
                  </span>
                  <span className="text-caption text-text-muted">
                    Nothing reaches stores until that draft is approved
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="text-label text-text">
                    Every version keeps its ingredients, method and sign-offs
                  </span>
                  <span className="text-caption text-text-muted">
                    For audits and to see why it changed
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
