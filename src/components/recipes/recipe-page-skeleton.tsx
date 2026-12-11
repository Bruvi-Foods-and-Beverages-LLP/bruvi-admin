"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CardBodySkeleton, CardEmpty, CardError, SkeletonBar, StatSkeleton, TableSkeletonRows } from "@/components/ui/card-states";
import type { BruviIconName } from "@/components/icons";

interface RecipePageSkeletonProps {
  /** Back link in the breadcrumb row, shown in every state. */
  backHref: string;
  backLabel: string;
  /** Adds the KPI strip used by Pilot results (A033.1). */
  withStats?: boolean;
  /** Error from the page query: the frame stays, the body shows the reason and Retry. */
  error?: string | null;
  onRetry?: () => void;
  /** A finished load with nothing to show (e.g. no version in pilot). */
  empty?: { icon?: BruviIconName; title: string; description?: string };
}

/**
 * Loading / error / nothing-to-show frame for recipe sub-pages (compare, pilot, history):
 * breadcrumb, title row, then a main column and a 360px side column of cards, matching the
 * real layout so content lands without shifting.
 */
export function RecipePageSkeleton({ backHref, backLabel, withStats = false, error, onRetry, empty }: RecipePageSkeletonProps) {
  const settled = Boolean(error || empty);
  return (
    <div className="w-full flex flex-col gap-6 pb-12 select-none">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link href={backHref} className="text-body-s text-text-secondary hover:text-text transition-colors">
            ← {backLabel}
          </Link>
          <div className="h-[38px] flex items-center mt-0.5">
            {settled ? null : <SkeletonBar className="h-8 w-80" />}
          </div>
        </div>
        {!settled && (
          <div className="flex items-center gap-2">
            <SkeletonBar className="h-9 w-28 rounded-[12px]" />
            <SkeletonBar className="h-9 w-40 rounded-[12px]" />
          </div>
        )}
      </header>

      {error ? (
        <CardError title="Could not load this page" message={error} onRetry={onRetry} />
      ) : empty ? (
        <div className="w-full rounded-[16px] border border-border bg-surface">
          <CardEmpty icon={empty.icon ?? "file"} title={empty.title} description={empty.description} />
          <div className="flex justify-center pb-8 -mt-4">
            <Button asChild variant="workspace" size="sm">
              <Link href={backHref}>{backLabel}</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6" role="status" aria-label="Loading">
          {withStats && (
            <div className="rounded-[16px] border border-border bg-surface grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
              {Array.from({ length: 4 }).map((_, i) => (
                <StatSkeleton key={i} className="p-5" />
              ))}
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
            <div className="flex flex-col gap-6 min-w-0">
              <div className="rounded-[16px] border border-border bg-surface p-5">
                <CardBodySkeleton lines={3} />
              </div>
              <div className="rounded-[16px] border border-border bg-surface overflow-hidden">
                <div className="p-5 border-b border-border">
                  <SkeletonBar className="h-5 w-48" />
                </div>
                <div className="h-9 bg-background-subtle border-b border-border" />
                <TableSkeletonRows rows={5} columns={["flex-1", "w-24", "w-24", "w-24"]} rowClassName="h-12 px-5 gap-4" />
              </div>
            </div>
            <div className="flex flex-col gap-6">
              <div className="rounded-[16px] border border-border bg-surface p-5">
                <CardBodySkeleton lines={4} />
              </div>
              <div className="rounded-[16px] border border-border bg-surface p-5">
                <CardBodySkeleton lines={3} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
