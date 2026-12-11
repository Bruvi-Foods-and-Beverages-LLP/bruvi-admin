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
import { ALLERGEN_OPTIONS, allergenLabel, isKnownAllergen } from "@/lib/inventory/allergens";
import { INGREDIENT_PATH, type Ingredient, type IngredientCatalog, type IngredientWorkspace } from "@/lib/inventory/ingredients";
import { isPackagingStockUnit, isWholeStockUnit, stockUnitGroups, stockUnitLabel } from "@/lib/inventory/stock-units";
import { useInventory, useRefreshInventory } from "@/lib/inventory/use-inventory";
import { InventoryDetailHeader } from "../inventory-header-and-tabs";
import { InventoryEmptyState, InventoryQueryState } from "../inventory-query-state";
import { IngredientSidePanel } from "./ingredient-side-panel";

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

type FieldKey = "name" | "sku" | "cost" | "reorder" | "par" | "density" | "waste" | "allergenType";

const FIELD_IDS: Record<FieldKey, string> = {
  name: "ingredient-name",
  sku: "ingredient-sku",
  cost: "ingredient-cost",
  reorder: "ingredient-reorder",
  par: "ingredient-par",
  density: "ingredient-density",
  waste: "ingredient-waste",
  allergenType: "ingredient-allergen",
};

const ATTENTION_LABELS: Record<FieldKey, string> = {
  name: "Ingredient name", sku: "SKU", cost: "Standard cost", reorder: "Default reorder point",
  par: "Default PAR target", density: "Density", waste: "Waste allowance", allergenType: "Allergen type",
};

function rangeError(raw: string, min: number, max: number, label: string, whole = false) {
  if (raw.trim() === "") return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num)) return `Enter a valid ${label}.`;
  if (num < min || num > max) return `Enter a ${label} between ${min} and ${max.toLocaleString("en-IN")}.`;
  if (whole && !Number.isInteger(num)) return `Enter a whole number for the ${label}.`;
  return undefined;
}

