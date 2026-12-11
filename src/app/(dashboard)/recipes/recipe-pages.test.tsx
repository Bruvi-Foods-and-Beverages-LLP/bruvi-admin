import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiClientError } from "@/lib/api/client";
import { RecipesApi } from "@/lib/api/recipes";
import { pending, renderWithProviders } from "@/test/render";
import type { RecipeDetailItem, RecipeOptions, RecipeVersionComparison } from "@/types/recipes";
import RecipeDetailPage from "./[id]/page";
import RecipeVersionsPage from "./[id]/versions/page";

const RECIPE_ID = "11111111-1111-4111-8111-111111111111";

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "11111111-1111-4111-8111-111111111111" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/recipes/11111111-1111-4111-8111-111111111111",
  useSearchParams: () => new URLSearchParams(),
}));

const notFound = (message: string) => new ApiClientError(404, { message, statusCode: 404 } as never);

function detail(overrides: Partial<RecipeDetailItem> = {}): RecipeDetailItem {
  return {
    id: RECIPE_ID,
    name: "Salted Cream Cold Brew",
    sku: "VN-SCCB",
    category: "Vietnamese",
    station: "Bar",
    version: "v4 live",
    sizes: "Large",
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
    productId: null,
    versionId: "v4",
    versionNumber: 4,
    ownerRole: "Bev R&D",
    isArchived: false,
    activeSize: "large",
    sizesFormulations: [
      {
        code: "large",
        label: "Large · 450 ml",
        shortLabel: "Large",
        volumeMl: 450,
        menuPrice: 280,
        costPerServe: 54.2,
        marginPercentage: 80.6,
        yield: "1 × 450 ml",
        subtitle: "Large · 450 ml",
        ingredients: [
          { id: "i1", name: "Condensed milk", quantity: 30, unit: "ml", costPaise: 600, unitCostPaise: 20 },
          { id: "i2", name: "Cold brew concentrate", quantity: 120, unit: "ml", costPaise: 3600, unitCostPaise: 30 },
        ],
      },
    ],
    method: {
      stepsCount: 1,
      targetMakeTime: "1:30",
      targetMakeTimeSeconds: 90,
      prepNotes: null,
      steps: [{ stepNumber: "01", title: "Pour the milk", detail: "Pour 30 ml condensed milk into the cup." }],
    },
    allergensList: [{ label: "Dairy", type: "warning" }],
    flags: { isVegetarian: true, isVegan: false, containsDairy: true, containsNuts: false, containsGluten: false, caffeineMg: 180 },
    stationDetail: "Bar · KDS Bar 1",
    ownerDetail: "Bev R&D · Asha K.",
    liveVersionId: "v4",
    liveVersionNumber: 4,
    liveSinceText: "Live since Mon 5 Oct",
    liveStoresCount: 12,
    draftVersionId: null,
    draftVersionNumber: null,
    draftVersionLabel: null,
    pilotVersionId: null,
    versions: [{ id: "v4", versionNumber: 4, versionTag: "v4", status: "LIVE" }],
    mediaPreview: { imageUrl: null, videoDuration: null, photosCount: 0 },
    regularComparisonText: null,
    ...overrides,
  };
}

function comparison(overrides: Partial<RecipeVersionComparison> = {}): RecipeVersionComparison {
  return {
    recipeId: RECIPE_ID,
    recipeName: "Salted Cream Cold Brew",
    draftVersionId: "v5",
    draftVersionNumber: 5,
    draftStatus: "IN_REVIEW",
    liveVersionId: "v4",
    liveVersionNumber: 4,
    canApprove: true,
    canPublish: false,
    comparisonTitle: "v5 vs v4",
    statusBadge: "Awaiting approval",
    reasonForChange: { title: "Customers find it too sweet", description: "Pilot ratings 3.1 / 5", avgSweetness: 3.4, maxSweetness: 10 },
    sideBySide: {
      sizeTitle: "Side-by-side · Large 450 ml",
      subtitle: "1 ingredient changed",
      diffItems: [
        { id: "i1", name: "Condensed milk", v4LiveQty: "30 ml", v5DraftQty: "25 ml", deltaCostPaise: -100, deltaCostFormatted: "−₹1.00", isChanged: true, changeType: "changed" },
      ],
      v4CostPerServe: 54.2,
      v5CostPerServe: 52.9,
      deltaCostPerServe: -1.3,
      v4Margin: 80.6,
      v5Margin: 81.1,
      deltaMarginPt: 0.5,
      menuPrice: 280,
    },
    rolloutPlan: {
      title: "Phased rollout plan",
      subtitle: "Pilot first",
      steps: [{ stepNumber: 1, title: "Stage 1 · Pilot stores", subtitle: "Pick pilot stores when you publish", isCurrent: true, isCompleted: false }],
    },
    approvals: {
      title: "Approvals",
      items: [{ id: "a1", initials: "TL", name: "Tran L.", role: "Bev R&D", status: "APPROVED", dateText: "Approved Thu 1 Oct" }],
      methodNotice: "",
    },
    ...overrides,
  };
}

