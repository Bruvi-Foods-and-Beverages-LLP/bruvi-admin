"use client";

import { CardEmpty } from "@/components/ui/card-states";
import * as React from "react";
import Link from "next/link";
import { Eye, GitCompare, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { useScaleLabel } from "@/components/recipes/new/use-recipe-catalog";
import type { RecipeDetailItem, RecipeSizeFormulation } from "@/types/recipes";
import type { RecipeVersionRecord } from "./types";

interface VersionDetailViewProps {
  recipeId: string;
  recipeName: string;
  version: RecipeVersionRecord;
  snapshot: RecipeDetailItem;
  live: RecipeDetailItem | null;
  onRestoreClick: () => void;
}

const lineKey = (ing: { ingredientId?: string | null; name: string }) => ing.ingredientId ?? ing.name.toLowerCase();

/**
 * A035.1 Version Detail (Figma node 813:43857)
 * Read-only snapshot of one recipe version, compared with the live version.
 */
export function VersionDetailView({
  recipeId,
  recipeName,
  version,
  snapshot,
  live,
  onRestoreClick,
}: VersionDetailViewProps) {
  const scaleLabel = useScaleLabel();
  const sizes = snapshot.sizesFormulations;
  const [sizeCode, setSizeCode] = React.useState<string>(sizes[sizes.length - 1]?.code ?? "");
  const size: RecipeSizeFormulation | undefined = sizes.find((f) => f.code === sizeCode) ?? sizes[0];
  const liveSize = live?.sizesFormulations.find((f) => f.code === size?.code);
  const isLive = live !== null && live.versionId === snapshot.versionId;
  const liveVersionNumber = live?.versionNumber ?? null;

  const rows = React.useMemo(() => {
    const liveLines = new Map((liveSize?.ingredients ?? []).map((i) => [lineKey(i), i]));
    return (size?.ingredients ?? []).map((ing) => {
      const l = liveLines.get(lineKey(ing));
      return {
        ...ing,
        differsFromLive: !isLive && live !== null && (!l || l.quantity !== ing.quantity || l.unit !== ing.unit),
      };
    });
  }, [size, liveSize, isLive, live]);

  const missingSizes = (live?.sizesFormulations ?? [])
    .filter((lf) => !sizes.some((f) => f.code === lf.code))
    .map((lf) => lf.shortLabel);
  const steps = snapshot.method.steps;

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
              {version.statusBadge}
            </span>
            <span className="text-caption text-text-muted">{version.authorDateMeta}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {version.status === "draft" && (
            <Button variant="workspace" size="compact" asChild className="gap-1.5">
              <Link href={`/recipes/${recipeId}/versions?version=${version.id}`}>
                <GitCompare className="h-4 w-4 text-text-secondary" />
                <span>Review against live</span>
              </Link>
            </Button>
          )}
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
            You are looking at {version.label} as it was saved. It cannot be edited here.
          </span>
          <span className="text-caption text-text-secondary tnum">
            Costs are as recalculated when the version was last saved.
          </span>
        </div>
      </div>

      {/* Size Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border">
        <div className="flex items-center gap-6">
          {sizes.map((f) => (
            <button
              key={f.code}
              type="button"
              onClick={() => setSizeCode(f.code)}
              className={cn(
                "pb-3 border-b-2 transition-colors cursor-pointer",
                size?.code === f.code
                  ? "border-primary text-label text-text"
                  : "border-transparent text-label-semi text-text-muted hover:text-text"
              )}
            >
              {f.label}
            </button>
          ))}
          {sizes.length === 0 && <span className="pb-3 text-label-semi text-text-muted">No sizes saved</span>}
        </div>

        {missingSizes.length > 0 && (
          <span className="pb-3 text-caption text-text-muted">
            {version.label} had no {missingSizes.join(", ")} size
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
                Ingredients{size ? ` · ${size.shortLabel}` : ""}
              </h2>
              {!isLive && liveVersionNumber !== null && (
                <p className="text-caption text-text-muted mt-0.5">
                  Highlighted rows differ from v{liveVersionNumber} live
                </p>
              )}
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
                      Cost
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
                          {row.sku && <span className="text-caption text-text-muted">{row.sku}</span>}
                        </div>
                      </td>
                      <td className="px-3 text-body-s text-text-secondary">
                        {row.scalesWith ? scaleLabel(row.scalesWith) : "—"}
                      </td>
                      <td className="px-3 text-right text-label text-text tnum">
                        {row.quantity}
                      </td>
                      <td className="px-3 text-body-s text-text-secondary">
                        {row.unit}
                      </td>
                      <td className="px-6 text-right text-price-xs text-text tnum">
                        ₹{(row.costPaise / 100).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-0">
                        <CardEmpty compact icon="flask" title="No ingredients saved for this size" />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border bg-background-subtle/50 px-6 py-4 flex items-center justify-between gap-4">
              <span className="text-label text-text">Cost per serve</span>
              <div className="flex items-center gap-4">
                {!isLive && liveSize && (
                  <span className="text-caption text-text-muted tnum">
                    v{liveVersionNumber} ₹{liveSize.costPerServe.toFixed(2)}
                  </span>
                )}
                <span className="text-price-s text-text tnum">
                  ₹{(size?.costPerServe ?? 0).toFixed(2)}
                </span>
              </div>
            </div>
          </section>

          {/* Method Snapshot */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-title text-text">Method</h2>
              <span className="text-caption text-text-muted">
                {steps.length} step{steps.length === 1 ? "" : "s"}
                {snapshot.method.targetMakeTimeSeconds ? ` · target make time ${snapshot.method.targetMakeTime}` : ""}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {steps.map((st, idx) => (
                <div
                  key={st.id ?? idx}
                  className="rounded-[12px] bg-background-subtle border border-border p-4 flex flex-col gap-1"
                >
                  <span className="text-caption-bold text-text-muted tnum">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="text-label text-text">{st.title}</span>
                  <span className="text-caption text-text-secondary whitespace-pre-line">{st.detail}</span>
                </div>
              ))}
              {steps.length === 0 && <CardEmpty compact icon="list" title="No method steps saved" />}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <h3 className="text-title text-text">Why {version.label} was made</h3>
            <div className="flex items-start gap-2.5">
              <Pencil className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div className="flex flex-col">
                <span className="text-label text-text">{version.reasonTitle || "No reason recorded"}</span>
                {version.reasonDescription && (
                  <span className="text-caption text-text-muted whitespace-pre-line">{version.reasonDescription}</span>
                )}
              </div>
            </div>
            {version.summary && version.summary !== "No summary" && (
              <div className="pt-3 border-t border-border flex flex-col gap-1">
                <span className="text-label text-text">Changes</span>
                <p className="text-caption text-text-secondary">{version.summary}</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
