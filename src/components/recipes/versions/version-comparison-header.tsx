"use client";

import * as React from "react";
import Link from "next/link";
import { isOpenDraftStatus, RecipeVersionComparison } from "@/types/recipes";

interface VersionComparisonHeaderProps {
  comparison: RecipeVersionComparison;
  onEditDraft?: () => void;
  onApprove?: () => void;
  onPublish?: () => void;
  isBusy?: boolean;
}

/**
 * Version Control Header (Figma Frame 474:230347)
 * Breadcrumbs, Archivo Display title (32px), approval workflow badge,
 * and high-priority version lifecycle actions.
 */
export function VersionComparisonHeader({
  comparison,
  onEditDraft,
  onApprove,
  onPublish,
  isBusy = false,
}: VersionComparisonHeaderProps) {
  const versionLabel = `v${comparison.draftVersionNumber}`;
  const isDraft = isOpenDraftStatus(comparison.draftStatus);
  return (
    <div className="w-full flex flex-col md:flex-row md:items-end justify-between gap-4">
      {/* Left: Breadcrumbs + Title + Status Badges (Figma Frame 474:230348) */}
      <div className="flex flex-col gap-1">
        {/* Breadcrumb (Figma Frame 474:230349) */}
        <div className="flex items-center gap-1.5 text-body-s text-text-secondary">
          <Link href="/recipes" className="hover:text-text transition-colors">
            Recipes
          </Link>
          <span>/</span>
          <Link
            href={`/recipes/${comparison.recipeId}`}
            className="hover:text-text transition-colors"
          >
            {comparison.recipeName}
          </Link>
          <span>/</span>
          <span className="text-text font-medium">Versions</span>
        </div>

        {/* Title + Status Badge (Figma Frame 474:230350) */}
        <div className="flex flex-wrap items-center gap-3 mt-0.5">
          <h1 className="text-display-s text-text font-display">
            {comparison.comparisonTitle}
          </h1>

          <span className="inline-flex items-center px-2.5 py-0.5 rounded-pill bg-warning-surface text-warning text-caption-bold">
            {comparison.statusBadge}
          </span>
        </div>
      </div>

      {/* Right: Actions (Figma Frame 474:230354) */}
      <div className="flex items-center gap-2 shrink-0">
        {isDraft && onEditDraft && (
          <button
            type="button"
            onClick={onEditDraft}
            className="h-9 px-4 rounded-[12px] border border-border-input bg-surface hover:bg-background-subtle text-text text-label inline-flex items-center justify-center transition-colors cursor-pointer select-none"
          >
            <span>Edit draft</span>
          </button>
        )}

        {comparison.draftStatus === "PILOT" && (
          <Link
            href={`/recipes/${comparison.recipeId}/pilot`}
            className="h-9 px-4 rounded-[12px] bg-primary hover:bg-primary-pressed text-text-inverse text-label font-bold inline-flex items-center justify-center transition-colors select-none shadow-2xs"
          >
            Pilot results
          </Link>
        )}

        {comparison.canPublish ? (
          <button
            type="button"
            onClick={onPublish}
            disabled={isBusy}
            className="h-9 px-4 rounded-[12px] bg-primary hover:bg-primary-pressed text-text-inverse text-label font-bold inline-flex items-center justify-center transition-colors cursor-pointer select-none shadow-2xs disabled:opacity-60"
          >
            <span>Publish {versionLabel}</span>
          </button>
        ) : comparison.canApprove ? (
          <button
            type="button"
            onClick={onApprove}
            disabled={isBusy}
            className="h-9 px-4 rounded-[12px] bg-primary hover:bg-primary-pressed text-text-inverse text-label font-bold inline-flex items-center justify-center transition-colors cursor-pointer select-none shadow-2xs disabled:opacity-60"
          >
            <span>Approve &amp; publish {versionLabel}</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
