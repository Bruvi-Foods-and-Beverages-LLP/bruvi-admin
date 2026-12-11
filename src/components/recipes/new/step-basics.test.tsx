import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { RecipeOptions } from "@/types/recipes";
import { StepBasics } from "./step-basics";
import { createInitialDraft, type NewRecipeDraft } from "./types";

vi.mock("@/lib/api/catalog", () => ({
  CatalogApi: {
    getCategories: vi.fn().mockResolvedValue([]),
    getProducts: vi.fn().mockResolvedValue({ data: [], meta: { totalPages: 1 } }),
    getProductById: vi.fn(),
  },
}));

const options = {
  currentUser: { name: "Asha Kumar", role: "Admin", initials: "AK" },
  owners: [
    { name: "Asha Kumar", role: "Admin" },
    { name: "Ravi Menon", role: "Store Manager" },
    { name: "Neha P", role: "Barista" },
  ],
  kdsStations: [
    { label: "Bar", station: "Bar", name: "Bar 1 · Drinks" },
    { label: "Kitchen", station: "Kitchen", name: "Kitchen · Bites" },
  ],
  stations: ["Bar", "Kitchen"],
  categories: [],
  outlets: [],
  linkedProducts: [],
} as unknown as RecipeOptions;

function Harness({ start }: { start: NewRecipeDraft }) {
  const [draft, setDraft] = React.useState(start);
  return (
    <StepBasics
      draft={draft}
      onChange={setDraft}
      onSelectStartFrom={() => undefined}
      options={options}
      copySources={[]}
      onCopyFrom={() => undefined}
      onCreateCategory={() => undefined}
      copiedIngredientCount={0}
      takenCodes={new Set()}
      errors={{}}
    />
  );
}

const optionTexts = (select: HTMLElement) => within(select).getAllByRole("option").map((o) => o.textContent);

describe("A030.1 station and owner", () => {
  it("offers only Bar and Kitchen, starting at the Bar", async () => {
    render(<Harness start={createInitialDraft()} />);
    const station = screen.getByLabelText("Station");
    expect(optionTexts(station)).toEqual(["Bar", "Kitchen"]);
    expect(station).toHaveValue("Bar");
  });

  it("offers only active staff and admins as owners, defaulting to you, with no free-text owner", () => {
    render(<Harness start={createInitialDraft()} />);
    const owner = screen.getByLabelText("Owner");
    expect(optionTexts(owner)).toEqual(["Asha Kumar · Admin (you)", "Ravi Menon · Store Manager", "Neha P · Barista"]);
    expect(owner).toHaveValue("Asha Kumar · Admin");
    expect(screen.queryByText("Someone else…")).not.toBeInTheDocument();
  });

  it("replaces an old recipe's station and non-staff owner with valid choices", () => {
    render(
      <Harness start={{ ...createInitialDraft(), station: "Kitchen", stationDetail: "Kitchen · Press 1", owner: "Tran L. · R&D" }} />
    );
    expect(screen.getByLabelText("Station")).toHaveValue("Kitchen");
    expect(optionTexts(screen.getByLabelText("Station"))).toEqual(["Bar", "Kitchen"]);
    expect(screen.getByLabelText("Owner")).toHaveValue("Asha Kumar · Admin");
    expect(screen.queryByText("Tran L. · R&D")).not.toBeInTheDocument();
  });
});
