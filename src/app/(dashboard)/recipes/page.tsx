"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RecipesPageHeader } from "@/components/recipes/recipes-page-header";
import { RecipesFilterBar } from "@/components/recipes/recipes-filter-bar";
import { RecipesTable } from "@/components/recipes/recipes-table";

/**
 * Recipes & BOM Management Page (Figma 474:229593)
 * Exact 1136px grid, 24px vertical rhythm, token adherence,
 * dynamic search, filtering, and cost/margin tracking.
 */
export default function RecipesPage() {
  const router = useRouter();

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-12">
      {/* 1. Header (Figma 474:229633) */}
      <RecipesPageHeader onNewRecipeClick={() => router.push("/recipes/new")} />

      {/* Section Tabs: Drinks & food | Prep recipes (A034) */}
      <div className="flex items-center gap-6 border-b border-border">
        <Link
          href="/recipes"
          className="pb-3 border-b-2 border-primary text-label text-text inline-flex items-center gap-2"
        >
          <span>Drinks &amp; food</span>
          <span className="text-caption text-text-muted tnum">24</span>
        </Link>
        <Link
          href="/recipes/prep"
          className="pb-3 border-b-2 border-transparent text-label-semi text-text-muted hover:text-text transition-colors inline-flex items-center gap-2"
        >
          <span>Prep recipes</span>
          <span className="text-caption text-text-muted tnum">7</span>
        </Link>
      </div>

      {/* 2. Standalone Filter Bar (Figma 474:229642) */}
      <RecipesFilterBar />

      {/* 3. High-Density Recipe Table Card (Figma 474:229672) */}
      <RecipesTable />
    </div>
  );
}
