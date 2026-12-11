"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { ApiClientError } from "@/lib/api/client";
import { RecipesApi } from "@/lib/api/recipes";
import { PrepRecipesApi } from "@/lib/api/prep-recipes";
import type { RecipeFilters } from "@/types/recipes";

/**
 * Recipes data layer (WP3). Every recipe screen reads through these hooks so a write in one
 * place refreshes every view of that recipe: mutations invalidate exactly the recipe they touch,
 * the list, and the form options.
 *
 * Key tree:
 *   ["recipes", "list", filters, page, limit, includePrep]
 *   ["recipes", "options"] · ["recipes", "ingredients"]
 *   ["recipes", "recipe", id, "detail" | "compare" | "history" | "pilot", versionId?]
 *   ["recipes", "prep", "list", search] · ["recipes", "prep", "options"] · ["recipes", "prep", "item", id, versionId?]
 */
export const DEFAULT_RECIPE_FILTERS: RecipeFilters = {
  search: "",
  tab: "ALL",
  category: "ALL",
  station: "ALL",
  owner: "ALL",
};
export const DEFAULT_RECIPE_PAGE_SIZE = 9;

export const recipeKeys = {
  all: ["recipes"] as const,
  lists: () => [...recipeKeys.all, "list"] as const,
  list: (filters: Partial<RecipeFilters>, page: number, limit: number, includePrep: boolean) =>
    [...recipeKeys.lists(), { ...DEFAULT_RECIPE_FILTERS, ...filters }, page, limit, includePrep] as const,
  options: () => [...recipeKeys.all, "options"] as const,
  ingredients: () => [...recipeKeys.all, "ingredients"] as const,
  recipe: (id: string) => [...recipeKeys.all, "recipe", id] as const,
  detail: (id: string, versionId?: string | null) => [...recipeKeys.recipe(id), "detail", versionId ?? null] as const,
  compare: (id: string, versionId?: string | null) => [...recipeKeys.recipe(id), "compare", versionId ?? null] as const,
  history: (id: string) => [...recipeKeys.recipe(id), "history"] as const,
  pilot: (id: string) => [...recipeKeys.recipe(id), "pilot"] as const,
  prep: () => [...recipeKeys.all, "prep"] as const,
  prepLists: () => [...recipeKeys.prep(), "list"] as const,
  prepList: (search: string) => [...recipeKeys.prepLists(), search] as const,
  prepOptions: () => [...recipeKeys.prep(), "options"] as const,
  prepItem: (id: string) => [...recipeKeys.prep(), "item", id] as const,
  prepDetail: (id: string, versionId?: string | null) => [...recipeKeys.prepItem(id), versionId ?? null] as const,
};

/** Form choices change rarely; the backend also caches them and answers 304 when unchanged. */
const OPTIONS_STALE_MS = 5 * 60 * 1000;
/** Recipe screens change under review and publish flows; refetch on revisit after 30 s. */
const RECIPE_STALE_MS = 30 * 1000;

/** Retry once on network or server errors; a 4xx (not found, forbidden) will not change on retry. */
function retryServerErrors(failureCount: number, error: unknown) {
  if (error instanceof ApiClientError && error.statusCode < 500) return false;
  return failureCount < 1;
}

// ── Queries ─────────────────────────────────────────────────────────────────

export function useRecipeList(filters: Partial<RecipeFilters>, page: number, limit = DEFAULT_RECIPE_PAGE_SIZE, includePrep = false) {
  return useQuery({
    queryKey: recipeKeys.list(filters, page, limit, includePrep),
    queryFn: () => RecipesApi.getRecipes(filters, page, limit, includePrep),
    staleTime: RECIPE_STALE_MS,
    retry: retryServerErrors,
    // Keep the current rows on screen while the next page or filter loads: no layout jump.
    placeholderData: keepPreviousData,
  });
}

export function useRecipeOptionsQuery() {
  return useQuery({ queryKey: recipeKeys.options(), queryFn: () => RecipesApi.getOptions(), staleTime: OPTIONS_STALE_MS, retry: retryServerErrors });
}

/** The options, from the cache when the page already loaded them. */
export function fetchRecipeOptions(client: QueryClient) {
  return client.fetchQuery({ queryKey: recipeKeys.options(), queryFn: () => RecipesApi.getOptions(), staleTime: OPTIONS_STALE_MS });
}

export function useIngredientsQuery() {
  return useQuery({
    queryKey: recipeKeys.ingredients(),
    queryFn: () => RecipesApi.getIngredients(),
    staleTime: OPTIONS_STALE_MS,
    retry: retryServerErrors,
  });
}

export function useRecipeDetail(id: string, versionId?: string | null) {
  return useQuery({
    queryKey: recipeKeys.detail(id, versionId),
    queryFn: () => RecipesApi.getRecipeById(id, versionId ?? undefined),
    staleTime: RECIPE_STALE_MS,
    retry: retryServerErrors,
    enabled: Boolean(id),
  });
}

