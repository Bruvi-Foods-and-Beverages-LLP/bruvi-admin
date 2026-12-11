import { RecipesPageHeader } from "@/components/recipes/recipes-page-header";
import { RecipesFilterBar } from "@/components/recipes/recipes-filter-bar";
import { RecipesTable } from "@/components/recipes/recipes-table";

/**
 * Recipes & BOM Management Page (Figma 474:229593)
 * Exact 1136px grid, 24px vertical rhythm, token adherence,
 * dynamic search, filtering, and cost/margin tracking.
 */
export default function RecipesPage() {
  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      {/* 1. Header (Figma 474:229633) */}
      <RecipesPageHeader />

      {/* 2. Standalone Filter Bar (Figma 474:229642) */}
      <RecipesFilterBar />

      {/* 3. High-Density Recipe Table Card (Figma 474:229672) */}
      <RecipesTable />
    </div>
  );
}
