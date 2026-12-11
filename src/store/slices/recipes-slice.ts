import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { RecipeFilters } from "@/types/recipes";

/**
 * A030 list UI state only (filters and page). The rows, counts and KPIs are server state and
 * live in React Query: see `useRecipeList` in `@/lib/recipes/queries`.
 */
export interface RecipesState {
  filters: RecipeFilters;
  page: number;
}

const initialFilters: RecipeFilters = {
  search: "",
  tab: "ALL",
  category: "ALL",
  station: "ALL",
  owner: "ALL",
};

const initialState: RecipesState = {
  filters: initialFilters,
  page: 1,
};

export const recipesSlice = createSlice({
  name: "recipes",
  initialState,
  reducers: {
    setFilterSearch(state, action: PayloadAction<string>) {
      state.filters.search = action.payload;
      state.page = 1;
    },
    setFilterTab(state, action: PayloadAction<"ALL" | "DRAFTS">) {
      state.filters.tab = action.payload;
      state.page = 1;
    },
    setFilterCategory(state, action: PayloadAction<string>) {
      state.filters.category = action.payload;
      state.page = 1;
    },
    setFilterStation(state, action: PayloadAction<string>) {
      state.filters.station = action.payload;
      state.page = 1;
    },
    setFilterOwner(state, action: PayloadAction<string>) {
      state.filters.owner = action.payload;
      state.page = 1;
    },
    resetFilters(state) {
      state.filters = initialFilters;
      state.page = 1;
    },
    setPage(state, action: PayloadAction<number>) {
      state.page = action.payload;
    },
  },
});

export const {
  setFilterSearch,
  setFilterTab,
  setFilterCategory,
  setFilterStation,
  setFilterOwner,
  resetFilters,
  setPage,
} = recipesSlice.actions;

export default recipesSlice.reducer;