export function useRecipeComparison(id: string, versionId?: string | null) {
  return useQuery({
    queryKey: recipeKeys.compare(id, versionId),
    queryFn: () => RecipesApi.getRecipeVersionComparison(id, versionId ?? undefined),
    staleTime: RECIPE_STALE_MS,
    retry: retryServerErrors,
    enabled: Boolean(id),
  });
}

export function useRecipeHistory(id: string) {
  return useQuery({
    queryKey: recipeKeys.history(id),
    queryFn: () => RecipesApi.getVersionHistory(id),
    staleTime: RECIPE_STALE_MS,
    retry: retryServerErrors,
    enabled: Boolean(id),
  });
}

export function useRecipePilot(id: string) {
  return useQuery({
    queryKey: recipeKeys.pilot(id),
    queryFn: () => RecipesApi.getPilot(id),
    staleTime: RECIPE_STALE_MS,
    retry: retryServerErrors,
    enabled: Boolean(id),
  });
}

export function usePrepList(search = "") {
  return useQuery({
    queryKey: recipeKeys.prepList(search),
    queryFn: () => PrepRecipesApi.list(search || undefined),
    staleTime: RECIPE_STALE_MS,
    retry: retryServerErrors,
    placeholderData: keepPreviousData,
  });
}

export function usePrepOptions() {
  return useQuery({ queryKey: recipeKeys.prepOptions(), queryFn: () => PrepRecipesApi.options(), staleTime: OPTIONS_STALE_MS, retry: retryServerErrors });
}

export function usePrepDetail(id: string, versionId?: string | null) {
  return useQuery({
    queryKey: recipeKeys.prepDetail(id, versionId),
    queryFn: () => PrepRecipesApi.detail(id, versionId ?? undefined),
    staleTime: RECIPE_STALE_MS,
    retry: retryServerErrors,
    enabled: Boolean(id),
  });
}

// ── Imperative reads (forms that seed local state once) ─────────────────────

/** Cached read of a recipe version; a warm cache (e.g. from a hover prefetch) answers instantly. */
export function fetchRecipeDetail(client: QueryClient, id: string, versionId?: string | null) {
  return client.fetchQuery({
    queryKey: recipeKeys.detail(id, versionId),
    queryFn: () => RecipesApi.getRecipeById(id, versionId ?? undefined),
    staleTime: RECIPE_STALE_MS,
  });
}

export function fetchPrepDetail(client: QueryClient, id: string, versionId?: string | null) {
  return client.fetchQuery({
    queryKey: recipeKeys.prepDetail(id, versionId),
    queryFn: () => PrepRecipesApi.detail(id, versionId ?? undefined),
    staleTime: RECIPE_STALE_MS,
  });
}

// ── Prefetch ────────────────────────────────────────────────────────────────

/** Warm the detail page while the pointer rests on a list row. */
export function prefetchRecipeDetail(client: QueryClient, id: string) {
  return client.prefetchQuery({
    queryKey: recipeKeys.detail(id, null),
    queryFn: () => RecipesApi.getRecipeById(id),
    staleTime: RECIPE_STALE_MS,
    retry: retryServerErrors,
  });
}

// ── Mutations ───────────────────────────────────────────────────────────────

/** What a recipe write can change: that recipe's screens, every list page, and form options. */
export function invalidateRecipe(client: QueryClient, recipeId?: string | null) {
  return Promise.all([
    recipeId ? client.invalidateQueries({ queryKey: recipeKeys.recipe(recipeId) }) : Promise.resolve(),
    client.invalidateQueries({ queryKey: recipeKeys.lists() }),
    client.invalidateQueries({ queryKey: recipeKeys.options() }),
  ]);
}

/** Prep writes change prep screens and the drinks that use the prep (their costs). */
export function invalidatePrep(client: QueryClient, prepId?: string | null) {
  return Promise.all([
    prepId ? client.invalidateQueries({ queryKey: recipeKeys.prepItem(prepId) }) : Promise.resolve(),
    client.invalidateQueries({ queryKey: recipeKeys.prepLists() }),
    client.invalidateQueries({ queryKey: [...recipeKeys.all, "recipe"] }),
    client.invalidateQueries({ queryKey: recipeKeys.lists() }),
  ]);
}

/**
 * A write against one recipe. `fn` does the API call; on success every view of the recipe
 * is invalidated before the returned promise resolves, so a navigation right after shows
 * fresh data.
 */
export function useRecipeMutation<TVars, TResult>(recipeId: string | null | undefined, fn: (vars: TVars) => Promise<TResult>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (result) => {
      const createdId = (result as { id?: unknown } | null)?.id;
      await invalidateRecipe(client, recipeId ?? (typeof createdId === "string" ? createdId : null));
    },
  });
}

export function usePrepMutation<TVars, TResult>(prepId: string | null | undefined, fn: (vars: TVars) => Promise<TResult>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (result) => {
      const savedId = (result as { id?: unknown } | null)?.id;
      await invalidatePrep(client, prepId ?? (typeof savedId === "string" ? savedId : null));
    },
  });
}
