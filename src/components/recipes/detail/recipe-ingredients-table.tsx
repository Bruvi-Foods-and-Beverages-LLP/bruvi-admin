"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { RecipeSizeFormulation } from "@/types/recipes";
import { CardEmpty } from "@/components/ui/card-states";
import { useScaleLabel } from "@/components/recipes/new/use-recipe-catalog";

interface RecipeIngredientsTableProps {
  /** null when the version has no sizes yet; the card keeps its frame and shows an empty body. */
  formulation: RecipeSizeFormulation | null;
  onEditInDraft?: () => void;
  editLabel?: string;
}

/**
 * Ingredients BOM Specification Table (Figma Frame 474:230035)
 * Detailed Bill-of-Materials table with exact scaling dependencies,
 * milligram/milliliter accuracy, per-ingredient packaging cost,
 * and cost-per-serve sum matching master ERP calculations.
 */
export function RecipeIngredientsTable({
  formulation,
  onEditInDraft,
  editLabel = "Edit in a new draft",
}: RecipeIngredientsTableProps) {
  const scaleLabel = useScaleLabel();
  const ingredients = formulation?.ingredients ?? [];
  const calculatedCost = ingredients.reduce(
    (acc, ing) => acc + ing.costPaise / 100,
    0
  );

  return (
    <div className="w-full rounded-[16px] border border-border bg-surface overflow-hidden flex flex-col shadow-2xs">
      {/* 1. Header (Figma Frame 474:230036) */}
      <div className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-border">
        <div className="flex flex-col gap-1">
          <h2 className="text-title text-text font-bold">
            {formulation ? `Ingredients · ${formulation.shortLabel}` : "Ingredients"}
          </h2>
          <p className="text-caption text-text-secondary leading-relaxed">
            {formulation ? formulation.subtitle : "No sizes are set for this version yet."}
          </p>
        </div>

        {onEditInDraft && (
        <button
          type="button"
          onClick={onEditInDraft}
          className="text-label text-primary hover:text-navy-900 inline-flex items-center gap-1 shrink-0 font-bold transition-colors cursor-pointer group"
        >
          <span>{editLabel}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </button>
        )}
      </div>

      {/* 2. Table Header Row (Figma Frame 474:230043) */}
      <div className="h-9 px-5 bg-background-subtle border-b border-border flex items-center text-caption-bold text-text-secondary uppercase tracking-wider select-none">
        <div className="flex-1 min-w-0">Ingredient</div>
        <div className="w-44 shrink-0 hidden sm:block">Scales with</div>
        <div className="w-16 shrink-0 text-right">Qty</div>
        <div className="w-12 shrink-0 text-center">Unit</div>
        <div className="w-20 shrink-0 text-right">Cost</div>
      </div>

      {/* 3. Table Rows (Figma Frames 474:230049..474:230085) */}
      <div className="divide-y divide-border">
        {ingredients.length === 0 && (
          <CardEmpty
            compact
            icon="flask"
            title={formulation ? "No ingredients for this size" : "No sizes or ingredients yet"}
            description="Add them in a draft; costs and margin fill in from current supplier prices."
            actionLabel={onEditInDraft ? editLabel : undefined}
            onAction={onEditInDraft}
          />
        )}
        {ingredients.map((ing) => {
          const costRupees = (ing.costPaise / 100).toFixed(2);

          return (
            <div
              key={ing.id}
              className="px-5 py-3.5 flex items-center hover:bg-background-subtle/50 transition-colors"
            >
              {/* Ingredient Name */}
              <div className="flex-1 min-w-0 pr-2">
                <span className="text-body-s text-text font-medium truncate block">
                  {ing.name}
                </span>
                <span className="text-caption text-text-muted block sm:hidden">
                  {scaleLabel(ing.scalesWith)}
                </span>
              </div>

              {/* Scales With */}
              <div className="w-44 shrink-0 text-body-s text-text-secondary hidden sm:block truncate pr-2">
                {scaleLabel(ing.scalesWith)}
              </div>

              {/* Quantity */}
              <div className="w-16 shrink-0 text-right text-body-s text-text font-medium">
                {ing.quantity}
              </div>

              {/* Unit */}
              <div className="w-12 shrink-0 text-center text-body-s text-text-secondary">
                {ing.unit}
              </div>

              {/* Cost in Rupees */}
              <div className="w-20 shrink-0 text-right text-price-xs text-text font-display">
                ₹{costRupees}
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Footer Total Row (Figma Frame 474:230086) */}
      <div className="h-11 px-5 bg-background-subtle border-t border-border flex items-center justify-between select-none">
        <span className="text-label text-text font-bold">Cost per serve</span>
        <span className="text-price-xs text-text font-display font-bold">
          {ingredients.length ? `₹${calculatedCost.toFixed(2)}` : "—"}
        </span>
      </div>
    </div>
  );
}
