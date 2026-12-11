"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardEmpty, CardError, TableSkeletonRows } from "@/components/ui/card-states";
import { recipeApiError } from "@/lib/api/recipes";
import { prefetchRecipeDetail } from "@/lib/recipes/queries";
import { cn } from "@/lib/utils/cn";
import { formatINR } from "@/lib/utils/formatters";
import { useAppDispatch } from "@/store";
import { resetFilters, setPage } from "@/store/slices/recipes-slice";
import type { RecipeStatus } from "@/types/recipes";
import { useRecipeListFromStore } from "./use-recipe-list";

const COLUMNS = [
  { label: "Recipe", width: "w-[290px]", align: "pl-5 text-left" },
  { label: "Version", width: "w-[96px]", align: "text-left" },
  { label: "Sizes", width: "w-[136px]", align: "text-left" },
  { label: "Cost/serve", width: "w-[112px]", align: "pr-4 text-right" },
  { label: "Margin", width: "w-[96px]", align: "pr-4 text-right" },
  { label: "Changed", width: "w-[112px]", align: "text-left" },
  { label: "Owner", width: "w-[112px]", align: "text-left" },
  { label: "Status", width: "w-[180px]", align: "text-left" },
];

const STATUS_STYLES: Record<RecipeStatus, string> = {
  LIVE: "bg-success-surface text-success",
  PILOT: "bg-info-surface text-info",
  IN_REVIEW: "bg-warning-surface text-warning",
  APPROVED: "bg-warning-surface text-warning",
  CHANGES_REQUESTED: "bg-error-surface text-error",
  DRAFT: "bg-info-surface text-info",
  RETIRED: "bg-background-subtle text-text-secondary",
};

const updatedTime = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function RecipeThumbnail({ src }: { src: string | null }) {
  const [hasError, setHasError] = React.useState(false);
  return (
    <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-[8px] bg-category-matcha-surface text-category-matcha">
      {src && !hasError ? (
        <Image src={src} alt="" width={40} height={40} onError={() => setHasError(true)} className="size-full object-cover" />
      ) : (
        <BruviIcon name="flask" size={18} />
      )}
    </div>
  );
}

export function RecipesTable() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    filters,
    data: { recipes, total, page, limit, totalPages, metrics },
    hasData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useRecipeListFromStore();
  const hasFilters = Boolean(filters.search) || filters.tab !== "ALL" || filters.category !== "ALL" ||
    filters.station !== "ALL" || filters.owner !== "ALL";

  const startRecord = (page - 1) * limit + 1;
  const endRecord = Math.min(page * limit, total);
  React.useEffect(() => {
    if (total > 0 && page > totalPages) dispatch(setPage(totalPages));
  }, [dispatch, page, total, totalPages]);
  const updatedAt = metrics.updatedAt && updatedTime.format(new Date(metrics.updatedAt)).toLowerCase();

  return (
    <Card className="w-full rounded-[16px] shadow-none">
      <div className="overflow-x-auto">
        <table aria-label="Recipes" className="w-full min-w-[1134px] table-fixed border-collapse">
          <colgroup>
            {COLUMNS.map(({ label, width }) => <col key={label} className={width} />)}
          </colgroup>
          <thead>
            <tr className="h-9 border-b border-border bg-background-subtle text-caption-bold uppercase tracking-wider text-text-secondary">
              {COLUMNS.map(({ label, align }) => <th key={label} scope="col" className={align}>{label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {recipes.map((recipe) => {
              const isPrep = recipe.kind === "PREP";
              const href = isPrep ? `/recipes/prep/${recipe.id}` : `/recipes/${recipe.id}`;
              const hasCosting = !isPrep && recipe.hasFormulation !== false;

              return (
                <tr
                  key={href}
                  onClick={() => router.push(href)}
                  onMouseEnter={() => {
                    router.prefetch(href);
                    if (!isPrep) void prefetchRecipeDetail(queryClient, recipe.id);
                  }}
                  className={cn("h-14 cursor-pointer transition-colors", recipe.isDraftPending
                    ? "bg-surface-warm hover:brightness-98"
                    : "hover:bg-background-subtle"
                  )}
                >
                  <td className="pl-5 pr-4">
                    <div className="flex items-center gap-3">
                      <RecipeThumbnail key={recipe.image} src={recipe.image} />
                      <div className="min-w-0">
                        <Link href={href} onClick={(event) => event.stopPropagation()} className="block truncate text-label text-text">
                          {recipe.name}
                        </Link>
                        <p className="truncate text-caption text-text-secondary">
                          {[recipe.sku, recipe.category, recipe.station].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="pr-4 text-label">{recipe.version}</td>
                  <td className="pr-4 text-body-s text-text-secondary">{recipe.sizes || "—"}</td>
                  <td className="pr-4 text-right text-price-xs">{hasCosting ? formatINR(recipe.costPerServe) : "—"}</td>
                  <td className={cn("pr-4 text-right text-label-semi", hasCosting && recipe.margin < recipe.targetMargin && "text-warning")}>
                    {hasCosting ? `${recipe.margin.toFixed(1)}%` : "—"}
                  </td>
                  <td className="pr-4 text-body-s text-text-secondary">{recipe.changed}</td>
                  <td className="truncate pr-4 text-body-s" title={recipe.owner || undefined}>{recipe.owner || "—"}</td>
                  <td className="pr-5">
                    <span className={cn("inline-flex rounded-[12px] px-2 py-1 text-caption-bold", STATUS_STYLES[recipe.status])}>
                      {recipe.statusLabel}
                    </span>
                  </td>
                </tr>
              );
            })}

            {isLoading && (
              <tr><td colSpan={COLUMNS.length}>
                <TableSkeletonRows rows={limit} columns={COLUMNS.map(({ width }) => width)} />
              </td></tr>
            )}

            {Boolean(error) && !hasData && (
              <tr><td colSpan={COLUMNS.length} className="p-5">
                <CardError title="Could not load recipes" message={recipeApiError(error, "The recipe list did not load.")} onRetry={() => void refetch()} />
              </td></tr>
            )}

            {hasData && !isFetching && recipes.length === 0 && (
              <tr><td colSpan={COLUMNS.length}>
                {hasFilters ? (
                  <CardEmpty icon="search" title="No recipes match these filters" description="Try another search or filter." actionLabel="Clear filters" onAction={() => dispatch(resetFilters())} />
                ) : (
                  <CardEmpty icon="flask" title="No recipes yet" description="Create a recipe to cost it, get it approved and send it to stores." />
                )}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <nav aria-label="Recipe pages" className="flex min-h-12 flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-2 text-caption text-text-secondary">
        <span>
          {error && !hasData
            ? "Recipes unavailable"
            : !hasData
              ? "Loading recipes…"
              : total > 0 && recipes.length > 0
                ? `${startRecord}–${endRecord} of ${total} recipes · costs from current supplier prices, updated ${updatedAt}`
                : `${total} recipes`}
        </span>

        <div className="flex items-center gap-4">
          <Button type="button" variant="link" size="compact" className="h-auto px-0 no-underline" disabled={page <= 1 || isFetching} onClick={() => dispatch(setPage(page - 1))}>
            Previous
          </Button>
          <Button type="button" variant="link" size="compact" className="h-auto px-0 no-underline" disabled={page >= totalPages || isFetching} onClick={() => dispatch(setPage(page + 1))}>
            Next
          </Button>
        </div>
      </nav>
    </Card>
  );
}