describe("A031 recipe detail", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("shows the page skeleton while loading", () => {
    vi.spyOn(RecipesApi, "getRecipeById").mockReturnValue(pending());
    renderWithProviders(<RecipeDetailPage />);
    expect(screen.getByRole("status", { name: "Loading recipe" })).toBeInTheDocument();
  });

  it("shows sizes, ingredients, method and allergens", async () => {
    vi.spyOn(RecipesApi, "getRecipeById").mockResolvedValue(detail());
    renderWithProviders(<RecipeDetailPage />);
    expect(await screen.findByRole("heading", { name: "Salted Cream Cold Brew" })).toBeInTheDocument();
    expect(screen.getByText("Condensed milk")).toBeInTheDocument();
    expect(screen.getByText("Cold brew concentrate")).toBeInTheDocument();
    expect(screen.getByText("Pour the milk")).toBeInTheDocument();
    expect(screen.queryByText("No method steps yet")).not.toBeInTheDocument();
  });

  it("keeps every card and explains what is missing for a recipe with no sizes or method", async () => {
    vi.spyOn(RecipesApi, "getRecipeById").mockResolvedValue(
      detail({ sizesFormulations: [], method: { stepsCount: 0, targetMakeTime: "—", targetMakeTimeSeconds: null, prepNotes: null, steps: [] } })
    );
    renderWithProviders(<RecipeDetailPage />);
    expect(await screen.findByText("No sizes or ingredients yet")).toBeInTheDocument();
    expect(screen.getByText("No method steps yet")).toBeInTheDocument();
    expect(screen.getAllByText("No sizes yet").length).toBeGreaterThan(0);
    expect(screen.getByText("No photo for this recipe yet")).toBeInTheDocument();
  });

  it("explains a failed load and retries", async () => {
    const get = vi
      .spyOn(RecipesApi, "getRecipeById")
      .mockRejectedValueOnce(notFound("Recipe 'VN-X' not found."))
      .mockResolvedValue(detail());
    renderWithProviders(<RecipeDetailPage />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Could not load this recipe");
    expect(alert).toHaveTextContent("Recipe 'VN-X' not found.");
    expect(screen.getByRole("heading", { name: "Recipe unavailable" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByText("Condensed milk")).toBeInTheDocument());
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe("A032 version comparison", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(RecipesApi, "getOptions").mockResolvedValue({ outlets: [] } as unknown as RecipeOptions);
  });

  it("shows the page skeleton while loading", () => {
    vi.spyOn(RecipesApi, "getRecipeVersionComparison").mockReturnValue(pending());
    renderWithProviders(<RecipeVersionsPage />);
    expect(screen.getAllByRole("status", { name: "Loading" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the reason, the per-ingredient diff and the sign-offs", async () => {
    vi.spyOn(RecipesApi, "getRecipeVersionComparison").mockResolvedValue(comparison());
    renderWithProviders(<RecipeVersionsPage />);
    expect(await screen.findByText("Customers find it too sweet")).toBeInTheDocument();
    expect(screen.getByText("Condensed milk")).toBeInTheDocument();
    expect(screen.getByText("Tran L.")).toBeInTheDocument();
  });

  it("keeps the cards when nothing has been rated or signed yet", async () => {
    vi.spyOn(RecipesApi, "getRecipeVersionComparison").mockResolvedValue(
      comparison({
        reasonForChange: { title: "", description: "", avgSweetness: null, maxSweetness: 10 },
        approvals: { title: "Approvals", items: [], methodNotice: "" },
      })
    );
    renderWithProviders(<RecipeVersionsPage />);
    expect(await screen.findByText("No reason given")).toBeInTheDocument();
    expect(screen.getByText("No ratings yet")).toBeInTheDocument();
    expect(screen.getByText("No sign-offs yet.")).toBeInTheDocument();
  });

  it("says there is nothing to compare when the recipe has no draft or pilot", async () => {
    vi.spyOn(RecipesApi, "getRecipeVersionComparison").mockRejectedValue(notFound("Recipe 'VN-SCCB' has no draft or pilot version to compare."));
    renderWithProviders(<RecipeVersionsPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("has no draft or pilot version");
  });
});
