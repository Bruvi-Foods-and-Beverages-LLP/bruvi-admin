"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Info, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, FormInput } from "@/components/ui/form-field";
import { AddIngredientDrawer } from "@/components/recipes/new/add-ingredient-drawer";
import type { RecipeIngredientRow } from "@/components/recipes/new/types";
import { cn } from "@/lib/utils/cn";
import { PublishPrepModal } from "./publish-prep-modal";
import type { PrepIngredientRow, PrepRecipeDetailData } from "./types";

interface EditPrepViewProps {
  initialData: PrepRecipeDetailData;
}

/**
 * A034.3 Edit Prep Recipe (Figma node 813:42280)
 * Diff-aware batch ingredient editor with live downstream drink recosting.
 */
export function EditPrepView({ initialData }: EditPrepViewProps) {
  const router = useRouter();
  const baseVersion = initialData.version;
  const draftVersion = baseVersion + 1;

  const [ingredients, setIngredients] = React.useState<PrepIngredientRow[]>(() =>
    initialData.ingredients.map((r) =>
      r.id === "pi-2"
        ? {
            ...r,
            name: "Whipping cream 35% (Amul)",
            unitCostPerUnit: 0.26,
            baselineNote: "Was Rich's at ₹310 / L in v2",
            isChanged: true,
          }
        : r
    )
  );
  const [reason, setReason] = React.useState(
    "Supplier change: Amul whipping cream, ₹260 / L against Rich's ₹310 / L"
  );
  const [autosaved, setAutosaved] = React.useState("9:40 am");
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);
  const [isPublishOpen, setIsPublishOpen] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

  const baselineBatchCost = initialData.ingredients.reduce(
    (sum, r) => sum + Number((r.qty * r.unitCostPerUnit).toFixed(2)),
    0
  );
  const currentBatchCost = ingredients.reduce(
    (sum, r) => sum + Number((r.qty * r.unitCostPerUnit).toFixed(2)),
    0
  );
  const batchCostDelta = Number((currentBatchCost - baselineBatchCost).toFixed(2));
  const baselinePerLitre =
    initialData.batchLitres > 0 ? baselineBatchCost / initialData.batchLitres : baselineBatchCost;
  const currentPerLitre =
    initialData.batchLitres > 0 ? currentBatchCost / initialData.batchLitres : currentBatchCost;
  const perLitreDelta = currentPerLitre - baselinePerLitre;

  const handleQtyChange = (id: string, qty: number) => {
    setAutosaved("just now");
    setIngredients((prev) =>
      prev.map((r) => (r.id === id ? { ...r, qty: Math.max(0, qty), isChanged: true } : r))
    );
  };

  const handleAddIngredient = (row: RecipeIngredientRow) => {
    setAutosaved("just now");
    setIngredients((prev) => [
      ...prev,
      {
        id: row.id,
        name: row.name,
        code: row.inventoryCode,
        qty: row.qty,
        unit: row.unit,
        unitCostPerUnit: row.unitCostPerUnit,
        baselineNote: `Added in v${draftVersion}`,
        isChanged: true,
      },
    ]);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-14 select-none">
      {toast && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toast}
        </div>
      )}

      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1 min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-body-s text-text-secondary"
          >
            <Link href="/recipes" className="hover:text-text transition-colors">
              Recipes
            </Link>
            <span aria-hidden>/</span>
            <Link href="/recipes/prep" className="hover:text-text transition-colors">
              Prep recipes
            </Link>
            <span aria-hidden>/</span>
            <Link
              href={`/recipes/prep/${initialData.id}`}
              className="hover:text-text transition-colors truncate"
            >
              {initialData.name}
            </Link>
            <span aria-hidden>/</span>
            <span>v{draftVersion} draft</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s text-text">
              Edit v{draftVersion} draft
            </h1>
            <span className="inline-flex items-center rounded-full bg-success-surface px-3 py-1 text-caption-bold text-success">
              Based on v{baseVersion} live
            </span>
            <span className="text-caption text-text-muted">
              Autosaved {autosaved}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => router.push(`/recipes/prep/${initialData.id}`)}
          >
            Discard draft
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => setIsPublishOpen(true)}
            className="gap-1.5"
          >
            <span>Publish v{draftVersion}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* Batch Ingredients Diff Table */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text tnum">
                  One batch · {initialData.batchLitres} L
                </h2>
                <p className="text-caption text-text-muted mt-0.5">
                  Changed rows show the v{baseVersion} ingredient underneath
                </p>
              </div>
              <Button
                type="button"
                variant="workspace"
                size="compact"
                onClick={() => setIsDrawerOpen(true)}
                className="gap-1.5"
              >
                <Plus className="h-4 w-4" />
                <span>Add ingredient</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                      Ingredient
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted w-24">
                      Qty
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted w-16">
                      Unit
                    </th>
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted text-right w-28">
                      Cost
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ingredients.map((row) => {
                    const rowCost = row.qty * row.unitCostPerUnit;
                    return (
                      <tr
                        key={row.id}
                        className={cn(
                          "h-16 transition-colors",
                          row.isChanged && "bg-warning-surface/55"
                        )}
                      >
                        <td className="px-6 py-2">
                          <div className="flex flex-col">
                            <span className="text-label text-text">{row.name}</span>
                            <span className="text-caption text-text-muted">
                              {row.baselineNote || row.code}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <FormInput
                            type="number"
                            min={0}
                            step="any"
                            value={row.qty}
                            onChange={(e) =>
                              handleQtyChange(row.id, Number(e.target.value) || 0)
                            }
                            className={cn(
                              "h-9 text-right tnum",
                              row.isChanged && "border-2 border-primary"
                            )}
                          />
                        </td>
                        <td className="px-3 text-body-s text-text-secondary">
                          {row.unit}
                        </td>
                        <td
                          className={cn(
                            "px-6 text-right text-price-xs tnum",
                            row.isChanged ? "text-success" : "text-text"
                          )}
                        >
                          ₹{rowCost.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border px-6 py-3.5">
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 text-label text-text hover:text-primary transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add ingredient</span>
              </button>
            </div>

            <div className="border-t border-border bg-background-subtle/50 px-6 py-4 flex flex-wrap items-center justify-between gap-2">
              <span className="text-label text-text">Cost per batch</span>
              <div className="flex items-center gap-4">
                <span className="text-caption text-text-muted tnum">
                  v{baseVersion} ₹{baselineBatchCost.toFixed(2)} ·{" "}
                  {batchCostDelta <= 0
                    ? `-₹${Math.abs(batchCostDelta).toFixed(2)}`
                    : `+₹${batchCostDelta.toFixed(2)}`}
                </span>
                <span className="text-price-s text-text tnum">
                  ₹{currentBatchCost.toFixed(2)}
                </span>
              </div>
            </div>
          </section>

          {/* Why this version Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <h2 className="text-title text-text">Why this version</h2>

            <FormField label="Reason" htmlFor="prep-edit-reason">
              <FormInput
                id="prep-edit-reason"
                value={reason}
                onChange={(e) => {
                  setAutosaved("just now");
                  setReason(e.target.value);
                }}
              />
            </FormField>

            <div className="pt-2 border-t border-border flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-label text-text">
                  Taste check before publishing
                </span>
                <span className="text-caption text-text-muted">
                  Tran L. tastes a test batch; it is logged against this draft
                </span>
              </div>
              <span className="inline-flex items-center rounded-full bg-success-surface px-3 py-1 text-caption-bold text-success shrink-0">
                Passed Thu
              </span>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          {/* Dark Cost per litre Card */}
          <section className="rounded-[16px] bg-surface-inverse text-white p-6 shadow-raised flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="text-body-s text-white/80">Cost per litre</span>
              <span className="text-price-l text-white tnum">
                ₹{currentPerLitre.toFixed(2)}
              </span>
              <span className="text-caption text-white/75">
                {batchCostDelta <= 0
                  ? "Every drink below gets cheaper to make"
                  : "Drink costs below update automatically"}
              </span>
            </div>

            <div className="pt-4 border-t border-white/15 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">v{baseVersion}</span>
                <span className="text-price-s text-white tnum">
                  ₹{baselinePerLitre.toFixed(2)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Change</span>
                <span className="text-price-s text-white tnum">
                  {perLitreDelta <= 0
                    ? `-₹${Math.abs(perLitreDelta).toFixed(2)}`
                    : `+₹${perLitreDelta.toFixed(2)}`}
                </span>
              </div>
            </div>
          </section>

          {/* What changes in 4 drinks Card */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4">
              <h3 className="text-title text-text">
                What changes in {initialData.usedInDrinks.length} drinks
              </h3>
              <p className="text-caption text-text-muted mt-0.5">
                Cost per Large, at today&apos;s prices
              </p>
            </div>

            <div className="border-t border-border">
              <div className="px-6 py-2 bg-background-subtle/70 flex items-center justify-between text-caption-bold uppercase tracking-wider text-text-muted border-b border-border">
                <span>Drink</span>
                <span>Cost</span>
              </div>
              <div className="divide-y divide-border">
                {initialData.usedInDrinks.map((drink) => {
                  const delta = (drink.perLargeMl / 1000) * perLitreDelta;
                  return (
                    <div
                      key={drink.id}
                      className="px-6 py-3.5 flex items-center justify-between gap-3"
                    >
                      <span className="text-label text-text">{drink.name}</span>
                      <span
                        className={cn(
                          "text-price-xs tnum",
                          delta <= 0 ? "text-success" : "text-warning"
                        )}
                      >
                        {delta <= 0
                          ? `-₹${Math.abs(delta).toFixed(2)}`
                          : `+₹${delta.toFixed(2)}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Before you publish Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <h3 className="text-title text-text">Before you publish</h3>
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                <span className="text-label-semi text-text">Taste check passed</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                <span className="text-label-semi text-text">
                  Same allergens: milk / dairy
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Info className="h-4 w-4 text-info shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="text-label text-text">
                    Batches already made stay on v{baseVersion}
                  </span>
                  <span className="text-caption text-text-muted">
                    Stores use them up; new batches follow v{draftVersion}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <AddIngredientDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        recipeName={initialData.name}
        activeSize={{
          id: "batch",
          name: "Batch",
          volumeLabel: `${initialData.batchLitres} L`,
          enabled: true,
          priceInr: 280,
        }}
        existingRows={[]}
        onAddIngredient={handleAddIngredient}
      />

      <PublishPrepModal
        isOpen={isPublishOpen}
        recipeName={initialData.name}
        recipeCode={initialData.code}
        draftVersion={draftVersion}
        liveStoresCount={initialData.liveStoresCount}
        costBefore={baselinePerLitre}
        costAfter={currentPerLitre}
        drinksRecostedCount={initialData.usedInDrinks.length}
        onClose={() => setIsPublishOpen(false)}
        onConfirmPublish={() => {
          setIsPublishOpen(false);
          showToast(`v${draftVersion} published to all ${initialData.liveStoresCount} stores`);
          router.push(`/recipes/prep/${initialData.id}`);
        }}
      />
    </div>
  );
}
