import { describe, expect, it } from "vitest";
import {
  addRowToAllSizes,
  computeIngredientCost,
  ratioLabel,
  scaleQty,
  setRowQtyAcrossSizes,
  computeVolumeRatio,
  type RecipeIngredientRow,
  type RecipeSizeConfig,
} from "./types";

const sizes: RecipeSizeConfig[] = [
  { id: "regular", name: "Regular", volumeLabel: "250 ml", enabled: true, priceInr: 220 },
  { id: "large", name: "Large", volumeLabel: "350 ml", enabled: true, priceInr: 280 },
  { id: "jumbo", name: "Jumbo", volumeLabel: "480 ml", enabled: true, priceInr: 320 },
];
const [regular, large, jumbo] = sizes as [RecipeSizeConfig, RecipeSizeConfig, RecipeSizeConfig];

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

const qtyBySize = (bySize: Record<string, RecipeIngredientRow[]>) =>
  Object.fromEntries(Object.entries(bySize).map(([size, rows]) => [size, rows.map((r) => r.qty)]));

describe("scaling between sizes", () => {
  it("scales by cup volume to whole units, up and down the tiers", () => {
    expect(scaleQty(20, "ml", computeVolumeRatio(large, regular))).toBe(14); // 14.29
    expect(scaleQty(20, "ml", computeVolumeRatio(large, jumbo))).toBe(27); // 27.43
    expect(scaleQty(2, "pumps", computeVolumeRatio(large, jumbo))).toBe(3); // 2.74
    expect(scaleQty(2, "pumps", computeVolumeRatio(large, regular))).toBe(1); // 1.43
    expect(scaleQty(18, "g", computeVolumeRatio(regular, jumbo))).toBe(35); // 34.56
  });

  it("never scales a line down to nothing, and keeps whole items as they are", () => {
    expect(scaleQty(1, "g", computeVolumeRatio(jumbo, regular))).toBe(1);
    expect(scaleQty(1, "pcs", 1.9)).toBe(1);
    expect(scaleQty(0, "ml", 2)).toBe(0);
  });

  it("uses the exact ratio, showing it rounded", () => {
    expect(computeVolumeRatio(large, jumbo)).toBeCloseTo(1.3714, 3);
    expect(ratioLabel(computeVolumeRatio(large, jumbo))).toBe("×1.4");
  });
});

describe("adding a line", () => {
  it("adds it to every size, scaled, and costs each size from its own amount", () => {
    const bySize = addRowToAllSizes({}, sizes, "large", milk);
    expect(qtyBySize(bySize)).toEqual({ large: [20], regular: [14], jumbo: [27] });
    expect(bySize.large![0]!.qtyEdited).toBe(true);
    expect(bySize.regular![0]!.qtyEdited).toBe(false);
    expect(computeIngredientCost(bySize.jumbo![0]!)).toBeCloseTo(13.5);
    expect(new Set(Object.values(bySize).map((rows) => rows[0]!.id)).size).toBe(3);
  });

  it("leaves a size that already has the ingredient alone", () => {
    const start = { jumbo: [{ ...milk, id: "own", qty: 40, qtyEdited: true }] };
    const bySize = addRowToAllSizes(start, sizes, "large", milk);
    expect(qtyBySize(bySize)).toEqual({ jumbo: [40], large: [20], regular: [14] });
  });
});

describe("editing a size", () => {
  it("lets sizes still on the default follow, scaled", () => {
    const added = addRowToAllSizes({}, sizes, "large", milk);
    const next = setRowQtyAcrossSizes(added, sizes, "large", "milk", 30);
    expect(qtyBySize(next)).toEqual({ large: [30], regular: [21], jumbo: [41] });
  });

  it("keeps a size someone set by hand", () => {
    const added = addRowToAllSizes({}, sizes, "large", milk);
    const jumboRow = added.jumbo![0]!;
    const ownJumbo = setRowQtyAcrossSizes(added, sizes, "jumbo", jumboRow.id, 35);
    // Regular has not been set by hand, so it follows the latest edit: 35 ml × 250/480.
    expect(qtyBySize(ownJumbo)).toEqual({ large: [20], regular: [18], jumbo: [35] });
    const after = setRowQtyAcrossSizes(ownJumbo, sizes, "large", "milk", 10);
    expect(qtyBySize(after)).toEqual({ large: [10], regular: [7], jumbo: [35] });
  });
});
