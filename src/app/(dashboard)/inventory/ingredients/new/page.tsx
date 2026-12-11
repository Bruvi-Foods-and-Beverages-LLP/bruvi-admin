import type { Metadata } from "next";
import { IngredientEditorPage } from "@/components/inventory/ingredients/ingredient-editor";

export const metadata: Metadata = { title: "New ingredient · Inventory · BRUVI HQ" };

export default function NewIngredientPage() {
  return <IngredientEditorPage />;
}
