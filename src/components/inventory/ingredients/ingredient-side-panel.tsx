import { Info } from "lucide-react";
import { ReadinessCard } from "@/components/catalog/new-product/readiness-card";
import { cn } from "@/lib/utils/cn";

export interface IngredientSummary {
  name: string;
  sku: string;
  unitLabel: string;
  /** Standard cost in rupees as typed, or null when the cost field is not shown. */
  cost: string | null;
  reorder: string;
  par: string;
  allergen: boolean;
  allergenLabel: string | null;
}

export interface IngredientChecklistItem {
  key: string;
  label: string;
  done: boolean;
}

function formatQty(raw: string, unit: string) {
  return raw.trim() === "" ? null : `${Number(raw).toLocaleString("en-IN", { maximumFractionDigits: 6 })} ${unit}`;
}

function Row({ label, value, placeholder }: { label: string; value: string | null; placeholder: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-border px-6 py-3">
      <dt className="shrink-0 text-body-s text-text-secondary">{label}</dt>
      <dd className={cn("min-w-0 text-right text-body-s font-bold break-words tnum", value ? "text-text" : "font-normal text-text-muted")}>
        {value ?? placeholder}
      </dd>
    </div>
  );
}

/** Right-hand summary + checklist for the ingredient editor (same 400px aside as New product / New store). */
export function IngredientSidePanel({ summary, checklist, editing }: {
  summary: IngredientSummary;
  checklist: IngredientChecklistItem[];
  editing: boolean;
}) {
  const { unitLabel } = summary;
  const reorder = formatQty(summary.reorder, unitLabel);
  const cost = summary.cost === null || summary.cost.trim() === ""
    ? null
    : `₹${Number(summary.cost).toLocaleString("en-IN", { maximumFractionDigits: 8 })} / ${unitLabel}`;

  return (
    <aside className="flex w-full min-w-0 flex-col gap-6 xl:sticky xl:top-0">
      <div className="flex w-full flex-col overflow-hidden rounded-[16px] border border-border bg-white shadow-2xs">
        <div className="flex flex-col gap-1 p-6 pb-4">
          <span className="text-caption text-text-secondary">Ingredient summary</span>
          <h2 className="truncate text-title font-extrabold text-text">{summary.name.trim() || "Ingredient name"}</h2>
          <span className="truncate text-caption text-text-muted">{summary.sku.trim() || "SKU not set"}</span>
        </div>
        <dl className="flex flex-col">
          <Row label="Base unit" value={unitLabel} placeholder="—" />
          {summary.cost !== null && <Row label="Standard cost" value={cost} placeholder="Not set" />}
          <Row label="Reorder point" value={reorder} placeholder="Not set" />
          <Row label="PAR target" value={formatQty(summary.par, unitLabel) ?? (reorder ? `${reorder} (reorder point)` : null)} placeholder="Uses reorder point" />
          <Row
            label="Allergen"
            value={summary.allergen ? summary.allergenLabel ?? null : "None declared"}
            placeholder="Choose a type"
          />
        </dl>
      </div>

      <ReadinessCard
        items={checklist}
        title={editing ? "Ready to save" : "Ready to create"}
        footnote="Finish the open items, then save from the bar below."
      />

      <div className="flex w-full items-start gap-3 rounded-[16px] border border-sky-300 bg-surface-brand p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-focus" />
        <ul className="flex flex-col gap-1.5 text-body-s leading-relaxed text-primary">
          <li>Stock, recipe quantities and standard cost all use the base unit, so pick it before setting levels.</li>
          <li>Reorder and PAR are defaults. Each store or warehouse can override them later.</li>
          <li>The allergen is carried into every recipe that uses this ingredient.</li>
        </ul>
      </div>
    </aside>
  );
}
