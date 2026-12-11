"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Plus, Search } from "lucide-react";
import { CardEmpty, CardError, TableSkeletonRows } from "@/components/ui/card-states";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { recipeApiError } from "@/lib/api/recipes";
import { usePrepList } from "@/lib/recipes/queries";
import { RecipeSectionTabs } from "@/components/recipes/recipe-section-tabs";
import type { PrepRecipeList, PrepStorageFilter } from "./types";

/**
 * A034 Prep Recipes List View (Figma node 813:40707)
 */
export function PrepListView() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<PrepStorageFilter>("all");
  const listQuery = usePrepList("");
  const list: PrepRecipeList | null = listQuery.data ?? null;
  const error = listQuery.error ? recipeApiError(listQuery.error, "Could not load prep recipes.") : null;

  const items = React.useMemo(() => list?.items ?? [], [list]);
  const counts = list?.counts ?? { all: 0, chiller: 0, ambient: 0, freezer: 0, drafts: 0 };
  const drinksUsing = items.reduce((sum, i) => sum + i.usedInCount, 0);

  const filtered = React.useMemo(() => {
    return items.filter((item) => {
      if (filter === "chiller" && item.storageType !== "chiller") return false;
      if (filter === "ambient" && item.storageType !== "ambient") return false;
      if (filter === "freezer" && item.storageType !== "freezer") return false;
      if (filter === "drafts" && !item.hasOpenDraft) return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.station.toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  return (
    <div className="w-full flex flex-col gap-6 pb-12 select-none">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-body-s text-text-secondary">Menu / Recipes</span>
          <h1 className="text-display-s text-text">Prep recipes</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="default" size="compact" asChild className="gap-1.5">
            <Link href="/recipes/prep/new">
              <Plus className="h-4 w-4" />
              <span>New prep recipe</span>
            </Link>
          </Button>
        </div>
      </header>

      {/* Shared Section Tabs: Drinks & food | Prep recipes */}
      <RecipeSectionTabs active="prep" prepCount={list ? counts.all : undefined} />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search prep recipes"
              className="w-full h-9 rounded-[12px] border border-border-input bg-surface pl-9 pr-3 text-body-s text-text placeholder:text-gray-400 focus:outline-none focus:border-2 focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `All · ${counts.all}` },
                { id: "chiller", label: `Chiller · ${counts.chiller}` },
                { id: "ambient", label: `Ambient · ${counts.ambient}` },
                ...(counts.freezer > 0 ? [{ id: "freezer", label: `Freezer · ${counts.freezer}` }] : []),
                { id: "drafts", label: `Drafts · ${counts.drafts}` },
              ] as Array<{ id: PrepStorageFilter; label: string }>
            ).map((pill) => {
              const selected = filter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilter(pill.id)}
                  className={cn(
                    "h-9 px-3.5 rounded-full text-label inline-flex items-center gap-1.5 transition-colors cursor-pointer tnum",
                    selected
                      ? "bg-primary text-white"
                      : "border border-border-input bg-surface text-text hover:bg-background-subtle"
                  )}
                >
                  {selected && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <span className="text-caption text-text-muted">
          Cost per litre or kilo, as costed when the version was saved
        </span>
      </div>

      {/* Prep Recipes Table */}
      <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="h-9 border-b border-border bg-background-subtle/70 text-left">
                <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                  Prep recipe
                </th>
                <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                  Batch
                </th>
                <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                  Keeps
                </th>
                <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                  Storage
                </th>
                <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                  Used in
                </th>
                <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                  Cost
                </th>
                <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => router.push(`/recipes/prep/${row.id}`)}
                  className="h-16 hover:bg-warning-surface/40 transition-colors cursor-pointer"
                >
                  <td className="px-6 py-2">
                    <div className="flex flex-col">
                      <span className="text-label text-text">{row.name}</span>
                      <span className="text-caption text-text-muted">
                        {row.code} · {row.station}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 text-body-s text-text tnum">
                    {row.batchLabel}
                  </td>
                  <td className="px-3 text-body-s text-text tnum">
                    {row.keepsLabel}
                  </td>
                  <td className="px-3 text-body-s text-text-secondary">
                    {row.storageLabel}
                  </td>
                  <td className="px-3 text-label text-text tnum">
                    {row.usedInLabel}
                  </td>
                  <td className="px-3 text-right text-price-xs text-text tnum">
                    {row.costLabel}
                  </td>
                  <td className="px-6">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-caption-bold",
                        row.isDraft
                          ? "bg-warning-surface text-warning"
                          : "bg-success-surface text-success"
                      )}
                    >
                      {row.statusLabel}
                    </span>
                  </td>
                </tr>
              ))}
              {!list && !error && (
                <tr>
                  <td colSpan={7} className="p-0">
                    <TableSkeletonRows rows={6} columns={["w-[30%]", "w-[10%]", "w-[10%]", "w-[12%]", "w-[10%]", "w-[10%]", "w-[12%]"]} rowClassName="h-14 px-6 gap-3" />
                  </td>
                </tr>
              )}
              {!list && error && (
                <tr>
                  <td colSpan={7} className="p-5">
                    <CardError title="Could not load prep recipes" message={error} onRetry={() => void listQuery.refetch()} />
                  </td>
                </tr>
              )}
              {list && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-0">
                    {items.length === 0 ? (
                      <CardEmpty
                        icon="bowl"
                        title="No prep recipes yet"
                        description="Create one to standardise a batch: what goes in, how long it keeps, how to label it."
                        actionLabel="New prep recipe"
                        actionHref="/recipes/prep/new"
                      />
                    ) : (
                      <CardEmpty
                        icon="search"
                        title="No prep recipes match"
                        description="Try another search or storage filter."
                        actionLabel="Clear filters"
                        onAction={() => {
                          setQuery("");
                          setFilter("all");
                        }}
                      />
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Footer note */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-caption text-text-muted">
        <span>
          {counts.all} prep recipe{counts.all === 1 ? "" : "s"}
          {drinksUsing > 0 ? ` · ${drinksUsing} drink uses` : ""}
        </span>
        <span>Link a prep recipe to its stocked item to see which drinks use it</span>
      </div>
    </div>
  );
}
