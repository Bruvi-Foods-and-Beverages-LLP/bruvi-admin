"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, GitCompare, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  V3_SNAPSHOT_INGREDIENTS,
  V3_SNAPSHOT_STEPS,
  type RecipeVersionRecord,
} from "./types";

interface VersionDetailViewProps {
  recipeId: string;
  recipeName: string;
  version: RecipeVersionRecord;
  liveVersionNumber: number;
  onRestoreClick: () => void;
}

/**
 * A035.1 Version Detail (Figma node 813:43857)
 * Read-only historical snapshot of a retired/live version.
 */
export function VersionDetailView({
  recipeId,
  recipeName,
  version,
  liveVersionNumber,
  onRestoreClick,
}: VersionDetailViewProps) {
  const [sizeTab, setSizeTab] = React.useState<"regular" | "large">("large");

  const rows = React.useMemo(() => {
    const factor = sizeTab === "regular" ? 0.7 : 1;
    return V3_SNAPSHOT_INGREDIENTS.map((r) => ({
      ...r,
      qty: r.unit === "set" ? r.qty : Number((r.qty * factor).toFixed(1)),
      costTodayInr:
        r.unit === "set"
          ? r.costTodayInr
          : Number((r.costTodayInr * factor).toFixed(2)),
    }));
  }, [sizeTab]);

  const totalCost = rows.reduce((sum, r) => sum + r.costTodayInr, 0);

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-14 select-none">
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
            <Link
              href={`/recipes/${recipeId}/history`}
              className="hover:text-text transition-colors"
            >
              Versions
            </Link>
            <span aria-hidden>/</span>
            <span>{version.label}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s text-text tnum">{version.label}</h1>
            <span className="inline-flex items-center rounded-full bg-background-subtle border border-border px-3 py-1 text-caption-bold text-text-secondary">
              {version.retiredOnLabel || version.statusBadge}
            </span>
            {version.liveRangeLabel && (
              <span className="text-caption text-text-muted">
                Live {version.liveRangeLabel}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="workspace" size="compact" asChild className="gap-1.5">
            <Link href={`/recipes/${recipeId}/versions`}>
              <GitCompare className="h-4 w-4 text-text-secondary" />
              <span>Compare with v{liveVersionNumber} live</span>
            </Link>
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={onRestoreClick}
            className="gap-1.5"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restore as new draft</span>
          </Button>
        </div>
      </header>

      {/* Read-only Info Banner */}
      <div className="rounded-[16px] bg-info-surface/70 border border-info/20 px-5 py-4 flex items-start sm:items-center gap-3">
        <Eye className="h-5 w-5 text-info shrink-0 mt-0.5 sm:mt-0" />
        <div className="flex flex-col">
          <span className="text-label text-text">
            You are looking at {version.label} as it was. It cannot be edited.
          </span>
          <span className="text-caption text-text-secondary tnum">
            Costs are at today&apos;s supplier prices; at retirement Large cost ₹56.10.
          </span>
        </div>
      </div>

      {/* Size Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setSizeTab("regular")}
            className={cn(
              "pb-3 border-b-2 transition-colors cursor-pointer",
              sizeTab === "regular"
                ? "border-primary text-label text-text"
                : "border-transparent text-label-semi text-text-muted hover:text-text"
            )}
          >
            Regular · 250 ml
          </button>
          <button
            type="button"
            onClick={() => setSizeTab("large")}
            className={cn(
              "pb-3 border-b-2 transition-colors cursor-pointer",
              sizeTab === "large"
                ? "border-primary text-label text-text"
                : "border-transparent text-label-semi text-text-muted hover:text-text"
            )}
          >
            Large · 350 ml
          </button>
        </div>

        {!version.hadJumbo && (
          <span className="pb-3 text-caption text-text-muted">
            {version.label} had no Jumbo size
          </span>
        )}
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* Ingredients Snapshot Table */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4">
              <h2 className="text-title text-text">
                Ingredients · {sizeTab === "regular" ? "Regular" : "Large"}
              </h2>
              <p className="text-caption text-text-muted mt-0.5">
                Highlighted rows differ from v{liveVersionNumber} live
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                      Ingredient
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                      Scales with
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Qty
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                      Unit
                    </th>
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Cost today
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      className={cn(
                        "h-14",
                        row.differsFromLive && "bg-warning-surface/55"
                      )}
                    >
                      <td className="px-6 py-2">
                        <div className="flex flex-col">
                          <span className="text-label text-text">{row.name}</span>
                          <span className="text-caption text-text-muted">
                            {row.subtitle}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 text-body-s text-text-secondary">
                        {row.scalesWith}
                      </td>
                      <td className="px-3 text-right text-label text-text tnum">
                        {row.qty}
                      </td>
                      <td className="px-3 text-body-s text-text-secondary">
                        {row.unit}
                      </td>
                      <td className="px-6 text-right text-price-xs text-text tnum">
                        ₹{row.costTodayInr.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border bg-background-subtle/50 px-6 py-4 flex items-center justify-between gap-4">
              <span className="text-label text-text">Cost per serve</span>
              <div className="flex items-center gap-4">
                <span className="text-caption text-text-muted tnum">
                  v{liveVersionNumber} ₹54.20
                </span>
                <span className="text-price-s text-text tnum">
                  ₹{totalCost.toFixed(2)}
                </span>
              </div>
            </div>
          </section>

          {/* Method Snapshot */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-title text-text">Method</h2>
              <span className="text-caption text-text-muted">
                4 steps · target make time 1:30
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {V3_SNAPSHOT_STEPS.map((st, idx) => (
                <div
                  key={st.id}
                  className="rounded-[12px] bg-background-subtle border border-border p-4 flex flex-col gap-1"
                >
                  <span className="text-caption-bold text-text-muted tnum">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="text-label text-text">{st.title}</span>
                  <span className="text-caption text-text-secondary">{st.summary}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          {/* While it was live */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div>
              <h3 className="text-title text-text">While it was live</h3>
              <p className="text-caption text-text-muted mt-0.5">
                {version.liveRangeLabel || "Historical performance"}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-text-muted">Rating</span>
                <span className="text-price-m text-text tnum">
                  {version.ratingWhileLive || "3.7"}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-text-muted">Make time</span>
                <span className="text-price-m text-text tnum">
                  {version.makeTimeWhileLive || "1:31"}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-text-muted">Cups / day</span>
                <span className="text-price-m text-text tnum">
                  {version.cupsPerDayWhileLive ?? 23}
                </span>
              </div>
            </div>
          </section>

          {/* What v3 changed */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <h3 className="text-title text-text">
              What {version.label} changed from v{Math.max(1, version.versionNumber - 1)}
            </h3>

            <div className="flex flex-col gap-3">
              {(version.changesFromPrevious ?? []).map((ch, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <Pencil className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div className="flex flex-col">
                    <span className="text-label text-text">{ch.title}</span>
                    {ch.subtitle && (
                      <span className="text-caption text-text-muted">
                        {ch.subtitle}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {version.retiredReason && (
              <div className="pt-3 border-t border-border flex flex-col gap-1">
                <span className="text-label text-text">Why it was retired</span>
                <p className="text-caption text-text-secondary">
                  {version.retiredReason}
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
