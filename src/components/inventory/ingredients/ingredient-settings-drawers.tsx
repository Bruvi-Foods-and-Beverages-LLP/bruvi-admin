"use client";

import type { FormEvent, ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { FormField, FormInput, FormTextarea } from "@/components/ui/form-field";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { apiClient } from "@/lib/api/client";
import { INGREDIENT_PATH, type Ingredient, type IngredientStock } from "@/lib/inventory/ingredients";
import { isWholeStockUnit, stockUnitLabel } from "@/lib/inventory/stock-units";
import { useRefreshInventory } from "@/lib/inventory/use-inventory";
import { optionalNumber } from "./ingredient-editor";

function SaveDrawer({ title, subtitle, pending, error, onClose, onSubmit, children }: {
  title: string; subtitle: string; pending: boolean; error: Error | null; onClose: () => void;
  onSubmit: (form: FormData) => void; children: ReactNode;
}) {
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!pending && event.currentTarget instanceof HTMLFormElement) onSubmit(new FormData(event.currentTarget));
  }

  return (
    <SlideOverDrawer open title={title} subtitle={subtitle} onClose={() => { if (!pending) onClose(); }} onSubmit={submit}
      footer={<>
        <Button type="button" variant="workspace" disabled={pending} onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
      </>}>
      <fieldset disabled={pending} className="flex flex-col gap-4">{children}</fieldset>
      {error && <p role="alert" className="text-body-s text-error">{error.message}</p>}
    </SlideOverDrawer>
  );
}

export function IngredientCostDrawer({ ingredient, onClose }: { ingredient: Ingredient; onClose: () => void }) {
  const refresh = useRefreshInventory();
  const save = useMutation({
    mutationFn: (form: FormData) => apiClient.patch(`${INGREDIENT_PATH}/${ingredient.id}/cost`, {
      revision: ingredient.revision,
      cost_paise: Number((Number(form.get("cost")) * 100).toFixed(6)),
      reason: String(form.get("reason") ?? "").trim(),
    }),
    onSuccess: async () => { await refresh(); onClose(); },
  });

  return (
    <SaveDrawer title="Edit standard cost" subtitle={ingredient.name} onClose={onClose}
      pending={save.isPending} error={save.error} onSubmit={save.mutate}>
      <FormField label={`Cost per ${stockUnitLabel(ingredient.unit)} (₹)`} htmlFor="standard-cost" required>
        <FormInput id="standard-cost" name="cost" type="number" min="0" step="0.00000001" defaultValue={ingredient.cost_paise / 100} required />
      </FormField>
      <FormField label="Reason for change" htmlFor="cost-reason" required>
        <FormTextarea id="cost-reason" name="reason" rows={3} maxLength={500} required />
      </FormField>
    </SaveDrawer>
  );
}

export function IngredientRuleDrawer({ ingredient, stock, onClose }: {
  ingredient: Ingredient; stock: IngredientStock; onClose: () => void;
}) {
  const refresh = useRefreshInventory();
  const unit = stockUnitLabel(ingredient.unit);
  const step = isWholeStockUnit(ingredient.unit) ? "1" : "0.000001";
  const save = useMutation({
    mutationFn: (form: FormData) => apiClient.patch(`${INGREDIENT_PATH}/${ingredient.id}/locations/${stock.location_id}`, {
      par_level: optionalNumber(form, "par"), reorder_point: optionalNumber(form, "reorder"),
      alerts_enabled: form.has("alerts"),
      expected: [stock.par_override, stock.reorder_override, stock.alerts_enabled],
    }),
    onSuccess: async () => { await refresh(); onClose(); },
  });

  return (
    <SaveDrawer title="Edit stock rule" subtitle={`${stock.location_name} · ${unit}`} onClose={onClose}
      pending={save.isPending} error={save.error} onSubmit={save.mutate}>
      <FormField label="PAR target" htmlFor="location-par" hint={`Blank uses ${ingredient.par_level ?? ingredient.reorder_level} ${unit}.`}>
        <FormInput id="location-par" name="par" type="number" min="0" step={step} defaultValue={stock.par_override ?? ""} />
      </FormField>
      <FormField label="Reorder point" htmlFor="location-reorder" hint={`Blank uses ${ingredient.reorder_level} ${unit}.`}>
        <FormInput id="location-reorder" name="reorder" type="number" min="0" step={step} defaultValue={stock.reorder_override ?? ""} />
      </FormField>
      <label className="flex items-center gap-2 text-label">
        <input name="alerts" type="checkbox" defaultChecked={stock.alerts_enabled} />
        Enable replenishment alerts
      </label>
    </SaveDrawer>
  );
}
