"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import { DEFAULT_RECIPE_FILTERS, usePrepList, useRecipeList } from "@/lib/recipes/queries";

interface RecipeSectionTabsProps {
  active: "drinks" | "prep";
  /** Pass a count the page already has, to skip fetching it. */
  drinksCount?: number;
  prepCount?: number;
}

/** Drinks & food | Prep recipes tabs with live counts. */
export function RecipeSectionTabs({ active, drinksCount, prepCount }: RecipeSectionTabsProps) {
  // Same keys as the unfiltered list pages, so on those pages these reuse the page's own request.
  const drinksQuery = useRecipeList(DEFAULT_RECIPE_FILTERS, 1);
  const prepQuery = usePrepList("");
  const drinks = drinksCount ?? drinksQuery.data?.metrics.totalCount ?? null;
  const prep = prepCount ?? prepQuery.data?.counts.all ?? null;

  const tab = (href: string, label: string, count: number | null, isActive: boolean) => (
    <Link
      href={href}
      className={cn(
        "pb-3 border-b-2 inline-flex items-center gap-2 transition-colors",
        isActive ? "border-primary text-label text-text" : "border-transparent text-label-semi text-text-muted hover:text-text"
      )}
    >
      <span>{label}</span>
      {count !== null && <span className="text-caption text-text-muted tnum">{count}</span>}
    </Link>
  );

  return (
    <div className="flex items-center gap-6 border-b border-border">
      {tab("/recipes", "Drinks & food", drinksCount ?? drinks, active === "drinks")}
      {tab("/recipes/prep", "Prep recipes", prepCount ?? prep, active === "prep")}
    </div>
  );
}
