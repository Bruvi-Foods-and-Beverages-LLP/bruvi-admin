"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormCard } from "@/components/ui/form-card";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { AddIngredientDrawer } from "@/components/recipes/new/add-ingredient-drawer";
import type { RecipeIngredientRow } from "@/components/recipes/new/types";
import { generatePrepCode, type PrepIngredientRow, type PrepMethodStep } from "./types";

const INITIAL_NEW_PREP_INGREDIENTS: PrepIngredientRow[] = [
  {
    id: "npi-1",
    name: "Pandan leaves",
    code: "INV-PDN-LF · fresh",
    qty: 120,
    unit: "g",
    unitCostPerUnit: 0.3,
  },
  {
    id: "npi-2",
    name: "White sugar",
    code: "INV-SGR-1K",
    qty: 900,
    unit: "g",
    unitCostPerUnit: 0.05,
  },
  {
    id: "npi-3",
    name: "Water",
    code: "Filtered",
    qty: 1000,
    unit: "ml",
    unitCostPerUnit: 0.0001,
  },
  {
    id: "npi-4",
    name: "Salt",
    code: "INV-SALT-FN",
    qty: 2,
    unit: "g",
    unitCostPerUnit: 0.025,
  },
  {
    id: "npi-5",
    name: "Bottle and label ×2",
    code: "INV-PKG-BTL750",
    qty: 2,
    unit: "set",
    unitCostPerUnit: 9.0,
  },
];

const INITIAL_NEW_PREP_STEPS: PrepMethodStep[] = [
  {
    id: "nps-1",
    title: "Blend",
    instruction: "Pandan with 300 ml of the water, 30 s",
  },
  {
    id: "nps-2",
    title: "Strain and simmer",
    instruction: "Through muslin; simmer with sugar and salt 5 min",
  },
  {
    id: "nps-3",
    title: "Cool and bottle",
    instruction: "Below 30 °C, then two 750 ml bottles",
  },
];

/**
 * A034.2 New Prep Recipe (Figma node 813:41712)
 */
