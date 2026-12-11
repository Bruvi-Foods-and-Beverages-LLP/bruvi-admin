"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormCard } from "@/components/ui/form-card";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { AddIngredientDrawer } from "@/components/recipes/new/add-ingredient-drawer";
import { useIngredientCatalog } from "@/components/recipes/new/use-recipe-catalog";
import type { RecipeIngredientRow } from "@/components/recipes/new/types";
import { useQueryClient } from "@tanstack/react-query";
import { PrepRecipesApi } from "@/lib/api/prep-recipes";
import { invalidatePrep, usePrepOptions } from "@/lib/recipes/queries";
import { recipeApiError } from "@/lib/api/recipes";
import { cn } from "@/lib/utils/cn";
import {
  generatePrepCode,
  inr,
  STORAGE_OPTIONS,
  unitWord,
  type PrepBatchUnit,
  type PrepOptions,
  type PrepRecipeDetail,
  type PrepStorageType,
} from "./types";

interface EditorRow {
  key: string;
  ingredientId: string;
  name: string;
  sku: string;
  unit: string;
  quantity: number;
  /** Rupees per base unit. */
  unitCostInr: number;
}

interface EditorStep {
  key: string;
  title: string;
  instruction: string;
}

interface PrepEditorViewProps {
  /** The version to start from when editing (the open draft, else live). */
  initial?: PrepRecipeDetail;
}

let keySeq = 0;
const nextKey = () => `k${++keySeq}`;

/**
 * A034.2 New Prep Recipe (813:41712) and A034.3 Edit Prep Recipe (813:42280).
 * Saving submits the draft for approval; an admin then publishes it from the prep recipe page.
 */
