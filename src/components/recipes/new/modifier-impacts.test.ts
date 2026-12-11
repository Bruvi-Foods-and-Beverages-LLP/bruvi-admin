import { describe, expect, it } from "vitest";
import {
  addRowToAllSizes,
  buildModifierImpacts,
  modifierScaleValue,
  setRowScaleAcrossSizes,
  type RecipeIngredientRow,
  type RecipeScaleGroup,
  type RecipeSizeConfig,
} from "./types";

const sizes: RecipeSizeConfig[] = [
  { id: "regular", name: "Regular", volumeLabel: "250 ml", enabled: true, priceInr: 220 },
  { id: "large", name: "Large", volumeLabel: "350 ml", enabled: true, priceInr: 280 },
  { id: "jumbo", name: "Jumbo", volumeLabel: "480 ml", enabled: true, priceInr: 320 },
];
const sweetness: RecipeScaleGroup = {
  id: "g-sweet",
  name: "Sweetness",
  value: "MOD:g-sweet",
  hint: null,
  kind: "level",
  options: [
    { id: "none", name: "None", multiplier: 0, isDefault: false, pricePaise: 0, ticket: "None sweet" },
    { id: "less", name: "Less", multiplier: 0.6, isDefault: false, pricePaise: 0, ticket: "Less sweet" },
    { id: "regular", name: "Regular", multiplier: 1, isDefault: true, pricePaise: 0, ticket: "Regular sweet" },
    { id: "extra", name: "Extra", multiplier: 1.4, isDefault: false, pricePaise: 2000, ticket: "Extra sweet" },
  ],
};
const milk: RecipeIngredientRow = {
  id: "milk",
  ingredientId: "ing-milk",
  inventoryCode: "DY-CM",
  name: "Condensed milk",
  scalesWith: "Fixed",
  qty: 20,
  unit: "ml",
  unitCostPerUnit: 0.5,
};

describe("How modifiers change the cup", () => {
  const added = addRowToAllSizes({}, sizes, "large", milk); // 14 / 20 / 27 ml

  it("stays empty until an ingredient scales with a modifier", () => {
    expect(buildModifierImpacts(sizes, added, [sweetness])).toEqual([]);
  });

  it("setting Scales with on one size sets it on that ingredient in every size", () => {
    const bound = setRowScaleAcrossSizes(added, "large", "milk", modifierScaleValue("g-sweet"));
    expect(Object.values(bound).map((rows) => rows[0]!.scalesWith)).toEqual(Array(3).fill("MOD:g-sweet"));
  });

  it("shows each choice for every size, in whole units, with the extra cost of paid choices", () => {
    const bound = setRowScaleAcrossSizes(added, "large", "milk", modifierScaleValue("g-sweet"));
    const [impact] = buildModifierImpacts(sizes, bound, [sweetness]);
    expect(impact!.ingredientLabel).toBe("Condensed milk, ml · Regular / Large / Jumbo");
    expect(impact!.options).toEqual([
      // Every size gets the same amount, so one figure is shown.
      { label: "None", qtyLabel: "0", isDefault: false, deltaCostLabel: undefined },
      { label: "Less", qtyLabel: "8 / 12 / 16", isDefault: false, deltaCostLabel: undefined },
      { label: "Regular", qtyLabel: "14 / 20 / 27", isDefault: true, deltaCostLabel: undefined },
      { label: "Extra", qtyLabel: "20 / 28 / 38", isDefault: false, deltaCostLabel: "+₹3.00 / 4.00 / 5.50" },
    ]);
  });

  it("shows one figure when only one size is on", () => {
    const one = [sizes[1]!];
    const bound = setRowScaleAcrossSizes(added, "large", "milk", modifierScaleValue("g-sweet"));
    const [impact] = buildModifierImpacts(one, bound, [sweetness]);
    expect(impact!.ingredientLabel).toBe("Condensed milk, ml");
    expect(impact!.options.map((o) => o.qtyLabel)).toEqual(["0", "12", "20", "28"]);
  });
});