function IngredientEditor({ ingredient, canCost, store }: { ingredient?: Ingredient; canCost: boolean; store?: string }) {
  const refresh = useRefreshInventory();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const storedAllergen = ingredient?.is_allergen && ingredient.allergen_type && ingredient.allergen_type !== "NONE" ? ingredient.allergen_type : "";
  const [allergen, setAllergen] = useState(!!ingredient?.is_allergen);
  const [allergenType, setAllergenType] = useState(storedAllergen);
  const [unit, setUnit] = useState(ingredient?.unit ?? "ML");
  const [name, setName] = useState(ingredient?.name ?? "");
  const [sku, setSku] = useState(ingredient?.sku ?? "");
  const [category, setCategory] = useState(ingredient?.category ?? "");
  const [reorder, setReorder] = useState(ingredient?.reorder_level?.toString() ?? "");
  const [par, setPar] = useState(ingredient?.par_level?.toString() ?? "");
  const [cost, setCost] = useState("");
  const [density, setDensity] = useState(ingredient?.density_g_per_ml?.toString() ?? "");
  const [waste, setWaste] = useState(ingredient?.default_waste_percent?.toString() ?? "");
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const showCost = !ingredient && canCost;
  const unitLabel = stockUnitLabel(unit);
  const querySuffix = store ? `?store=${encodeURIComponent(store)}` : "";
  const detailHref = (id: string) => `${REGISTRY}/${id}${querySuffix}`;
  const legacyAllergen = storedAllergen && !isKnownAllergen(storedAllergen) ? storedAllergen : null;

  const errors: Partial<Record<FieldKey, string>> = {
    name: !name.trim() ? "Enter the ingredient name." : undefined,
    sku: !sku.trim() ? "Enter a SKU." : !SKU.test(sku.trim()) ? "Use letters, numbers, periods, underscores or hyphens (max 64)." : undefined,
    cost: showCost ? (!cost.trim() ? "Enter the standard cost." : rangeError(cost, 0, 10000000, "cost")) : undefined,
    reorder: !reorder.trim() ? "Enter the default reorder point." : rangeError(reorder, 0, 1000000000, "reorder point", true),
    par: rangeError(par, 0, 1000000000, "PAR target")
      ?? (par !== "" && reorder !== "" && Number(par) < Number(reorder) ? "Enter a target at or above the reorder point." : undefined),
    density: rangeError(density, 0.001, 999.999, "density"),
    waste: rangeError(waste, 0, 99.99, "waste allowance"),
    allergenType: allergen && !allergenType ? "Choose the allergen type." : undefined,
  };
  const invalidKeys = (Object.keys(FIELD_IDS) as FieldKey[]).filter(key => errors[key]);
  const attention = invalidKeys.map(key => ATTENTION_LABELS[key]);
  // Like New product: field errors stay quiet until the first save attempt, except
  // the PAR/reorder conflict, which is shown as soon as both values exist.
  const visible = (key: FieldKey) => (submitAttempted || (key === "par" && par !== "") ? errors[key] : undefined);

  const checklist = [
    { key: "identity", label: "Name and SKU set", done: !errors.name && !errors.sku },
    ...(showCost ? [{ key: "cost", label: `Standard cost per ${unitLabel}`, done: !errors.cost }] : []),
    { key: "levels", label: "Reorder point and PAR target", done: !errors.reorder && !errors.par },
    { key: "handling", label: "Density and waste valid", done: !errors.density && !errors.waste },
    { key: "allergen", label: allergen ? "Allergen type chosen" : "Allergen status declared", done: !errors.allergenType },
  ];

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: name.trim(), sku: sku.trim(), unit,
        category: category.trim() || null,
        density_g_per_ml: density.trim() === "" ? null : Number(density),
        default_waste_percent: waste.trim() === "" ? null : Number(waste),
        is_allergen: allergen, allergen_type: allergen ? allergenType : "NONE",
        reorder_level: Number(reorder), par_level: par.trim() === "" ? null : Number(par),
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
    if (save.isPending) return;
    setSubmitAttempted(true);
    if (invalidKeys.length > 0) {
      document.getElementById(FIELD_IDS[invalidKeys[0]])?.focus();
      return;
    }
    save.mutate();
  }

  const existingUnit = ingredient && !stockUnitGroups.some(group => group.units.some(([code]) => code === ingredient.unit));

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <InventoryDetailHeader breadcrumb={`Inventory / Ingredients${ingredient ? ` / ${ingredient.sku}` : ""}`}
        title={ingredient ? "Edit ingredient" : "New ingredient"} active="ingredients" />
      <div className="grid w-full grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_400px]">
        <form ref={formRef} onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-6">
          <fieldset disabled={save.isPending} className="flex min-w-0 flex-col gap-6">
            <FormCard title="Ingredient details" description="How this ingredient is identified across stock, recipes and purchasing.">
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Ingredient name" htmlFor="ingredient-name" required error={visible("name")}>
                  <FormInput id="ingredient-name" value={name} onChange={event => setName(event.target.value)} maxLength={128}
                    aria-required invalid={!!visible("name")} placeholder="e.g. Farm fresh whole milk" />
                </FormField>
                <FormField label="SKU" htmlFor="ingredient-sku" required error={visible("sku")} hint="Use letters, numbers, periods, underscores or hyphens.">
                  <FormInput id="ingredient-sku" value={sku} onChange={event => setSku(event.target.value)} maxLength={64}
                    aria-required invalid={!!visible("sku")} placeholder="e.g. ING-MILK-WHL" />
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
                  <FormInput id="ingredient-category" value={category} onChange={event => setCategory(event.target.value)} maxLength={64} placeholder="e.g. Dairy" />
                </FormField>
              </div>
            </FormCard>

            <FormCard title="Cost and stock rules" description="Defaults for every location. Stores and warehouses can override levels later.">
              <div className="grid gap-5 sm:grid-cols-2">
                {showCost && (
                  <FormField label={`Standard cost per ${unitLabel} (₹)`} htmlFor="ingredient-cost" required error={visible("cost")}>
                    <FormInput id="ingredient-cost" type="number" inputMode="decimal" min="0" max="10000000" step="0.00000001" prefix="₹"
                      value={cost} onChange={event => setCost(event.target.value)} aria-required invalid={!!visible("cost")} />
                  </FormField>
                )}
                <FormField label={`Default reorder point (${unitLabel})`} htmlFor="ingredient-reorder" required error={visible("reorder")}
                  hint="Replenishment alerts can trigger at this quantity.">
                  <FormInput id="ingredient-reorder" type="number" inputMode="numeric" min="0" max="1000000000" step="1"
                    value={reorder} onChange={event => setReorder(event.target.value)} aria-required invalid={!!visible("reorder")} />
                </FormField>
                <FormField label={`Default PAR target (${unitLabel})`} htmlFor="ingredient-par"
                  hint="Leave blank to use the reorder point." error={visible("par")}>
                  <FormInput id="ingredient-par" type="number" inputMode="decimal" min="0" max="1000000000" step={isWholeStockUnit(unit) ? "1" : "0.000001"}
                    value={par} onChange={event => setPar(event.target.value)} invalid={!!visible("par")} />
                </FormField>
              </div>
            </FormCard>

            <FormCard title="Handling and allergens" description="Used for weight conversions, expected waste and allergen labelling.">
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Density (g/ml)" htmlFor="ingredient-density" error={visible("density")}>
                  <FormInput id="ingredient-density" type="number" inputMode="decimal" min="0.001" max="999.999" step="0.001"
                    value={density} onChange={event => setDensity(event.target.value)} invalid={!!visible("density")} />
                </FormField>
                <FormField label="Waste allowance (%)" htmlFor="ingredient-waste" error={visible("waste")}>
                  <FormInput id="ingredient-waste" type="number" inputMode="decimal" min="0" max="99.99" step="0.01"
                    value={waste} onChange={event => setWaste(event.target.value)} invalid={!!visible("waste")} />
                </FormField>
                <div className="flex items-center justify-between gap-3 sm:col-span-2">
                  <div className="flex flex-col gap-0.5">
                    <label htmlFor="ingredient-allergen-switch" className="text-label text-text">Contains an allergen</label>
                    <span className="text-caption text-text-muted">Turn on if this ingredient is or contains a declarable allergen.</span>
                  </div>
                  <Switch id="ingredient-allergen-switch" checked={allergen} onCheckedChange={setAllergen} disabled={save.isPending} />
                </div>
                {allergen && (
                  <FormField label="Allergen type" htmlFor="ingredient-allergen" required error={visible("allergenType")}>
                    <FormSelect id="ingredient-allergen" value={allergenType} onChange={event => setAllergenType(event.target.value)}
                      aria-required invalid={!!visible("allergenType")} className={allergenType ? undefined : "text-text-muted"}>
                      <option value="" disabled>Select allergen</option>
                      {legacyAllergen && <option value={legacyAllergen}>{legacyAllergen} (current)</option>}
                      {ALLERGEN_OPTIONS.map(([code, label]) => <option key={code} value={code} className="text-text">{label}</option>)}
                    </FormSelect>
                  </FormField>
                )}
              </div>
            </FormCard>
          </fieldset>
          {save.error && <p role="alert" className="rounded-[12px] border border-error/20 bg-error-surface p-3 text-body-s text-error">{save.error.message}</p>}
        </form>

        <IngredientSidePanel
          editing={!!ingredient}
          checklist={checklist}
          summary={{
            name, sku, unitLabel, reorder, par,
            cost: showCost ? cost : null,
            allergen,
            allergenLabel: allergenType ? allergenLabel(allergenType) : null,
          }}
        />
      </div>
      <FormActionBar attentionFields={attention} validMessage="Ready to save" isSubmitting={save.isPending}
        submitLabel={ingredient ? "Save changes" : "Create ingredient"} submittingLabel="Saving ingredient…"
        onCancel={() => router.push(ingredient ? detailHref(ingredient.id) : REGISTRY)}
        onSubmit={() => formRef.current?.requestSubmit()} />
    </div>
  );
}
