"use client";

import * as React from "react";
import Link from "next/link";
import { History, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PrepRecipeDetailData } from "./types";

interface PrepDetailViewProps {
  data: PrepRecipeDetailData;
}

/**
 * A034.1 Prep Recipe Detail (Figma node 813:41183)
 */
export function PrepDetailView({ data }: PrepDetailViewProps) {
  const batchCost = data.ingredients.reduce(
    (sum, r) => sum + Number((r.qty * r.unitCostPerUnit).toFixed(2)),
    0
  );
  const costPerLitre = data.batchLitres > 0 ? batchCost / data.batchLitres : batchCost;
  const totalPortions = Math.floor((data.batchLitres * 1000) / data.portionSizeMl);
  const costPerPortion = totalPortions > 0 ? batchCost / totalPortions : 0;

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-14 select-none">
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
            <span className="truncate">{data.name}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s text-text truncate">{data.name}</h1>
            <span className="inline-flex items-center rounded-full bg-success-surface px-3 py-1 text-caption-bold text-success">
              v{data.version} · Live in {data.liveStoresCount} stores
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="workspace" size="compact" asChild className="gap-1.5">
            <Link href={`/recipes/${data.id}/versions`}>
              <History className="h-4 w-4 text-text-secondary" />
              <span>Version history</span>
            </Link>
          </Button>
          <Button variant="default" size="compact" asChild className="gap-1.5">
            <Link href={`/recipes/prep/${data.id}/edit`}>
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit recipe</span>
            </Link>
          </Button>
        </div>
      </header>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* One batch card */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4">
              <h2 className="text-title text-text tnum">
                One batch · {data.batchLitres} L
              </h2>
              <p className="text-caption text-text-muted mt-0.5 tnum">
                {data.ingredients.length} ingredients · makes about {totalPortions} portions of{" "}
                {data.portionSizeMl} ml
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                      Ingredient
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Qty
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                      Unit
                    </th>
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Cost
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.ingredients.map((row) => {
                    const rowCost = row.qty * row.unitCostPerUnit;
                    return (
                      <tr key={row.id} className="h-14">
                        <td className="px-6 py-2">
                          <div className="flex flex-col">
                            <span className="text-label text-text">{row.name}</span>
                            <span className="text-caption text-text-muted">{row.code}</span>
                          </div>
                        </td>
                        <td className="px-3 text-right text-label text-text tnum">
                          {row.qty}
                        </td>
                        <td className="px-3 text-body-s text-text-secondary">{row.unit}</td>
                        <td className="px-6 text-right text-price-xs text-text tnum">
                          ₹{rowCost.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border bg-background-subtle/50 px-6 py-4 flex items-center justify-between">
              <span className="text-label text-text">Cost per batch</span>
              <span className="text-price-s text-text tnum">
                ₹{batchCost.toFixed(2)}
              </span>
            </div>
          </section>

          {/* Method Card (Horizontal 4-step grid) */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-title text-text">Method</h2>
              <span className="text-caption text-text-muted">{data.methodSummary}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {data.steps.map((step, idx) => (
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

          {/* Used in N drinks Card */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4">
              <h2 className="text-title text-text">
                Used in {data.usedInDrinks.length} drinks
              </h2>
              <p className="text-caption text-text-muted mt-0.5">
                Change this recipe and their costs move with it
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                      Drink
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Per large
                    </th>
                    <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      Cost
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.usedInDrinks.map((drink) => {
                    const drinkCost = (drink.perLargeMl / 1000) * costPerLitre;
                    return (
                      <tr key={drink.id} className="h-14 hover:bg-background-subtle/40 transition-colors">
                        <td className="px-6 py-2">
                          <Link href={`/recipes/${drink.id}`} className="flex flex-col">
                            <span className="text-label text-text hover:text-primary">
                              {drink.name}
                            </span>
                            <span className="text-caption text-text-muted">
                              {drink.meta}
                            </span>
                          </Link>
                        </td>
                        <td className="px-3 text-right text-body-s text-text tnum">
                          {drink.perLargeMl} ml
                        </td>
                        <td className="px-6 text-right text-price-xs text-text tnum">
                          ₹{drinkCost.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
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
                ₹{costPerLitre.toFixed(2)}
              </span>
            </div>

            <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Batch</span>
                <span className="text-price-s text-white tnum">
                  {data.batchLitres} L
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Portions</span>
                <span className="text-price-s text-white tnum">
                  {totalPortions} × {data.portionSizeMl} ml
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-white/70">Per portion</span>
                <span className="text-price-s text-white tnum">
                  ₹{costPerPortion.toFixed(2)}
                </span>
              </div>
            </div>
          </section>

          {/* Keeping it safe Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-3">
            <h3 className="text-title text-text">Keeping it safe</h3>

            <dl className="divide-y divide-border">
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-body-s text-text-muted">Keeps</dt>
                <dd className="text-label text-text text-right">{data.keepsLabel}</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-body-s text-text-muted">Storage</dt>
                <dd className="text-label text-text text-right">{data.storageLabel}</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-body-s text-text-muted">Throw away if</dt>
                <dd className="text-label text-text text-right">{data.throwAwayIf}</dd>
              </div>
              <div className="pt-3 flex items-center justify-between gap-4">
                <dt className="text-body-s text-text-muted">Station</dt>
                <dd className="text-label text-text text-right">{data.stationDetail}</dd>
              </div>
            </dl>
          </section>

          {/* Tub label Card */}
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div>
              <h3 className="text-title text-text">Tub label</h3>
              <p className="text-caption text-text-muted mt-0.5">
                Printed from the staff app when a batch is logged
              </p>
            </div>

            <div className="rounded-[12px] border border-dashed border-border-input bg-background-subtle/50 p-4 flex flex-col gap-2">
              <span className="text-label text-text">
                {data.name} · {data.code}
              </span>
              <dl className="flex flex-col gap-1 text-caption">
                <div className="flex items-center gap-6">
                  <dt className="text-text-muted w-12">Made</dt>
                  <dd className="text-label text-text tnum">{data.labelMadeAt}</dd>
                </div>
                <div className="flex items-center gap-6">
                  <dt className="text-text-muted w-12">Use by</dt>
                  <dd className="text-label text-error tnum">{data.labelUseBy}</dd>
                </div>
                <div className="flex items-center gap-6">
                  <dt className="text-text-muted w-12">By</dt>
                  <dd className="text-label text-text">{data.labelBy}</dd>
                </div>
              </dl>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
