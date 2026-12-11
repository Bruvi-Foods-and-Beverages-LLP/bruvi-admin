import { afterEach, describe, expect, it, vi } from "vitest";
import type { RecipeDetailItem } from "@/types/recipes";
import { apiClient } from "@/lib/api/client";
import { RecipesApi, type CreateRecipePayload } from "@/lib/api/recipes";
import { detailToNewRecipeDraft, isNewRecipeDraft, type RecipeSizeConfig } from "./types";

const RECIPE_ID = "11111111-1111-4111-8111-111111111111";
const V1 = "33333333-3333-4333-8333-333333333333";

function savedDraft(overrides: Partial<RecipeDetailItem> = {}): RecipeDetailItem {
  return {
    id: RECIPE_ID,
    name: "Salt Coffee",
    sku: "VN-SALT",
    category: "",
    station: "Bar",
    stationDetail: "Bar",
    owner: "Asha Kumar",
    ownerRole: "Bev R&D",
    productId: null,
    image: null,
    targetMargin: 72,
    description: "Salted cream on phin coffee",
    servedHot: false,
    servedIced: true,
    versionId: V1,
    versionNumber: 1,
    versions: [{ id: V1, versionNumber: 1, versionTag: "v1 draft", status: "DRAFT" }],
    sizesFormulations: [
      {
        code: "large",
        label: "Large · 350 ml",
        shortLabel: "Large",
        volumeMl: 350,
        menuPrice: 280,
        costPerServe: 0,
        marginPercentage: 0,
        yield: "1 × 350 ml",
        subtitle: "",
        ingredients: [],
      },
    ],
    method: { stepsCount: 0, targetMakeTime: "1:30", targetMakeTimeSeconds: 90, prepNotes: null, steps: [] },
    wizard: {
      startedFrom: "BLANK",
      startedFromLabel: null,
      launch: { mode: "PILOT", outletIds: ["o-1"], pilotDays: 14, startAt: null },
      approverNote: "Ready for tasting",
      baristasConfirmMethod: true,
      trainingVideoUrl: null,
      submittedAt: null,
      createdAt: "2026-12-10T05:00:00.000Z",
      createdBy: "Asha Kumar",
    },
    ...overrides,
  } as RecipeDetailItem;
}

const catalogSizes: RecipeSizeConfig[] = [
  { id: "regular", name: "Regular", volumeLabel: "250 ml", enabled: true, priceInr: 0 },
  { id: "large", name: "Large", volumeLabel: "350 ml", enabled: true, priceInr: 280 },
  { id: "jumbo", name: "Jumbo", volumeLabel: "480 ml", enabled: true, priceInr: 0 },
];

describe("reopening a saved new-recipe draft", () => {
  it("brings back what was saved, keeping its choices rather than the defaults", () => {
    const draft = detailToNewRecipeDraft(savedDraft(), catalogSizes);
    expect(draft).toMatchObject({
      name: "Salt Coffee",
      code: "VN-SALT",
      codeTouched: true,
      category: "",
      owner: "Asha Kumar · Bev R&D",
      description: "Salted cream on phin coffee",
      servedHot: false,
      servedIced: true,
      targetMarginPercent: 72,
      launchMode: "pilot",
      launchOutletIds: ["o-1"],
      launchPilotDays: 14,
      approverNote: "Ready for tasting",
    });
    // The saved size stays on; catalog sizes it did not use come back switched off.
    expect(draft.sizes.map((s) => [s.id, s.enabled])).toEqual([
      ["large", true],
      ["regular", false],
      ["jumbo", false],
    ]);
  });

  it("only treats an unsubmitted, single v1 as the wizard's draft", () => {
    expect(isNewRecipeDraft(savedDraft())).toBe(true);
    expect(isNewRecipeDraft(savedDraft({ versions: [{ id: V1, versionNumber: 1, versionTag: "v1", status: "IN_REVIEW" }] }))).toBe(false);
    expect(
      isNewRecipeDraft(
        savedDraft({
          versions: [
            { id: "v1", versionNumber: 1, versionTag: "v1", status: "LIVE" },
            { id: "v2", versionNumber: 2, versionTag: "v2 draft", status: "DRAFT" },
          ],
        })
      )
    ).toBe(false);
  });
});

describe("draft routes", () => {
  afterEach(() => vi.restoreAllMocks());
  const payload = { name: "Salt Coffee", sku: "VN-SALT" } as CreateRecipePayload;

  it("creates the draft on the first save and updates it in place afterwards", async () => {
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ id: RECIPE_ID, versionId: V1, status: "DRAFT" });
    const put = vi.spyOn(apiClient, "put").mockResolvedValue({ id: RECIPE_ID, versionId: V1, status: "DRAFT" });
    await RecipesApi.saveNewRecipeDraft(payload);
    expect(post).toHaveBeenCalledWith("/admin/recipes/drafts", payload);
    await RecipesApi.saveNewRecipeDraft(payload, { recipeId: RECIPE_ID, versionId: V1 });
    expect(put).toHaveBeenCalledWith(`/admin/recipes/${RECIPE_ID}/drafts/${V1}`, payload);
  });

  it("submits the saved draft instead of creating a second recipe", async () => {
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ id: RECIPE_ID, versionId: V1, message: "Sent" });
    await RecipesApi.submitNewRecipeDraft({ recipeId: RECIPE_ID, versionId: V1 }, payload);
    expect(post).toHaveBeenCalledWith(`/admin/recipes/${RECIPE_ID}/drafts/${V1}/submit`, payload);
  });
});
