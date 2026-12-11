import type { Metadata } from "next";
import { IngredientCatalogView } from "@/components/inventory/ingredients/ingredient-catalog-view";

export const metadata: Metadata = { title: "Ingredients · Inventory · BRUVI HQ" };

export default function IngredientsPage() {
  return <IngredientCatalogView />;
}