export function PrepEditorView({ initial }: PrepEditorViewProps) {
  const router = useRouter();
  const isEdit = Boolean(initial);
  const v = initial?.version;
  const baseline = initial ? (initial.live ?? (v?.status === "LIVE" ? { ...v, items: initial.items } : null)) : null;
  const editingDraft = Boolean(v && (v.status === "DRAFT_PENDING" || v.status === "REJECTED"));
  const draftNumber = editingDraft
    ? v!.versionNumber
    : Math.max(0, ...(initial?.versions.map((x) => x.versionNumber) ?? [0])) + 1;

  const { catalog, error: catalogError } = useIngredientCatalog();
  const queryClient = useQueryClient();
  const options: PrepOptions | null = usePrepOptions().data ?? null;

  const [name, setName] = React.useState(initial?.name ?? "");
  const [code, setCode] = React.useState(initial?.code ?? "");
  const [codeTouched, setCodeTouched] = React.useState(false);
  const [station, setStation] = React.useState<"Bar" | "Kitchen">(initial?.station ?? "Bar");
  // Empty until the user picks; until then the saved owner, else the signed-in user.
  const [pickedOwnerId, setOwnerUserId] = React.useState<string>(initial?.ownerUserId ?? "");
  const ownerUserId = pickedOwnerId || options?.currentUser.id || "";
  const [outputIngredientId, setOutputIngredientId] = React.useState<string>(initial?.outputIngredient?.id ?? "");
  const [batchQuantity, setBatchQuantity] = React.useState<number>(v?.batchQuantity ?? 1);
  const [batchUnit, setBatchUnit] = React.useState<PrepBatchUnit>(v?.batchUnit ?? "L");
  const [keepsDays, setKeepsDays] = React.useState<number>(v?.keepsDays ?? 2);
  const [storageType, setStorageType] = React.useState<PrepStorageType>(v?.storageType ?? "CHILLER");
  const [storageNote, setStorageNote] = React.useState(v?.storageNote ?? "");
  const [discardIf, setDiscardIf] = React.useState(v?.discardIf ?? "");
  const [remindRule, setRemindRule] = React.useState(v?.remindRule ?? "");
  const [changeReason, setChangeReason] = React.useState(editingDraft ? (v?.changeReason ?? "") : "");
  const [savedRows, setRows] = React.useState<EditorRow[]>(() =>
    (initial?.items ?? []).map((i) => ({
      key: nextKey(),
      ingredientId: i.ingredientId,
      name: i.name,
      sku: i.sku,
      unit: i.unit,
      quantity: i.quantity,
      unitCostInr: i.unitCostPaise / 100,
    }))
  );
  const [steps, setSteps] = React.useState<EditorStep[]>(() =>
    (initial?.steps ?? []).map((s) => ({ key: nextKey(), title: s.title, instruction: s.instruction }))
  );

  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);


  // Live ingredient prices replace the ones saved with the version.
  const rows = React.useMemo(() => {
    if (catalog.length === 0) return savedRows;
    const price = new Map(catalog.map((c) => [c.id, c.unitCostPerUnit]));
    return savedRows.map((r) => (price.has(r.ingredientId) ? { ...r, unitCostInr: price.get(r.ingredientId)! } : r));
  }, [savedRows, catalog]);

  const batchCost = rows.reduce((sum, r) => sum + r.quantity * r.unitCostInr, 0);
  const costPerUnit = batchQuantity > 0 ? batchCost / batchQuantity : 0;
  const baselinePerUnit = baseline && baseline.batchQuantity > 0 ? baseline.costPerBatchPaise / 100 / baseline.batchQuantity : null;
  const perUnitDelta = baselinePerUnit !== null ? costPerUnit - baselinePerUnit : null;
  const baselineQty = new Map((baseline?.items ?? []).map((i) => [i.ingredientId, i.quantity]));
  const unit = unitWord(batchUnit);
  const outputOptions = catalog.filter((c) => !rows.some((r) => r.ingredientId === c.id));

  const problems = [
    !name.trim() && "Add a name",
    !isEdit && !/^[A-Z0-9][A-Z0-9-]{1,31}$/.test(code) && "Code: 2–32 letters, digits or dashes",
    rows.length === 0 && "Add at least one ingredient",
    rows.some((r) => !(r.quantity > 0)) && "Every ingredient needs a quantity above 0",
    !(batchQuantity > 0) && "Batch size must be above 0",
    steps.some((s) => !s.title.trim()) && "Every step needs a title",
    isEdit && !changeReason.trim() && "Say why this version changes",
  ].filter(Boolean) as string[];

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEdit && !codeTouched) setCode(generatePrepCode(val));
  };

  const handleAddIngredient = (row: RecipeIngredientRow) => {
    if (!row.ingredientId || rows.some((r) => r.ingredientId === row.ingredientId)) return;
    setRows((prev) => [
      ...prev,
      {
        key: nextKey(),
        ingredientId: row.ingredientId!,
        name: row.name,
        sku: row.inventoryCode,
        unit: row.unit,
        quantity: row.qty,
        unitCostInr: row.unitCostPerUnit,
      },
    ]);
    if (outputIngredientId === row.ingredientId) setOutputIngredientId("");
  };

  const handleSubmit = async () => {
    if (problems.length > 0) {
      setError(problems[0]);
      return;
    }
    setIsSubmitting(true);
    setError(null);
    const payload = {
      name: name.trim(),
      station,
      ownerUserId: ownerUserId || null,
      outputIngredientId: outputIngredientId || null,
      batchQuantity,
      batchUnit,
      keepsDays,
      storageType,
      storageNote: storageNote.trim() || undefined,
      discardIf: discardIf.trim() || undefined,
      remindRule: remindRule.trim() || undefined,
      changeReason: changeReason.trim() || undefined,
      items: rows.map((r) => ({ ingredientId: r.ingredientId, quantity: r.quantity })),
      steps: steps.map((s) => ({ title: s.title.trim(), instruction: s.instruction.trim() })),
    };
    try {
      const res = initial
        ? await PrepRecipesApi.saveDraft(initial.id, payload)
        : await PrepRecipesApi.create({ ...payload, code });
      await invalidatePrep(queryClient, res.id);
      router.push(`/recipes/prep/${res.id}?version=${res.versionId}`);
    } catch (err) {
      setError(recipeApiError(err, "Could not save the prep recipe."));
      setIsSubmitting(false);
    }
  };

  const title = isEdit ? `Edit v${draftNumber} draft` : "New prep recipe";

  return (
    <div className="w-full flex flex-col gap-6 pb-14 select-none">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1 min-w-0">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-body-s text-text-secondary">
            <Link href="/recipes" className="hover:text-text transition-colors">
              Recipes
            </Link>
            <span aria-hidden>/</span>
            <Link href="/recipes/prep" className="hover:text-text transition-colors">
              Prep recipes
            </Link>
            {initial && (
              <>
                <span aria-hidden>/</span>
                <Link href={`/recipes/prep/${initial.id}`} className="hover:text-text transition-colors truncate">
                  {initial.name}
                </Link>
              </>
            )}
            <span aria-hidden>/</span>
            <span>{isEdit ? `v${draftNumber} draft` : "New"}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s text-text">{title}</h1>
            {baseline && (
              <span className="inline-flex items-center rounded-full bg-success-surface px-3 py-1 text-caption-bold text-success">
                Based on v{baseline.versionNumber} live
              </span>
            )}
            {v?.status === "REJECTED" && (
              <span className="inline-flex items-center rounded-full bg-error-surface px-3 py-1 text-caption-bold text-error">
                Changes requested
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => router.push(initial ? `/recipes/prep/${initial.id}` : "/recipes/prep")}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="button" variant="default" size="compact" onClick={handleSubmit} disabled={isSubmitting} className="gap-1.5">
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Submit for approval</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {v?.status === "REJECTED" && v.reviewComment && (
        <div className="rounded-[16px] bg-error-surface border border-error/20 px-5 py-4 flex flex-col">
          <span className="text-label text-text">What the reviewer asked for</span>
          <span className="text-caption text-text-secondary whitespace-pre-line">{v.reviewComment}</span>
        </div>
      )}

      {error && (
        <div className="rounded-[12px] bg-error-surface px-4 py-3 text-body-s text-error" role="alert">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          <FormCard title="What is it?" description="">
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_160px] gap-4">
                <FormField label="Name" htmlFor="prep-name">
                  <FormInput
                    id="prep-name"
                    value={name}
                    maxLength={128}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Pandan syrup"
                  />
                </FormField>
                <FormField label="Code" htmlFor="prep-code" hint={isEdit ? "Fixed once created" : undefined}>
                  <FormInput
                    id="prep-code"
                    value={code}
                    maxLength={32}
                    disabled={isEdit}
                    onChange={(e) => {
                      setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""));
                      setCodeTouched(true);
                    }}
                    className="uppercase"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Station" htmlFor="prep-station">
                  <FormSelect id="prep-station" value={station} onChange={(e) => setStation(e.target.value as "Bar" | "Kitchen")}>
                    <option value="Bar">Bar</option>
                    <option value="Kitchen">Kitchen</option>
                  </FormSelect>
                </FormField>

                <FormField label="Owner" htmlFor="prep-owner">
                  <FormSelect id="prep-owner" value={ownerUserId} onChange={(e) => setOwnerUserId(e.target.value)}>
                    <option value="">No owner</option>
                    {(options?.owners ?? []).map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                    {ownerUserId && options && !options.owners.some((o) => o.id === ownerUserId) && (
                      <option value={ownerUserId}>{initial?.ownerName ?? options.currentUser.name}</option>
                    )}
                  </FormSelect>
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField label="Batch makes" htmlFor="prep-batch-makes">
                  <div className="relative flex items-center">
                    <FormInput
                      id="prep-batch-makes"
                      type="number"
                      step="0.1"
                      min={0.1}
                      value={batchQuantity}
                      onChange={(e) => setBatchQuantity(Number(e.target.value) || 0)}
                      className="pr-12 tnum"
                    />
                    <button
                      type="button"
                      onClick={() => setBatchUnit((u) => (u === "L" ? "KG" : "L"))}
                      className="absolute right-3 text-body-s text-text-muted hover:text-text cursor-pointer"
                      aria-label="Switch batch unit"
                    >
                      {unit}
                    </button>
                  </div>
                </FormField>

                <FormField label="Keeps for" htmlFor="prep-keeps">
                  <div className="relative flex items-center">
                    <FormInput
                      id="prep-keeps"
                      type="number"
                      min={1}
                      max={365}
                      value={keepsDays}
                      onChange={(e) => setKeepsDays(Math.min(365, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                      className="pr-14 tnum"
                    />
                    <span className="pointer-events-none absolute right-3 text-body-s text-text-muted">days</span>
                  </div>
                </FormField>

                <FormField label="Storage" htmlFor="prep-storage">
                  <FormSelect id="prep-storage" value={storageType} onChange={(e) => setStorageType(e.target.value as PrepStorageType)}>
                    {STORAGE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </FormSelect>
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Storage note" htmlFor="prep-storage-note">
                  <FormInput
                    id="prep-storage-note"
                    value={storageNote}
                    maxLength={256}
                    onChange={(e) => setStorageNote(e.target.value)}
                    placeholder="e.g. Lidded tub, top shelf"
                  />
                </FormField>
                <FormField label="Throw away if" htmlFor="prep-discard">
                  <FormInput
                    id="prep-discard"
                    value={discardIf}
                    maxLength={256}
                    onChange={(e) => setDiscardIf(e.target.value)}
                    placeholder="e.g. It separates or smells sour"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="When to make a batch" htmlFor="prep-remind">
                  <FormInput
                    id="prep-remind"
                    value={remindRule}
                    maxLength={256}
                    onChange={(e) => setRemindRule(e.target.value)}
                    placeholder="e.g. When less than 300 ml is left"
                  />
                </FormField>
                <FormField
                  label="Stocked as"
                  htmlFor="prep-output"
                  hint="The inventory item a finished batch is; drinks that use it show here"
                >
                  <FormSelect id="prep-output" value={outputIngredientId} onChange={(e) => setOutputIngredientId(e.target.value)}>
                    <option value="">Not linked</option>
                    {outputOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} · {c.inventoryCode}
                      </option>
                    ))}
                    {outputIngredientId && !outputOptions.some((c) => c.id === outputIngredientId) && initial?.outputIngredient && (
                      <option value={initial.outputIngredient.id}>
                        {initial.outputIngredient.name} · {initial.outputIngredient.sku}
                      </option>
                    )}
                  </FormSelect>
                </FormField>
              </div>
            </div>
          </FormCard>

          {/* Ingredients */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">Ingredients for one batch</h2>
                <p className="text-caption text-text-muted tnum">
                  Quantities for {batchQuantity} {unit}
                  {baseline ? ` · changed rows show v${baseline.versionNumber} underneath` : ""}
                </p>
              </div>
              <Button type="button" variant="workspace" size="compact" onClick={() => setIsDrawerOpen(true)} className="gap-1.5">
                <Plus className="h-4 w-4" />
                <span>Add ingredient</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">Ingredient</th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted w-28">Qty</th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted w-16">Unit</th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right w-28">Cost</th>
                    <th className="w-12" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((row) => {
                    const before = baselineQty.get(row.ingredientId);
                    const changed = baseline !== null && before !== row.quantity;
                    return (
                      <tr key={row.key} className={cn("h-16", changed && "bg-warning-surface/55")}>
                        <td className="px-6 py-2">
                          <div className="flex flex-col">
                            <span className="text-label text-text">{row.name}</span>
                            <span className="text-caption text-text-muted">
                              {changed
                                ? before === undefined
                                  ? `Added in v${draftNumber}`
                                  : `Was ${before} ${row.unit} in v${baseline?.versionNumber}`
                                : row.sku}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <FormInput
                            type="number"
                            min={0}
                            step="any"
                            value={row.quantity}
                            aria-label={`${row.name} quantity`}
                            onChange={(e) => {
                              const q = Number(e.target.value) || 0;
                              setRows((prev) => prev.map((r) => (r.key === row.key ? { ...r, quantity: Math.max(0, q) } : r)));
                            }}
                            className={cn("h-9 text-right tnum", changed && "border-2 border-primary")}
                          />
                        </td>
                        <td className="px-3 text-body-s text-text-secondary">{row.unit}</td>
                        <td className="px-3 text-right text-price-xs text-text tnum">₹{(row.quantity * row.unitCostInr).toFixed(2)}</td>
                        <td className="pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => setRows((prev) => prev.filter((r) => r.key !== row.key))}
                            className="p-1.5 rounded-[8px] text-text-muted hover:text-error hover:bg-error-surface cursor-pointer"
                            aria-label={`Remove ${row.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-body-s text-text-muted">
                        No ingredients yet. Add the stocked items that go into one batch.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border bg-background-subtle/50 px-6 py-4 flex items-center justify-between gap-3">
              <span className="text-label text-text">Cost per batch</span>
              <div className="flex items-center gap-4">
                {baseline && (
                  <span className="text-caption text-text-muted tnum">
                    v{baseline.versionNumber} {inr(baseline.costPerBatchPaise)}
                  </span>
                )}
                <span className="text-price-s text-text tnum">₹{batchCost.toFixed(2)}</span>
              </div>
            </div>
          </section>

          {/* Method */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-title text-text">Method</h2>
              <button
                type="button"
                onClick={() => setSteps((prev) => [...prev, { key: nextKey(), title: "", instruction: "" }])}
                className="inline-flex items-center gap-1 text-label text-text hover:text-primary cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add step</span>
              </button>
            </div>

            {steps.length === 0 && <p className="text-body-s text-text-muted">No steps yet.</p>}
            <div className="flex flex-col gap-3">
              {steps.map((step, idx) => (
                <div key={step.key} className="rounded-[12px] bg-background-subtle border border-border p-3 flex flex-col sm:flex-row gap-2 sm:items-start">
                  <span className="text-caption-bold text-text-muted tnum pt-2 w-6 shrink-0">{String(idx + 1).padStart(2, "0")}</span>
                  <FormInput
                    value={step.title}
                    maxLength={128}
                    aria-label={`Step ${idx + 1} title`}
                    onChange={(e) =>
                      setSteps((prev) => prev.map((s) => (s.key === step.key ? { ...s, title: e.target.value } : s)))
                    }
                    placeholder="Title (e.g. Bottle)"
                    className="h-9 sm:w-44"
                  />
                  <FormInput
                    value={step.instruction}
                    maxLength={1000}
                    aria-label={`Step ${idx + 1} instruction`}
                    onChange={(e) =>
                      setSteps((prev) => prev.map((s) => (s.key === step.key ? { ...s, instruction: e.target.value } : s)))
                    }
                    placeholder="Instruction"
                    className="h-9 flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => setSteps((prev) => prev.filter((s) => s.key !== step.key))}
                    className="p-2 rounded-[8px] text-text-muted hover:text-error hover:bg-error-surface cursor-pointer self-end sm:self-auto"
                    aria-label={`Remove step ${idx + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {isEdit && (
            <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
              <h2 className="text-title text-text">Why this version</h2>
              <FormField label="Reason" htmlFor="prep-edit-reason">
                <FormInput
                  id="prep-edit-reason"
                  value={changeReason}
                  maxLength={512}
                  onChange={(e) => setChangeReason(e.target.value)}
                  placeholder="e.g. Supplier change for whipping cream"
                />
              </FormField>
            </section>
          )}
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          <section className="rounded-[16px] bg-surface-inverse text-white p-6 shadow-raised flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="text-body-s text-white/80">Cost per {unit === "kg" ? "kilo" : "litre"}</span>
              <span className="text-price-l text-white tnum">₹{costPerUnit.toFixed(2)}</span>
              <span className="text-caption text-white/75">At today&apos;s ingredient prices</span>
            </div>
            <div className="pt-4 border-t border-white/15 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">{baseline ? `v${baseline.versionNumber}` : "Batch"}</span>
                <span className="text-price-s text-white tnum">
                  {baselinePerUnit !== null ? `₹${baselinePerUnit.toFixed(2)}` : `₹${batchCost.toFixed(2)}`}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">{perUnitDelta !== null ? "Change" : "Per 100 " + (batchUnit === "KG" ? "g" : "ml")}</span>
                <span className="text-price-s text-white tnum">
                  {perUnitDelta !== null
                    ? `${perUnitDelta <= 0 ? "-" : "+"}₹${Math.abs(perUnitDelta).toFixed(2)}`
                    : `₹${(costPerUnit / 10).toFixed(2)}`}
                </span>
              </div>
            </div>
          </section>

          {initial && initial.usedIn.length > 0 && perUnitDelta !== null && (
            <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
              <div className="p-6 pb-4">
                <h3 className="text-title text-text">
                  Effect on {initial.usedIn.length} drink{initial.usedIn.length === 1 ? "" : "s"}
                </h3>
                <p className="text-caption text-text-muted mt-0.5">
                  Estimated per serve, once the stocked cost of {initial.outputIngredient?.name} is updated
                </p>
              </div>
              <div className="border-t border-border divide-y divide-border">
                {initial.usedIn.map((drink) => (
                  <div key={drink.recipeId} className="px-6 py-3.5 flex items-start justify-between gap-3">
                    <span className="text-label text-text">{drink.name}</span>
                    <span className="text-caption text-text-secondary tnum text-right">
                      {drink.perServe
                        .map((p) => {
                          const delta = (p.quantity / 1000) * perUnitDelta;
                          return `${p.sizeLabel} ${delta <= 0 ? "-" : "+"}₹${Math.abs(delta).toFixed(2)}`;
                        })
                        .join(" · ")}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-3">
            <h3 className="text-title text-text">Before you submit</h3>
            {problems.length === 0 ? (
              <p className="text-label-semi text-success">Ready to submit for approval.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {problems.map((p) => (
                  <li key={p} className="text-caption text-text-secondary">
                    • {p}
                  </li>
                ))}
              </ul>
            )}
            {!outputIngredientId && (
              <p className="text-caption text-text-muted">
                Not linked to a stocked item yet, so drinks can&apos;t reference this batch.
              </p>
            )}
          </section>
        </div>
      </div>

      <AddIngredientDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        recipeName={name || "New prep recipe"}
        activeSize={{ id: "batch", name: "Batch", volumeLabel: `${batchQuantity} ${unit}`, enabled: true, priceInr: 0 }}
        existingRows={rows.map((r) => ({
          id: r.key,
          ingredientId: r.ingredientId,
          inventoryCode: r.sku,
          name: r.name,
          scalesWith: "Fixed",
          qty: r.quantity,
          unit: r.unit,
          unitCostPerUnit: r.unitCostInr,
        }))}
        catalog={catalog.filter((c) => c.id !== outputIngredientId)}
        catalogError={catalogError}
        onAddIngredient={handleAddIngredient}
      />
    </div>
  );
}
