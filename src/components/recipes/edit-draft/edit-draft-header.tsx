"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, GitCompare, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { EditDraftTab, RecipeEditDraftState } from "./types";

interface EditDraftHeaderProps {
  state: RecipeEditDraftState;
  activeTab: EditDraftTab;
  onTabChange: (tab: EditDraftTab) => void;
  ingredientChangesCount: number;
  methodChangesCount: number;
  onDiscardClick: () => void;
  onSubmitClick: () => void;
  isSubmitting?: boolean;
}

/**
 * Header + 3-tab segmented pill bar for A031.1 & A031.2 Edit Draft workspace.
 */
export function EditDraftHeader({
  state,
  activeTab,
  onTabChange,
  ingredientChangesCount,
  methodChangesCount,
  onDiscardClick,
  onSubmitClick,
  isSubmitting = false,
}: EditDraftHeaderProps) {
  return (
    <header className="flex flex-col gap-5 w-full select-none">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1 min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-body-s text-text-secondary"
          >
            <Link href="/recipes" className="hover:text-text transition-colors">
              Recipes
            </Link>
            <span aria-hidden>/</span>
            <Link
              href={`/recipes/${state.recipeId}`}
              className="hover:text-text transition-colors truncate"
            >
              {state.recipeName}
            </Link>
            <span aria-hidden>/</span>
            <span>v{state.draftVersion} draft</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s text-text">
              Edit v{state.draftVersion} draft
            </h1>
            {state.restoredFromVersion ? (
              <span className="inline-flex items-center rounded-full bg-info-surface px-3 py-1 text-caption-bold text-info">
                Restored from {state.restoredFromVersion}
              </span>
            ) : state.liveVersion > 0 ? (
              <span className="inline-flex items-center rounded-full bg-success-surface px-3 py-1 text-caption-bold text-success">
                Based on v{state.liveVersion} live
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-caption-bold text-text-secondary">
                Not live yet
              </span>
            )}
            {state.autosavedAt === "unsaved" && (
              <span className="text-caption text-text-muted">Unsaved changes · submit to save</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onDiscardClick}
          >
            Discard draft
          </Button>
          <Button variant="workspace" size="compact" asChild className="gap-1.5">
            <Link href={`/recipes/${state.recipeId}/versions`}>
              <GitCompare className="h-4 w-4 text-text-secondary" />
              <span>{state.liveVersion > 0 ? `Compare with v${state.liveVersion}` : "Versions"}</span>
            </Link>
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={onSubmitClick}
            disabled={isSubmitting}
            className="gap-1.5"
          >
            <span>{isSubmitting ? "Submitting..." : "Submit for approval"}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Restored Draft Info Banner (A035.3) */}
      {state.restoredFromVersion && (
        <div className="rounded-[16px] bg-info-surface/70 border border-info/20 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <RotateCcw className="h-4 w-4 text-info shrink-0 mt-0.5 sm:mt-0" />
            <div className="flex flex-col">
              <span className="text-label text-text">
                v{state.draftVersion} draft made from {state.restoredFromVersion}
              </span>
              <span className="text-caption text-text-secondary">
                {ingredientChangesCount} {ingredientChangesCount === 1 ? "row differs" : "rows differ"} from v{state.liveVersion} live.

              </span>
            </div>
          </div>

          <Link
            href={`/recipes/${state.recipeId}/history`}
            className="text-label text-text hover:text-primary transition-colors shrink-0"
          >
            Back to history
          </Link>
        </div>
      )}

      {/* Segmented 3-Tab Pill Bar */}
      <div>
        <div
          role="tablist"
          aria-label="Draft sections"
          className="inline-flex flex-wrap items-center gap-1 rounded-[12px] border border-border bg-surface p-1 shadow-2xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "ingredients"}
            onClick={() => onTabChange("ingredients")}
            className={cn(
              "h-9 px-4 rounded-[8px] inline-flex items-center gap-2 transition-colors cursor-pointer",
              activeTab === "ingredients"
                ? "bg-primary text-white text-label"
                : "text-label-semi text-text hover:bg-background-subtle"
            )}
          >
            <span>Ingredients</span>
            {ingredientChangesCount > 0 && (
              <span
                className={cn(
                  "text-caption-bold tnum",
                  activeTab === "ingredients" ? "text-white/85" : "text-warning"
                )}
              >
                {ingredientChangesCount}{" "}
                {ingredientChangesCount === 1 ? "change" : "changes"}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "method"}
            onClick={() => onTabChange("method")}
            className={cn(
              "h-9 px-4 rounded-[8px] inline-flex items-center gap-2 transition-colors cursor-pointer",
              activeTab === "method"
                ? "bg-primary text-white text-label"
                : "text-label-semi text-text hover:bg-background-subtle"
            )}
          >
            <span>Method &amp; training</span>
            {methodChangesCount > 0 && (
              <span
                className={cn(
                  "text-caption-bold tnum",
                  activeTab === "method" ? "text-white/85" : "text-warning"
                )}
              >
                {methodChangesCount}{" "}
                {methodChangesCount === 1 ? "change" : "changes"}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "reason"}
            onClick={() => onTabChange("reason")}
            className={cn(
              "h-9 px-4 rounded-[8px] inline-flex items-center transition-colors cursor-pointer",
              activeTab === "reason"
                ? "bg-primary text-white text-label"
                : "text-label-semi text-text hover:bg-background-subtle"
            )}
          >
            <span>Reason for change</span>
          </button>
        </div>
      </div>
    </header>
  );
}
