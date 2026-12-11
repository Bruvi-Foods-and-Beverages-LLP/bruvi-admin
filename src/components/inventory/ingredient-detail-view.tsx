"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { FormCard } from "@/components/ui/form-card";
import { TabBar } from "@/components/ui/tab-bar";
import { apiClient } from "@/lib/api/client";
import { formatIngredientCost, INGREDIENT_PATH, type IngredientStock, type IngredientWorkspace } from "@/lib/inventory/ingredients";
import { useInventory, useRefreshInventory } from "@/lib/inventory/use-inventory";
import { InventoryDetailHeader } from "./inventory-header-and-tabs";
import { InventoryEmptyState, InventoryQueryState } from "./inventory-query-state";
import { allergenLabel } from "@/lib/inventory/allergens";
import { stockUnitLabel } from "@/lib/inventory/stock-units";
import { IngredientCostDrawer, IngredientRuleDrawer } from "./ingredients/ingredient-settings-drawers";
import { IngredientHistoryPanel, IngredientStockPanel, IngredientSupplyPanel, IngredientUsagePanel } from "./ingredients/ingredient-workspace-tables";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tabs = [
  { id: "details", label: "Details" },
  { id: "stock", label: "Stock & reorder" },
  { id: "usage", label: "Used in" },
  { id: "supply", label: "Suppliers & lots" },
  { id: "history", label: "History" },
] as const;
type Tab = typeof tabs[number]["id"];

export function IngredientDetailView({ ingredientId, store }: { ingredientId: string; store?: string }) {
  const valid = UUID_RE.test(ingredientId);
  const query = useInventory<IngredientWorkspace>(`ingredients/${encodeURIComponent(ingredientId)}/workspace`, valid);
  if (!valid || /ingredient not found/i.test(query.error?.message ?? "")) {
    return (
      <div className="flex flex-col gap-5 pb-12">
        <InventoryDetailHeader breadcrumb="Inventory / Ingredients" title="Ingredient detail" active="ingredients" />
        <Card className="rounded-[16px] shadow-none">
          <InventoryEmptyState title="Ingredient not found" description="Open an ingredient from the registry."
            actionLabel="Back to ingredients" actionHref="/inventory/ingredients" />
        </Card>
      </div>
    );
  }
  if (!query.data) {
    return <InventoryQueryState title="Ingredient details" tab="ingredients" error={query.error} retry={query.refetch} />;
  }
  return <IngredientWorkspaceView key={ingredientId} data={query.data} store={store} />;
}

