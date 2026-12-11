import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { RecipesPageHeader } from "./recipes-page-header";

describe("A030 header", () => {
  it("New recipe goes straight to the product recipe wizard, with no prep choice", () => {
    render(<RecipesPageHeader />);
    expect(screen.getByRole("link", { name: "New recipe" })).toHaveAttribute("href", "/recipes/new");
    expect(screen.queryByText("Prep recipe")).not.toBeInTheDocument();
    expect(screen.queryByText("Product recipe")).not.toBeInTheDocument();
  });
});
