"use client";

import * as React from "react";
import Link from "next/link";
import { CardBodySkeleton, CardError, SkeletonBar, StatSkeleton, TableSkeletonRows } from "@/components/ui/card-states";

/**
 * A031 frame while the recipe loads or fails: same header block, size tabs and two-column
 * card grid as the real page, so the layout does not move when data arrives.
 */
export function RecipeDetailSkeleton({ error, onRetry }: { error?: string | null; onRetry?: () => void }) {
  return (
    <div className="w-full flex flex-col gap-6 pb-12 select-none">
      <div className="w-full flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-body-s text-text-secondary">
            <Link href="/recipes" className="hover:text-text transition-colors">
              Recipes
            </Link>
            <span>/</span>
          </div>
          <div className="h-[38px] flex items-center mt-0.5">
            {error ? <h1 className="text-display-s text-text font-display">Recipe unavailable</h1> : <SkeletonBar className="h-8 w-72" />}
          </div>
        </div>
      </div>

      <div className="w-full border-b border-border flex items-end gap-6 h-9">
        {!error && ["w-16", "w-14", "w-16"].map((w, i) => <SkeletonBar key={i} className={`mb-2.5 ${w}`} />)}
      </div>

      {error ? (
        <CardError title="Could not load this recipe" message={error} onRetry={onRetry} />
      ) : (
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-start" role="status" aria-label="Loading recipe">
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
            <div className="w-full rounded-[16px] border border-border bg-surface overflow-hidden flex flex-col">
              <div className="p-5 border-b border-border flex flex-col gap-2">
                <SkeletonBar className="h-5 w-48" />
                <SkeletonBar className="w-72" />
              </div>
              <div className="h-9 bg-background-subtle border-b border-border" />
              <TableSkeletonRows rows={5} columns={["flex-1", "w-44", "w-16", "w-12", "w-20"]} rowClassName="px-5 py-3.5 h-12" />
              <div className="h-11 bg-background-subtle border-t border-border" />
            </div>
            <div className="w-full rounded-[16px] border border-border bg-surface p-5 flex flex-col gap-4">
              <SkeletonBar className="h-5 w-24" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-[84px] rounded-[12px] bg-background-subtle animate-pulse" />
                ))}
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
            <div className="w-full aspect-[16/10] rounded-[16px] border border-border bg-background-subtle animate-pulse" />
            <div className="w-full rounded-[16px] bg-primary p-5">
              <StatSkeleton inverse />
            </div>
            <div className="w-full rounded-[16px] border border-border bg-surface p-5">
              <CardBodySkeleton lines={4} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
