"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  INITIAL_PREP_RECIPES,
  type PrepRecipeListItem,
  type PrepStorageFilter,
} from "./types";

/**
 * A034 Prep Recipes List View (Figma node 813:40707)
 */
export function PrepListView() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<PrepStorageFilter>("all");
  const [notice, setNotice] = React.useState<string | null>(null);

  const items: PrepRecipeListItem[] = INITIAL_PREP_RECIPES;

  const chillerCount = items.filter((i) => i.storageType === "chiller").length;
  const ambientCount = items.filter((i) => i.storageType === "ambient").length;
  const draftsCount = items.filter((i) => i.isDraft).length;

  const filtered = React.useMemo(() => {
    return items.filter((item) => {
      if (filter === "chiller" && item.storageType !== "chiller") return false;
      if (filter === "ambient" && item.storageType !== "ambient") return false;
      if (filter === "drafts" && !item.isDraft) return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.station.toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  const handlePrintBatchSheet = () => {
    setNotice("Prepared printable batch sheet for 7 prep recipes");
    setTimeout(() => setNotice(null), 3000);
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-12 select-none">
      {notice && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {notice}
        </div>
      )}

      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-body-s text-text-secondary">Menu / Recipes</span>
          <h1 className="text-display-s text-text">Prep recipes</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={handlePrintBatchSheet}
          >
            Print batch sheet
          </Button>
          <Button variant="default" size="compact" asChild className="gap-1.5">
            <Link href="/recipes/prep/new">
              <Plus className="h-4 w-4" />
              <span>New prep recipe</span>
            </Link>
          </Button>
        </div>
      </header>

      {/* Shared Section Tabs: Drinks & food | Prep recipes */}
      <div className="flex items-center gap-6 border-b border-border">
        <Link
          href="/recipes"
          className="pb-3 border-b-2 border-transparent text-label-semi text-text-muted hover:text-text transition-colors inline-flex items-center gap-2"
        >
          <span>Drinks &amp; food</span>
          <span className="text-caption text-text-muted tnum">24</span>
        </Link>
        <Link
          href="/recipes/prep"
          className="pb-3 border-b-2 border-primary text-label text-text inline-flex items-center gap-2"
        >
          <span>Prep recipes</span>
          <span className="text-caption text-text-muted tnum">{items.length}</span>
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search prep recipes and ingredients"
              className="w-full h-9 rounded-[12px] border border-border-input bg-surface pl-9 pr-3 text-body-s text-text placeholder:text-gray-400 focus:outline-none focus:border-2 focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `All · ${items.length}` },
                { id: "chiller", label: `Chiller · ${chillerCount}` },
                { id: "ambient", label: `Ambient · ${ambientCount}` },
                { id: "drafts", label: `Drafts · ${draftsCount}` },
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
          Batch cost is per litre or kilo, at today&apos;s supplier prices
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
            </tbody>
          </table>
        </div>
      </section>

      {/* Footer note */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-caption text-text-muted">
        <span>{items.length} prep recipes · 14 drinks and items use them</span>
        <span>Stores make batches from the staff app; each tub gets a printed label</span>
      </div>
    </div>
  );
}
