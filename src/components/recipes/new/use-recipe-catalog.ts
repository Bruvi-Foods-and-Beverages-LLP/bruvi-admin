"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { recipeApiError } from "@/lib/api/recipes";
import { CatalogApi } from "@/lib/api/catalog";
import { recipeKeys, useIngredientsQuery, useRecipeOptionsQuery } from "@/lib/recipes/queries";
import type { RecipeOptions } from "@/types/recipes";
import { scaleGroupsFrom, scaleLabel, toCatalogOption, type InventoryCatalogOption, type RecipeScaleGroup } from "./types";

/** Live ingredient catalog for the add-ingredient drawer, and when its prices were read. */
export function useIngredientCatalog() {
  const query = useIngredientsQuery();
  const catalog = React.useMemo<InventoryCatalogOption[]>(() => (query.data ?? []).map(toCatalogOption), [query.data]);
  return {
    catalog,
    error: query.error ? recipeApiError(query.error, "Could not load ingredients.") : null,
    loadedAt: query.dataUpdatedAt ? new Date(query.dataUpdatedAt) : null,
  };
}

/** Categories, stations, owners, outlets and the signed-in admin. */
export function useRecipeOptions(): { options: RecipeOptions | null; error: string | null } {
  const query = useRecipeOptionsQuery();
  return {
    options: query.data ?? null,
    error: query.error ? recipeApiError(query.error, "Could not load recipe options.") : null,
  };
}

/**
 * Modifier groups an ingredient can scale with: the linked menu item's groups, or every
 * active group while no menu item is linked. Only groups with recipe multipliers count.
 * Several components on one screen share a single request per product.
 */
/** "Scales with" as people read it: "Sweetness", "Milk: Oat milk", "Fixed", never a stored id. */
export function useScaleLabel() {
  const { groups } = useScaleGroups("");
  return React.useCallback((value: string | null | undefined) => scaleLabel(value ?? "", groups), [groups]);
}

export function useScaleGroups(productId: string) {
  const query = useQuery({
    queryKey: [...recipeKeys.all, "scale-groups", productId || null] as const,
    queryFn: () => CatalogApi.getModifierGroups(productId || undefined),
    staleTime: 5 * 60 * 1000,
  });
  const groups = React.useMemo<RecipeScaleGroup[]>(() => scaleGroupsFrom(query.data ?? []), [query.data]);
  return {
    groups,
    error: query.error ? recipeApiError(query.error, "Could not load modifiers.") : null,
  };
}
