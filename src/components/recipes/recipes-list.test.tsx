import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiClientError } from "@/lib/api/client";
import { RecipesApi } from "@/lib/api/recipes";
import { setFilterStation } from "@/store/slices/recipes-slice";
import { pending, renderWithProviders } from "@/test/render";
import type { RecipeItem, RecipeListResponse } from "@/types/recipes";
import { RecipesTable } from "./recipes-table";
import { RecipesFilterBar } from "./recipes-filter-bar";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/recipes",
  useSearchParams: () => new URLSearchParams(),
}));

function recipe(overrides: Partial<RecipeItem> = {}): RecipeItem {
  return {
    id: "r1",
    name: "Salted Cream Cold Brew",
    sku: "VN-SCCB",
    category: "Vietnamese",
    station: "Bar",
    version: "v4 live",
    sizes: "Regular · Large",
    costPerServe: 54.2,
    sellingPrice: 280,
    margin: 80.6,
    targetMargin: 75,
    changed: "Mon 5 Oct",
    changedDate: "2026-10-05T00:00:00Z",
    owner: "Asha K.",
    status: "LIVE",
    statusLabel: "Live",
    image: null,
    ...overrides,
  };
}

function list(recipes: RecipeItem[], overrides: Partial<RecipeListResponse> = {}): RecipeListResponse {
  return {
    recipes,
    metrics: { totalCount: recipes.length, draftsCount: 0, avgMargin: 80.6, targetMargin: 75, updatedAt: "2026-12-10T04:30:00Z" },
    total: recipes.length,
    page: 1,
    limit: 9,
    totalPages: 1,
    categories: ["Vietnamese"],
    stations: ["Bar"],
    owners: ["Asha K."],
    ...overrides,
  };
}

/** A030 keeps its header, filter bar and table header in every state; only the table body changes. */
function renderList() {
  return renderWithProviders(
    <>
      <RecipesFilterBar />
      <RecipesTable />
    </>
  );
}

function expectFrame() {
  for (const label of ["Recipe", "Version", "Sizes", "Cost/serve", "Margin", "Status"]) {
    expect(screen.getByRole("columnheader", { name: label })).toBeInTheDocument();
  }
}

describe("A030 recipe list", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("shows skeleton rows inside the real table while loading", () => {
    vi.spyOn(RecipesApi, "getRecipes").mockReturnValue(pending());
    renderList();
    expectFrame();
    expect(screen.getAllByRole("status", { name: "Loading" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("lists recipes with cost, margin and status once loaded", async () => {
    vi.spyOn(RecipesApi, "getRecipes").mockResolvedValue(
      list([recipe(), recipe({ id: "r2", name: "Coconut Coffee", sku: "VN-COCO", status: "IN_REVIEW", statusLabel: "Awaiting approval" })])
    );
    renderList();
    expect(await screen.findByText("Salted Cream Cold Brew")).toBeInTheDocument();
    expect(screen.getByText("Coconut Coffee")).toBeInTheDocument();
    expect(screen.getByText("Awaiting approval")).toBeInTheDocument();
    expectFrame();
    expect(screen.queryByRole("status", { name: "Loading" })).not.toBeInTheDocument();
  });

  it("explains an empty catalogue in the same frame", async () => {
    vi.spyOn(RecipesApi, "getRecipes").mockResolvedValue(list([]));
    renderList();
    expect(await screen.findByText("No recipes yet")).toBeInTheDocument();
    expectFrame();
  });

  it("offers to clear filters when filters hide every recipe", async () => {
    const getRecipes = vi.spyOn(RecipesApi, "getRecipes").mockResolvedValue(list([]));
    const { store } = renderList();
    act(() => {
      store.dispatch(setFilterStation("Kitchen"));
    });
    expect(await screen.findByText("No recipes match these filters")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(store.getState().recipes.filters.station).toBe("ALL");
    // The unfiltered list is still fresh in the cache: no second request for it.
    expect(await screen.findByText("No recipes yet")).toBeInTheDocument();
    expect(getRecipes).toHaveBeenCalledTimes(2);
  });

  it("shows the server's reason with Retry, and recovers", async () => {
    const getRecipes = vi
      .spyOn(RecipesApi, "getRecipes")
      .mockRejectedValueOnce(new ApiClientError(403, { message: "You cannot see recipes", statusCode: 403 } as never))
      .mockResolvedValue(list([recipe()]));
    renderList();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Could not load recipes");
    expect(alert).toHaveTextContent("You cannot see recipes");
    expectFrame();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByText("Salted Cream Cold Brew")).toBeInTheDocument());
    expect(getRecipes).toHaveBeenCalledTimes(2);
  });
});
