"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { NewRecipeStep } from "./types";

const WIZARD_STEPS: Array<{ step: NewRecipeStep; label: string }> = [
  { step: 1, label: "Basics" },
  { step: 2, label: "Ingredients" },
  { step: 3, label: "Method & training" },
  { step: 4, label: "Review & submit" },
];

export interface RecipeWizardHeaderProps {
  currentStep: NewRecipeStep;
  onStepChange: (step: NewRecipeStep) => void;
  recipeName: string;
  draftStatusLabel: string;
  onBackOrCancel: () => void;
  onSaveDraft: () => void;
  isSavingDraft?: boolean;
  onNextOrSubmit: () => void;
  isSubmitting?: boolean;
  nextLabel: string;
}

/**
 * Shared header + 4-step horizontal stepper for A030.1–A030.5 New Recipe wizard.
 */
export function RecipeWizardHeader({
  currentStep,
  onStepChange,
  recipeName,
  draftStatusLabel,
  onBackOrCancel,
  onSaveDraft,
  isSavingDraft = false,
  onNextOrSubmit,
  isSubmitting = false,
  nextLabel,
}: RecipeWizardHeaderProps) {
  const shortName = recipeName.split(" · ")[0].trim();
  const displayTitle = currentStep === 1 ? "New recipe" : shortName || "New recipe";

  return (
    <header className="flex flex-col gap-5 w-full select-none border-b border-border pb-5">
      {/* Top row: Breadcrumb, Title + Draft Status, Action Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1 min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-s text-text-secondary">
            <Link href="/recipes" className="hover:text-text transition-colors">
              Recipes
            </Link>
            <span aria-hidden>/</span>
            <span>{currentStep === 1 || !shortName ? "New recipe" : shortName}</span>
          </nav>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-display-s text-text truncate">{displayTitle}</h1>
            <span className="text-caption text-text-muted">{draftStatusLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button type="button" variant="workspace" size="compact" onClick={onBackOrCancel}>
            {currentStep === 1 ? "Cancel" : "Back"}
          </Button>
          <Button type="button" variant="workspace" size="compact" onClick={onSaveDraft} disabled={isSavingDraft || isSubmitting}>
            {isSavingDraft ? "Saving…" : "Save draft"}
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={onNextOrSubmit}
            disabled={isSubmitting}
            className="gap-1.5"
          >
            <span>{isSubmitting ? "Submitting..." : nextLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Horizontal 4-step stepper bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <ol className="flex flex-wrap items-center gap-y-2 gap-x-3 flex-1 min-w-0">
          {WIZARD_STEPS.map((item, idx) => {
            const isCompleted = item.step < currentStep;
            const isCurrent = item.step === currentStep;
            const isLast = idx === WIZARD_STEPS.length - 1;

            return (
              <React.Fragment key={item.step}>
                <li>
                  <button
                    type="button"
                    onClick={() => onStepChange(item.step)}
                    className="flex items-center gap-2.5 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-full pr-1"
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-caption-bold transition-colors tnum",
                        isCompleted || isCurrent
                          ? "bg-primary text-white"
                          : "border border-border-input bg-surface text-text-muted group-hover:border-primary/60"
                      )}
                    >
                      {isCompleted ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : item.step}
                    </span>
                    <span
                      className={cn(
                        "whitespace-nowrap transition-colors",
                        isCurrent || isCompleted
                          ? "text-label text-text"
                          : "text-body-s text-text-muted group-hover:text-text"
                      )}
                    >
                      {item.label}
                    </span>
                  </button>
                </li>
                {!isLast && (
                  <li aria-hidden className="hidden sm:block h-px w-8 xl:w-12 bg-border shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </ol>

        <span className="text-caption text-text-muted shrink-0 tnum">
          {currentStep === 1
            ? "Step 1 of 4 · about 10 minutes for a new drink"
            : `Step ${currentStep} of 4`}
        </span>
      </div>
    </header>
  );
}
