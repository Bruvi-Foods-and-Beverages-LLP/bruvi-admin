import { describe, expect, it } from "vitest";
import type { ModifierGroupDetail, ModifierOption } from "@/types/catalog";
import { buildModifierImpacts, scaleGroupsFrom, scaleLabel, scaleOptionsFor, type RecipeIngredientRow, type RecipeSizeConfig } from "./types";

// The catalog's customisations as GET /admin/catalog/modifiers/groups returns them (shared DB, Dec 2026).
let order = 0;
const opt = (id: string, name: string, extra: Partial<ModifierOption> = {}): ModifierOption => ({
  id, name, pricePaise: 0, isDefault: false, isAvailable: true, displayOrder: order++, maxQuantity: 1, recipeMultiplier: null, ...extra,
});
const group = (id: string, code: string, name: string, groupType: ModifierGroupDetail["groupType"], modifiers: ModifierOption[], extra: Partial<ModifierGroupDetail> = {}) =>
  ({
    id, code, name, groupType, modifiers, displayOrder: order++, minSelect: 0, maxSelect: 1, isRequired: false,
    displayStyle: "RADIO", unitLabel: null, includedQuantity: 0, maxLength: null, placeholder: null, hint: null,
    isActive: true, productCount: 0, parentOptionIds: [], metadata: {}, updatedAt: null, ...extra,
  }) as ModifierGroupDetail;

const catalog: ModifierGroupDetail[] = [
  group("g-size", "size", "Size", "CHOICE", [opt("regular", "Regular", { isDefault: true }), opt("large", "Large"), opt("jumbo", "Jumbo")]),
  group("g-temp", "temperature", "Temperature", "CHOICE", [opt("hot", "Hot"), opt("iced", "Iced", { isDefault: true })]),
  group("g-ice", "ice", "Ice", "LEVEL", [
    opt("ice-no", "No", { recipeMultiplier: 0 }), opt("ice-light", "Light", { recipeMultiplier: 0.6 }),
    opt("ice-reg", "Regular", { recipeMultiplier: 1, isDefault: true }), opt("ice-extra", "Extra", { recipeMultiplier: 1.4 }),
  ]),
  group("g-shots", "coffee_strength", "Coffee strength", "COUNT", [opt("shots", "Coffee shots", { maxQuantity: 4, pricePaise: 4000 })], { unitLabel: "shot", includedQuantity: 1 }),
  group("g-milk", "milk", "Milk", "CHOICE", [
    opt("condensed", "Condensed milk", { isDefault: true }), opt("oat", "Oat milk", { pricePaise: 5000 }),
    opt("almond", "Almond milk", { pricePaise: 5000 }), opt("whole", "Whole milk"),
  ]),
  group("g-flavours", "flavours", "Flavours", "COUNT", [
    opt("caramel", "Caramel syrup", { maxQuantity: 4, pricePaise: 3000 }), opt("vanilla", "Vanilla syrup", { maxQuantity: 4, pricePaise: 3000 }),
  ], { unitLabel: "pump", maxSelect: 3 }),
  group("g-notes", "special_instructions", "Special instructions", "TEXT", []),
];

describe("Scales with: every catalog customisation", () => {
  const groups = scaleGroupsFrom(catalog);
  const byName = (name: string) => groups.find((g) => g.name === name)!;

  it("offers each customisation except Size (the size tabs) and free text", () => {
    expect(scaleOptionsFor(groups).map((o) => o.label)).toEqual([
      "Fixed",
      "Temperature: Hot",
      "Temperature: Iced",
      "Ice",
      "Coffee strength",
      "Milk: Condensed milk",
      "Milk: Oat milk",
      "Milk: Almond milk",
      "Milk: Whole milk",
      "Flavours: Caramel syrup",
      "Flavours: Vanilla syrup",
    ]);
  });

  it("keeps level multipliers from the catalog", () => {
    expect(byName("Ice").options.map((o) => o.multiplier)).toEqual([0, 0.6, 1, 1.4]);
    expect(byName("Ice").value).toBe("MOD:g-ice");
  });

  it("scales a count per unit, from the free units to the maximum, charging only paid units", () => {
    const shots = byName("Coffee strength");
    expect(shots.options.map((o) => [o.name, o.multiplier, o.isDefault, o.pricePaise])).toEqual([
      ["1 shot", 1, true, 0],
      ["2 shots", 2, false, 4000],
      ["3 shots", 3, false, 8000],
      ["4 shots", 4, false, 12000],
    ]);
    const caramel = byName("Flavours: Caramel syrup");
    expect(caramel.value).toBe("OPT:caramel");
    expect(caramel.options[0]).toMatchObject({ name: "0 pumps", multiplier: 0, isDefault: true, ticket: "No caramel syrup" });
    expect(caramel.options[2]).toMatchObject({ name: "2 pumps", multiplier: 2, ticket: "Caramel syrup 2 pumps" });
  });

  it("uses a choice ingredient only while that option is picked", () => {
    const oat = byName("Milk: Oat milk");
    expect(oat.value).toBe("OPT:oat");
    expect(oat.options).toMatchObject([
      { name: "Oat milk", multiplier: 1, isDefault: false },
      { name: "Other milk", multiplier: 0, isDefault: true },
    ]);
    expect(byName("Temperature: Iced").options.map((o) => o.name)).toEqual(["Iced", "Hot"]);
  });

  it("shows each type in the modifier card per size", () => {
    const sizes: RecipeSizeConfig[] = [
      { id: "regular", name: "Regular", volumeLabel: "250 ml", enabled: true, priceInr: 220 },
      { id: "large", name: "Large", volumeLabel: "350 ml", enabled: true, priceInr: 280 },
    ];
    const row = (id: string, scalesWith: string, qty: number): RecipeIngredientRow =>
      ({ id, ingredientId: id, inventoryCode: id, name: id, scalesWith, qty, unit: "ml", unitCostPerUnit: 0.1, isPrep: false }) as RecipeIngredientRow;
    const bySize = {
      regular: [row("espresso", "MOD:g-shots", 30), row("oat", "OPT:oat", 100)],
      large: [row("espresso", "MOD:g-shots", 30), row("oat", "OPT:oat", 140)],
    };
    const impacts = buildModifierImpacts(sizes, bySize, groups);
    const shots = impacts.find((i) => i.modifierName === "Coffee strength")!;
    expect(shots.options.map((o) => o.qtyLabel)).toEqual(["30", "60", "90", "120"]);
    const oat = impacts.find((i) => i.modifierName === "Milk: Oat milk")!;
    expect(oat.options.map((o) => o.qtyLabel)).toEqual(["100 / 140", "0"]);
  });
});

describe("Scales with label", () => {
  const groups = scaleGroupsFrom(catalog);
  it("shows the customisation's name, never the stored id", () => {
    expect(scaleLabel("MOD:g-shots", groups)).toBe("Coffee strength");
    expect(scaleLabel("OPT:oat", groups)).toBe("Milk: Oat milk");
    expect(scaleLabel("FIXED", groups)).toBe("Fixed");
    expect(scaleLabel("SCALES_WITH_CUP", groups)).toBe("Cup size");
    expect(scaleLabel("", groups)).toBe("Fixed");
    expect(scaleLabel("MOD:deleted-group", groups)).toBe("Customisation (no longer in catalog)");
  });
});
