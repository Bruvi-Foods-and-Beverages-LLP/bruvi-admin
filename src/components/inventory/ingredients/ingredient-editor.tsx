"use client";

import { useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { FormActionBar } from "@/components/ui/form-action-bar";
import { FormCard } from "@/components/ui/form-card";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { apiClient } from "@/lib/api/client";
import { INGREDIENT_PATH, type Ingredient, type IngredientCatalog, type IngredientWorkspace } from "@/lib/inventory/ingredients";
import { isPackagingStockUnit, isWholeStockUnit, stockUnitGroups, stockUnitLabel } from "@/lib/inventory/stock-units";
import { useInventory, useRefreshInventory } from "@/lib/inventory/use-inventory";
import { InventoryDetailHeader } from "../inventory-header-and-tabs";
import { InventoryEmptyState, InventoryQueryState } from "../inventory-query-state";

const REGISTRY = "/inventory/ingredients";
const SKU = /^[a-z0-9][a-z0-9._-]{0,63}$/i;

function value(form: FormData, field: string) {
  const entry = form.get(field);
  return typeof entry === "string" ? entry.trim() : "";
}

export function optionalNumber(form: FormData, field: string) {
  const entry = value(form, field);
  return entry === "" ? null : Number(entry);
}

export function IngredientEditorPage({ id, store }: { id?: string; store?: string }) {
  const endpoint = id ? `ingredients/${encodeURIComponent(id)}/workspace` : "ingredients?limit=1";
  const validId = !id || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const query = useInventory<IngredientCatalog | IngredientWorkspace>(endpoint, validId);
  const title = id ? "Edit ingredient" : "New ingredient";
  if (validId && !query.data) {
    return <InventoryQueryState title={title} tab="ingredients" error={query.error} retry={query.refetch} />;
  }
  if (!validId || !query.data?.permissions.manage) {
    return (
      <div className="flex flex-col gap-6">
        <InventoryDetailHeader breadcrumb="Inventory / Ingredients" title={title} active="ingredients" />
        <Card className="rounded-[16px] shadow-none">
          <InventoryEmptyState title="Ingredient editor unavailable" description="Open an ingredient from the registry or check your access." actionLabel="Back to ingredients" actionHref={REGISTRY} />
        </Card>
      </div>
    );
  }
  const ingredient = "ingredient" in query.data ? query.data.ingredient : undefined;
  return <IngredientEditor key={ingredient?.id ?? "new"} ingredient={ingredient} store={store} canCost={query.data.permissions.cost} />;
}

function IngredientEditor({ ingredient, canCost, store }: { ingredient?: Ingredient; canCost: boolean; store?: string }) {
  const refresh = useRefreshInventory();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [allergen, setAllergen] = useState(!!ingredient?.is_allergen);
  const [unit, setUnit] = useState(ingredient?.unit ?? "ML");
  const [name, setName] = useState(ingredient?.name ?? "");
  const [sku, setSku] = useState(ingredient?.sku ?? "");
  const [reorder, setReorder] = useState(ingredient?.reorder_level?.toString() ?? "");
  const [par, setPar] = useState(ingredient?.par_level?.toString() ?? "");
  const [cost, setCost] = useState("");
  const showCost = !ingredient && canCost;
  const unitLabel = stockUnitLabel(unit);
  const querySuffix = store ? `?store=${encodeURIComponent(store)}` : "";
  const detailHref = (id: string) => `${REGISTRY}/${id}${querySuffix}`;
  const attention = [
    !name.trim() && "Ingredient name",
    !SKU.test(sku.trim()) && "SKU",
    !reorder.trim() && "Default reorder point",
    par !== "" && Number(par) < Number(reorder) && "PAR must be at least the reorder point",
    showCost && !cost.trim() && "Standard cost",
  ].filter((field): field is string => Boolean(field));
  const save = useMutation({
    mutationFn: (form: FormData) => {
      const body = {
        name: name.trim(), sku: sku.trim(), unit,
        category: value(form, "category") || null, density_g_per_ml: optionalNumber(form, "density"),
        default_waste_percent: optionalNumber(form, "waste"),
        is_allergen: allergen, allergen_type: allergen ? value(form, "allergenType") : "NONE",
        reorder_level: Number(reorder), par_level: optionalNumber(form, "par"),
        ...(showCost ? { cost_paise: Number((Number(cost) * 100).toFixed(6)) } : {}),
        ...(!ingredient ? { reason: "Ingredient created" } : {}),
      };
      return ingredient
        ? apiClient.patch<Ingredient>(`${INGREDIENT_PATH}/${ingredient.id}`, { revision: ingredient.revision, ingredient: body })
        : apiClient.post<Ingredient>(INGREDIENT_PATH, body);
    },
    onSuccess: async (item) => {
      await refresh();
      router.push(detailHref(item.id));
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!save.isPending && attention.length === 0) save.mutate(new FormData(event.currentTarget));
  }

  const existingUnit = ingredient && !stockUnitGroups.some(group => group.units.some(([code]) => code === ingredient.unit));

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <InventoryDetailHeader breadcrumb={`Inventory / Ingredients${ingredient ? ` / ${ingredient.sku}` : ""}`}
        title={ingredient ? "Edit ingredient" : "New ingredient"} active="ingredients" />
      <form ref={formRef} onSubmit={submit} className="mx-auto flex w-full max-w-[1056px] flex-col gap-5">
        <fieldset disabled={save.isPending} className="flex min-w-0 flex-col gap-5">
          <FormCard title="Ingredient details">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Ingredient name" htmlFor="ingredient-name" required>
                <FormInput id="ingredient-name" value={name} onChange={event => setName(event.target.value)} maxLength={128} required />
              </FormField>
              <FormField label="SKU" htmlFor="ingredient-sku" required hint="Use letters, numbers, periods, underscores or hyphens.">
                <FormInput id="ingredient-sku" value={sku} onChange={event => setSku(event.target.value)} maxLength={64} required />
              </FormField>
              <FormField label="Base unit" htmlFor="ingredient-unit" required
                hint={isPackagingStockUnit(unit) ? "One stock unit is one sealed package. Set supplier pack conversions in Warehouse." : "Stock, recipe quantities, and standard cost use this unit."}>
                <FormSelect id="ingredient-unit" value={unit} onChange={event => setUnit(event.target.value)}>
                  {existingUnit && <option value={ingredient.unit}>{stockUnitLabel(ingredient.unit)}</option>}
                  {stockUnitGroups.map(group => (
                    <optgroup key={group.label} label={group.label}>
                      {group.units.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
                    </optgroup>
                  ))}
                </FormSelect>
              </FormField>
              <FormField label="Category" htmlFor="ingredient-category">
                <FormInput id="ingredient-category" name="category" defaultValue={ingredient?.category ?? ""} maxLength={64} />
              </FormField>
            </div>
          </FormCard>

          <FormCard title="Cost and stock rules">
            <div className="grid gap-5 sm:grid-cols-2">
              {showCost && (
                <FormField label={`Standard cost per ${unitLabel} (₹)`} htmlFor="ingredient-cost" required>
                  <FormInput id="ingredient-cost" type="number" min="0" max="10000000" step="0.00000001"
                    value={cost} onChange={event => setCost(event.target.value)} required />
                </FormField>
              )}
              <FormField label={`Default reorder point (${unitLabel})`} htmlFor="ingredient-reorder" required
                hint="Replenishment alerts can trigger at this quantity.">
                <FormInput id="ingredient-reorder" type="number" min="0" max="1000000000" step="1"
                  value={reorder} onChange={event => setReorder(event.target.value)} required />
              </FormField>
              <FormField label={`Default PAR target (${unitLabel})`} htmlFor="ingredient-par"
                hint="Leave blank to use the reorder point."
                error={par !== "" && Number(par) < Number(reorder) ? "Enter a target at or above the reorder point." : undefined}>
                <FormInput id="ingredient-par" name="par" type="number" min="0" max="1000000000" step={isWholeStockUnit(unit) ? "1" : "0.000001"}
                  value={par} onChange={event => setPar(event.target.value)} />
              </FormField>
            </div>
          </FormCard>

          <FormCard title="Handling and allergens">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Density (g/ml)" htmlFor="ingredient-density">
                <FormInput id="ingredient-density" name="density" type="number" min="0.001" max="999.999" step="0.001" defaultValue={ingredient?.density_g_per_ml ?? ""} />
              </FormField>
              <FormField label="Waste allowance (%)" htmlFor="ingredient-waste">
                <FormInput id="ingredient-waste" name="waste" type="number" min="0" max="99.99" step="0.01" defaultValue={ingredient?.default_waste_percent ?? ""} />
              </FormField>
              <div className="flex items-center justify-between gap-3 sm:col-span-2">
                <label htmlFor="ingredient-allergen-switch" className="text-label">Contains an allergen</label>
                <Switch id="ingredient-allergen-switch" checked={allergen} onCheckedChange={setAllergen} disabled={save.isPending} />
              </div>
              {allergen && (
                <FormField label="Allergen type" htmlFor="ingredient-allergen" required>
                  <FormInput id="ingredient-allergen" name="allergenType" defaultValue={ingredient?.is_allergen ? ingredient.allergen_type ?? "" : ""} maxLength={64} required />
                </FormField>
              )}
            </div>
          </FormCard>
        </fieldset>
        {save.error && <p role="alert" className="rounded-[12px] border border-error/20 bg-error-surface p-3 text-body-s text-error">{save.error.message}</p>}
      </form>
      <FormActionBar attentionFields={attention} validMessage="Ready to save" isSubmitting={save.isPending}
        submitLabel={ingredient ? "Save changes" : "Create ingredient"} submittingLabel="Saving ingredient…"
        onCancel={() => router.push(ingredient ? detailHref(ingredient.id) : REGISTRY)}
        onSubmit={() => formRef.current?.requestSubmit()} />
    </div>
  );
}