function IngredientWorkspaceView({ data, store }: { data: IngredientWorkspace; store?: string }) {
  const { ingredient, permissions } = data;
  const [tab, setTab] = useState<Tab>(store ? "stock" : "details");
  const [editor, setEditor] = useState<"cost" | "archive" | null>(null);
  const [rule, setRule] = useState<IngredientStock | null>(null);
  const refresh = useRefreshInventory();
  const changeStatus = useMutation({
    mutationFn: () => apiClient.patch(`${INGREDIENT_PATH}/${ingredient.id}`, {
      revision: ingredient.revision,
      ingredient: {
        name: ingredient.name, sku: ingredient.sku, unit: ingredient.unit,
        category: ingredient.category, density_g_per_ml: ingredient.density_g_per_ml,
        default_waste_percent: ingredient.default_waste_percent, is_allergen: !!ingredient.is_allergen,
        allergen_type: ingredient.allergen_type, reorder_level: ingredient.reorder_level,
        par_level: ingredient.par_level, is_active: !ingredient.is_active,
        reason: ingredient.is_active ? "Ingredient archived" : "Ingredient restored",
      },
    }),
    onSuccess: async () => { await refresh(); setEditor(null); },
  });
  const storeParam = store && UUID_RE.test(store) ? `&store=${encodeURIComponent(store)}` : "";
  const unitLabel = stockUnitLabel(ingredient.unit);
  const fields = [
    ["SKU", ingredient.sku], ["Base unit", unitLabel], ["Category", ingredient.category],
    ["Default PAR", ingredient.par_level ?? ingredient.reorder_level],
    ["Default reorder point", ingredient.reorder_level],
    ["Waste allowance", ingredient.default_waste_percent == null ? null : `${ingredient.default_waste_percent}%`],
    ["Density", ingredient.density_g_per_ml == null ? null : `${ingredient.density_g_per_ml} g/ml`],
    ["Allergen", ingredient.is_allergen ? allergenLabel(ingredient.allergen_type) : "None"],
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-5 pb-12">
      <InventoryDetailHeader breadcrumb={`Inventory / Ingredients / ${ingredient.sku}`} title={ingredient.name} active="ingredients"
        actions={<>
          {ingredient.is_active && storeParam && (
            <Button asChild size="compact" variant="workspace"><Link href={`/inventory/adjust?item=${ingredient.id}${storeParam}`}>Adjust stock</Link></Button>
          )}
          {permissions.manage && (
            <Button asChild size="compact"><Link href={`/inventory/ingredients/${ingredient.id}/edit${storeParam ? `?${storeParam.slice(1)}` : ""}`}>Edit ingredient</Link></Button>
          )}
        </>}
      />
      <TabBar items={tabs} activeId={tab} onChange={setTab} ariaLabel="Ingredient details" />
      {tab === "details" && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <FormCard title="Ingredient details" action={<Badge variant={ingredient.is_active ? "success" : "outline"}>{ingredient.is_active ? "Active" : "Archived"}</Badge>}>
            <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              {fields.map(([label, val]) => (
                <div key={label}>
                  <dt className="text-caption text-text-secondary">{label}</dt>
                  <dd className="mt-1 text-label">{val ?? "—"}</dd>
                </div>
              ))}
            </dl>
            {permissions.manage && (
              <Button size="compact" variant="workspace" className="mt-5" onClick={() => { changeStatus.reset(); setEditor("archive"); }}>
                {ingredient.is_active ? "Archive ingredient" : "Restore ingredient"}
              </Button>
            )}
          </FormCard>
          <FormCard title="Standard cost" description={data.prepCost ? "Calculated when the linked prep recipe is published." : undefined}
            action={permissions.cost && ingredient.is_active && !data.prepCost
              ? <Button size="compact" variant="workspace" onClick={() => setEditor("cost")}>Edit cost</Button> : undefined}>
            <p className="text-title tnum">{formatIngredientCost(ingredient.cost_paise)} / {unitLabel}</p>
            <Button size="compact" variant="ghost" className="mt-3" onClick={() => setTab("history")}>View cost history</Button>
          </FormCard>
        </div>
      )}
      {tab === "stock" && <IngredientStockPanel data={data} store={store} onRule={setRule} />}
      {tab === "usage" && <IngredientUsagePanel rows={data.usedIn} />}
      {tab === "supply" && <IngredientSupplyPanel data={data} />}
      {tab === "history" && <IngredientHistoryPanel rows={data.history} />}

      {editor === "cost" && <IngredientCostDrawer ingredient={ingredient} onClose={() => setEditor(null)} />}
      {editor === "archive" && (
        <ConfirmationDialog title={ingredient.is_active ? "Archive ingredient" : "Restore ingredient"}
          description={ingredient.is_active ? `Archive ${ingredient.name} and keep its ingredient history.` : `Restore ${ingredient.name} to the active registry.`}
          confirmLabel={ingredient.is_active ? "Archive ingredient" : "Restore ingredient"}
          onConfirm={() => changeStatus.mutate()} onCancel={() => setEditor(null)}
          busy={changeStatus.isPending} error={changeStatus.error?.message} />
      )}
      {rule && <IngredientRuleDrawer ingredient={ingredient} stock={rule} onClose={() => setRule(null)} />}
    </div>
  );
}
