import { describe, expect, it } from "vitest";
import type { RecipeOptions } from "@/types/recipes";
import { createInitialDraft, sizesFromOptions } from "./types";

const catalogSizes = [
  { code: "regular", label: "Regular · 250 ml", volumeMl: 250, pricePaise: 0, displayOrder: 0, usual: true },
  { code: "large", label: "Large · 350 ml", volumeMl: 350, pricePaise: 28000, displayOrder: 1, usual: true },
  { code: "jumbo", label: "Jumbo · 480 ml", volumeMl: 480, pricePaise: 0, displayOrder: 2, usual: true },
];

describe("a new recipe", () => {
  it("starts blank, served hot and iced", () => {
    const draft = createInitialDraft();
    expect(draft).toMatchObject({
      name: "",
      code: "",
      category: "",
      menuItem: "",
      description: "",
      startFrom: "blank",
      copiedFromRecipeId: "",
      photoUrl: "",
      sizes: [],
      ingredientsBySize: {},
      method: [],
      servedHot: true,
      servedIced: true,
    });
  });

  it("starts with every catalog size switched on, one tab each", () => {
    const sizes = sizesFromOptions({ sizes: catalogSizes } as unknown as RecipeOptions);
    expect(sizes.map((s) => [s.id, s.name, s.volumeLabel, s.enabled])).toEqual([
      ["regular", "Regular", "250 ml", true],
      ["large", "Large", "350 ml", true],
      ["jumbo", "Jumbo", "480 ml", true],
    ]);
    expect(sizes[1]!.priceInr).toBe(280);
  });

  it("has no sizes until the options arrive", () => {
    expect(sizesFromOptions(null)).toEqual([]);
  });
});
