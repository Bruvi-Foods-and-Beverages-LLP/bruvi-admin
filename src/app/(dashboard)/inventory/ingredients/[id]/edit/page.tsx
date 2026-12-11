import type { Metadata } from "next";
import { IngredientEditorPage } from "@/components/inventory/ingredients/ingredient-editor";

export const metadata: Metadata = { title: "Edit ingredient · Inventory · BRUVI HQ" };

export default async function EditIngredientPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ store?: string }>;
}) {
  const [{ id }, { store }] = await Promise.all([params, searchParams]);
  return <IngredientEditorPage id={id} store={store} />;
}