export function NewPrepView() {
  const router = useRouter();

  const [name, setName] = React.useState("Pandan syrup");
  const [code, setCode] = React.useState("PR-PDS");
  const [codeTouched, setCodeTouched] = React.useState(false);
  const [station, setStation] = React.useState("Bar");
  const [owner, setOwner] = React.useState("Neha P. · Bev R&D");
  const [batchMakes, setBatchMakes] = React.useState<number>(1.5);
  const [batchUnit, setBatchUnit] = React.useState<"L" | "kg">("L");
  const [keepsForDays, setKeepsForDays] = React.useState<number>(10);
  const [storage, setStorage] = React.useState("Ambient, sealed bottle");
  const [remindWhen, setRemindWhen] = React.useState("When less than 300 ml is left");

  const [ingredients, setIngredients] = React.useState<PrepIngredientRow[]>(
    INITIAL_NEW_PREP_INGREDIENTS
  );
  const [steps, setSteps] = React.useState<PrepMethodStep[]>(INITIAL_NEW_PREP_STEPS);
  const [addingStep, setAddingStep] = React.useState(false);
  const [newStepTitle, setNewStepTitle] = React.useState("");
  const [newStepInst, setNewStepInst] = React.useState("");

  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);
  const [draftStatus, setDraftStatus] = React.useState("Draft · saved just now");
  const [toast, setToast] = React.useState<string | null>(null);

  const batchCost = ingredients.reduce(
    (sum, r) => sum + Number((r.qty * r.unitCostPerUnit).toFixed(2)),
    0
  );
  const costPerLitre = batchMakes > 0 ? batchCost / batchMakes : batchCost;
  const costPer20MlPump = (20 / 1000) * costPerLitre;

  const handleNameChange = (val: string) => {
    setName(val);
    if (!codeTouched) {
      setCode(generatePrepCode(val));
    }
  };

  const handleQtyChange = (id: string, qty: number) => {
    setIngredients((prev) =>
      prev.map((r) => (r.id === id ? { ...r, qty: Math.max(0, qty) } : r))
    );
  };

  const handleAddStep = () => {
    if (!newStepTitle.trim()) return;
    setSteps((prev) => [
      ...prev,
      {
        id: `nps_${Date.now()}`,
        title: newStepTitle.trim(),
        instruction: newStepInst.trim() || "Prepare per SOP",
      },
    ]);
    setNewStepTitle("");
    setNewStepInst("");
    setAddingStep(false);
  };

  const handleAddIngredient = (row: RecipeIngredientRow) => {
    setIngredients((prev) => [
      ...prev,
      {
        id: row.id,
        name: row.name,
        code: row.inventoryCode,
        qty: row.qty,
        unit: row.unit,
        unitCostPerUnit: row.unitCostPerUnit,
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
            className="flex items-center gap-1.5 text-body-s text-text-secondary"
          >
            <Link href="/recipes" className="hover:text-text transition-colors">
              Recipes
            </Link>
            <span aria-hidden>/</span>
            <Link href="/recipes/prep" className="hover:text-text transition-colors">
              Prep recipes
            </Link>
            <span aria-hidden>/</span>
            <span>New</span>
          </nav>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-display-s text-text">New prep recipe</h1>
            <span className="text-caption text-text-muted">{draftStatus}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => router.push("/recipes/prep")}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => {
              setDraftStatus("Draft · saved just now");
              showToast("Prep recipe draft saved");
            }}
          >
            Save draft
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => {
              showToast(`${name || "Prep recipe"} submitted for approval`);
              router.push("/recipes/prep");
            }}
            className="gap-1.5"
          >
            <span>Submit for approval</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* What is it? Card */}
          <FormCard title="What is it?" description="">
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_160px] gap-4">
                <FormField label="Name" htmlFor="prep-name">
                  <FormInput
                    id="prep-name"
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Pandan syrup"
                  />
                </FormField>
                <FormField label="Code" htmlFor="prep-code">
                  <FormInput
                    id="prep-code"
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value.toUpperCase());
                      setCodeTouched(true);
                    }}
                    className="uppercase"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Station" htmlFor="prep-station">
                  <FormSelect
                    id="prep-station"
                    value={station}
                    onChange={(e) => setStation(e.target.value)}
                  >
                    <option value="Bar">Bar</option>
                    <option value="Cold Bar">Cold Bar</option>
                    <option value="Kitchen">Kitchen</option>
                  </FormSelect>
                </FormField>

                <FormField label="Owner" htmlFor="prep-owner">
                  <FormSelect
                    id="prep-owner"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                  >
                    <option value="Neha P. · Bev R&D">Neha P. · Bev R&amp;D</option>
                    <option value="Tran L. · Bev R&D">Tran L. · Bev R&amp;D</option>
                    <option value="Kavya R. · Ops Director">Kavya R. · Ops Director</option>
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
                      value={batchMakes}
                      onChange={(e) =>
                        setBatchMakes(Math.max(0.1, Number(e.target.value) || 0.1))
                      }
                      className="pr-12 tnum"
                    />
                    <button
                      type="button"
                      onClick={() => setBatchUnit((u) => (u === "L" ? "kg" : "L"))}
                      className="absolute right-3 text-body-s text-text-muted hover:text-text cursor-pointer"
                    >
                      {batchUnit}
                    </button>
                  </div>
                </FormField>

                <FormField label="Keeps for" htmlFor="prep-keeps">
                  <div className="relative flex items-center">
                    <FormInput
                      id="prep-keeps"
                      type="number"
                      min={1}
                      value={keepsForDays}
                      onChange={(e) =>
                        setKeepsForDays(Math.max(1, parseInt(e.target.value, 10) || 1))
                      }
                      className="pr-14 tnum"
                    />
                    <span className="pointer-events-none absolute right-3 text-body-s text-text-muted">
                      days
                    </span>
                  </div>
                </FormField>

                <FormField label="Storage" htmlFor="prep-storage">
                  <FormSelect
                    id="prep-storage"
                    value={storage}
                    onChange={(e) => setStorage(e.target.value)}
                  >
                    <option value="Ambient, sealed bottle">Ambient, sealed bottle</option>
                    <option value="Chiller 2–4 °C, lidded">Chiller 2–4 °C, lidded</option>
                    <option value="Chiller 2–4 °C">Chiller 2–4 °C</option>
                  </FormSelect>
                </FormField>
              </div>

              <FormField
                label="Remind stores to make a batch"
                htmlFor="prep-remind"
                hint="Stores count what is left at opening and closing in the staff app."
              >
                <FormSelect
                  id="prep-remind"
                  value={remindWhen}
                  onChange={(e) => setRemindWhen(e.target.value)}
                >
                  <option value="When less than 300 ml is left">
                    When less than 300 ml is left
                  </option>
                  <option value="When less than 500 ml is left">
                    When less than 500 ml is left
                  </option>
                  <option value="Every morning at opening">
                    Every morning at opening
                  </option>
                </FormSelect>
              </FormField>
            </div>
          </FormCard>

          {/* Ingredients for one batch */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">Ingredients for one batch</h2>
                <p className="text-caption text-text-muted tnum">
                  Quantities for {batchMakes} {batchUnit}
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
              <table className="w-full min-w-[500px] border-collapse">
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
                  {ingredients.map((row) => (
                    <tr key={row.id} className="h-16">
                      <td className="px-6 py-2">
                        <div className="flex flex-col">
                          <span className="text-label text-text">{row.name}</span>
                          <span className="text-caption text-text-muted">{row.code}</span>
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
                          className="h-9 text-right tnum"
                        />
                      </td>
                      <td className="px-3 text-body-s text-text-secondary">{row.unit}</td>
                      <td className="px-6 text-right text-price-xs text-text tnum">
                        ₹{(row.qty * row.unitCostPerUnit).toFixed(2)}
                      </td>
                    </tr>
                  ))}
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

            <div className="border-t border-border bg-background-subtle/50 px-6 py-4 flex items-center justify-between">
              <span className="text-label text-text">Cost per batch</span>
              <span className="text-price-s text-text tnum">
                ₹{batchCost.toFixed(2)}
              </span>
            </div>
          </section>

          {/* Method Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-title text-text">Method</h2>
              <button
                type="button"
                onClick={() => setAddingStep((v) => !v)}
                className="inline-flex items-center gap-1 text-label text-text hover:text-primary cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add step</span>
              </button>
            </div>

            {addingStep && (
              <div className="rounded-[12px] border border-border bg-background-subtle p-3 flex flex-col sm:flex-row gap-2">
                <FormInput
                  value={newStepTitle}
                  onChange={(e) => setNewStepTitle(e.target.value)}
                  placeholder="Step title (e.g. Bottle)"
                  className="h-9 sm:w-44"
                />
                <FormInput
                  value={newStepInst}
                  onChange={(e) => setNewStepInst(e.target.value)}
                  placeholder="Instruction..."
                  className="h-9 flex-1"
                />
                <Button type="button" size="compact" onClick={handleAddStep}>
                  Add
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {steps.map((step, idx) => (
                <div
                  key={step.id}
                  className="rounded-[12px] bg-background-subtle border border-border p-4 flex flex-col gap-1.5"
                >
                  <span className="text-caption-bold text-text-muted tnum">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="text-label text-text">{step.title}</span>
                  <p className="text-caption text-text-secondary">{step.instruction}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          {/* Dark Cost per litre Card */}
          <section className="rounded-[16px] bg-surface-inverse text-white p-6 shadow-raised flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="text-body-s text-white/80">
                Cost per {batchUnit === "L" ? "litre" : "kilo"}
              </span>
              <span className="text-price-l text-white tnum">
                ₹{costPerLitre.toFixed(2)}
              </span>
            </div>

            <div className="pt-4 border-t border-white/15 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Batch</span>
                <span className="text-price-s text-white tnum">
                  {batchMakes} {batchUnit}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Per 20 ml pump</span>
                <span className="text-price-s text-white tnum">
                  ₹{costPer20MlPump.toFixed(2)}
                </span>
              </div>
            </div>
          </section>

          {/* Label preview Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div>
              <h3 className="text-title text-text">Label preview</h3>
              <p className="text-caption text-text-muted mt-0.5">
                Use-by is worked out from &quot;Keeps for&quot;
              </p>
            </div>

            <div className="rounded-[12px] border border-dashed border-border-input bg-background-subtle/50 p-4 flex flex-col gap-2">
              <span className="text-label text-text">
                {name || "Prep recipe"} · {code || "PR-NEW"}
              </span>
              <dl className="flex flex-col gap-1 text-caption">
                <div className="flex items-center gap-6">
                  <dt className="text-text-muted w-12">Made</dt>
                  <dd className="text-label text-text">when logged</dd>
                </div>
                <div className="flex items-center gap-6">
                  <dt className="text-text-muted w-12">Use by</dt>
                  <dd className="text-label text-error tnum">
                    made + {keepsForDays} {keepsForDays === 1 ? "day" : "days"}
                  </dd>
                </div>
                <div className="flex items-center gap-6">
                  <dt className="text-text-muted w-12">By</dt>
                  <dd className="text-label text-text">barista and store</dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Before you submit Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <h3 className="text-title text-text">Before you submit</h3>
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                <span className="text-label-semi text-text">
                  Every ingredient is a stocked inventory item
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                <span className="text-label-semi text-text">
                  Batch size, shelf life and storage set
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="text-label text-text">Not used in any drink yet</span>
                  <span className="text-caption text-text-muted">
                    Add it to a recipe after approval; it stays hidden from stores until then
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
        recipeName={name || "New prep recipe"}
        activeSize={{
          id: "batch",
          name: "Batch",
          volumeLabel: `${batchMakes} ${batchUnit}`,
          enabled: true,
          priceInr: 280,
        }}
        existingRows={[]}
        onAddIngredient={handleAddIngredient}
      />
    </div>
  );
}
