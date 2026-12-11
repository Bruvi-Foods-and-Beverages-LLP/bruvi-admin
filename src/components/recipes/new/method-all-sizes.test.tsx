import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { StepMethodTraining } from "./step-method-training";
import {
  addRowToAllSizes,
  amountsLabel,
  buildStepsPayload,
  createInitialDraft,
  methodIngredients,
  usesLabelAcrossSizes,
  type NewRecipeDraft,
  type RecipeIngredientRow,
  type RecipeSizeConfig,
} from "./types";

vi.mock("@/lib/api/storage", () => ({ StorageApi: { uploadImage: vi.fn(), uploadVideo: vi.fn() } }));

const sizes: RecipeSizeConfig[] = [
  { id: "regular", name: "Regular", volumeLabel: "250 ml", enabled: true, priceInr: 220 },
  { id: "large", name: "Large", volumeLabel: "350 ml", enabled: true, priceInr: 280 },
  { id: "jumbo", name: "Jumbo", volumeLabel: "480 ml", enabled: true, priceInr: 320 },
];
const row = (id: string, name: string, qty: number, unit = "ml"): RecipeIngredientRow => ({
  id,
  ingredientId: `ing-${id}`,
  inventoryCode: id.toUpperCase(),
  name,
  scalesWith: "Fixed",
  qty,
  unit,
  unitCostPerUnit: 0.5,
});

const bySize = addRowToAllSizes(addRowToAllSizes({}, sizes, "large", row("milk", "Condensed milk", 20)), sizes, "large", row("cup", "Cup lid", 1, "pcs"));

function draftWith(steps: NewRecipeDraft["method"]): NewRecipeDraft {
  return { ...createInitialDraft(), name: "Salt Coffee", sizes, ingredientsBySize: bySize, method: steps };
}

describe("a method shared by every size", () => {
  it("lists each ingredient once with every size's amount", () => {
    const items = methodIngredients(sizes, bySize);
    expect(items.map((i) => [i.name, amountsLabel(i)])).toEqual([
      ["Condensed milk", "14 / 20 / 27 ml"],
      ["Cup lid", "1 pcs"],
    ]);
    expect(usesLabelAcrossSizes(["ing-milk", "ing-cup"], items)).toBe("Condensed milk 14 / 20 / 27 ml, Cup lid 1 pcs");
  });

  it("saves one step list whose uses cover every size, not just the open tab", () => {
    const steps = buildStepsPayload(
      [{ id: "s1", title: "Pour", instruction: "Milk first", timeSeconds: 10, station: "Bar", usesBindings: ["ing-milk"] }],
      sizes,
      bySize
    );
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({ usesIngredientIds: ["ing-milk"], usesLabel: "Condensed milk 14 / 20 / 27 ml" });
  });

  it("leaves switched-off sizes out of the amounts", () => {
    const twoSizes = sizes.map((s) => (s.id === "jumbo" ? { ...s, enabled: false } : s));
    const steps = buildStepsPayload([{ id: "s1", title: "Pour", instruction: "", timeSeconds: 0, station: "Bar", usesBindings: ["ing-milk"] }], twoSizes, bySize);
    expect(steps[0]!.usesLabel).toBe("Condensed milk 14 / 20 ml");
  });

  it("titles the card for all sizes whichever size tab was open", () => {
    render(
      <StepMethodTraining
        draft={draftWith([{ id: "s1", title: "Pour", instruction: "Milk first", timeSeconds: 10, station: "Bar", usesBindings: ["ing-milk"] }])}
        activeSize={sizes[2]!}
        onChange={() => undefined}
        scaleGroups={[]}
        kdsStations={[{ label: "Bar", station: "Bar", name: "Bar 1 · Drinks" }]}
      />
    );
    expect(screen.getByRole("heading", { name: "Method · All sizes" })).toBeInTheDocument();
    expect(screen.getByText(/Regular, Large, Jumbo · 1 step/)).toBeInTheDocument();
    expect(screen.getByText("Condensed milk 14 / 20 / 27 ml")).toBeInTheDocument();
    // The uses line sits under the step text, not in the fixed right-hand column it used to
    // overflow from (long ingredient lists ran over the title).
    const uses = screen.getByText("Condensed milk 14 / 20 / 27 ml");
    expect(uses.closest("div")).toContainElement(screen.getByText("Pour"));
    expect(uses.closest("div")?.className).toContain("min-w-0");
  });
});
