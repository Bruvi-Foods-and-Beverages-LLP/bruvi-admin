"use client";

import { useEffect, useState } from "react";
import { useAppSelector } from "@/store";
import { DEFAULT_RECIPE_PAGE_SIZE, useRecipeList } from "@/lib/recipes/queries";
import type { RecipeListResponse } from "@/types/recipes";

const EMPTY_LIST: RecipeListResponse = {
  recipes: [],
  metrics: { totalCount: 0, draftsCount: 0, avgMargin: 0, targetMargin: 75, updatedAt: "" },
  total: 0,
  page: 1,
  limit: DEFAULT_RECIPE_PAGE_SIZE,
  totalPages: 1,
  categories: [],
  stations: [],
  owners: [],
};

/**
 * The A030 list for the filters and page held in the store. The filter bar and the table both
 * call this; React Query dedupes them into one request per filter/page combination.
 */
export function useRecipeListFromStore() {
  const { filters, page } = useAppSelector((state) => state.recipes);
  const [search, setSearch] = useState(filters.search);
  useEffect(() => {
    const pending = setTimeout(() => setSearch(filters.search), 250);
    return () => clearTimeout(pending);
  }, [filters.search]);
  const query = useRecipeList({ ...filters, search }, page, DEFAULT_RECIPE_PAGE_SIZE, true);
  return {
    filters,
    page,
    data: query.data ?? EMPTY_LIST,
    hasData: query.data !== undefined,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}
