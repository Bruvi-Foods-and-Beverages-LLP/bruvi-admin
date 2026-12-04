"use client";

import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { cn } from "@/lib/utils/cn";
import type { OnboardingStep } from "./types";

const STEP_META: Array<{ step: OnboardingStep; label: string; nextLabel: string }> = [
  { step: 1, label: "Details", nextLabel: "Next: Role & store" },
  { step: 2, label: "Role & store", nextLabel: "Next: Documents & pay" },
  { step: 3, label: "Documents & pay", nextLabel: "Next: Access & training" },
  { step: 4, label: "Access & training", nextLabel: "Next: Review" },
  { step: 5, label: "Review", nextLabel: "Send invite" },
];

interface OnboardingWizardHeaderProps {
  fullName: string;
  currentStep: OnboardingStep;
  onStepSelect: (step: OnboardingStep) => void;
  onSaveDraft: () => void;
  onPrimaryAction: () => void;
  isSubmitting?: boolean;
  /** Badge text, e.g. "Saving…", "Draft saved", "Couldn't save". */
  statusLabel?: string;
  statusTone?: "neutral" | "success" | "error";
  /** Steps whose checks pass (shown with a tick). */
  completeSteps?: OnboardingStep[];
  primaryDisabled?: boolean;
  primaryTitle?: string;
  isAcceptedHire?: boolean;
}

export function OnboardingWizardHeader({
  fullName,
  currentStep,
  onStepSelect,
  onSaveDraft,
  onPrimaryAction,
  isSubmitting = false,
  statusLabel = "Draft",
  statusTone = "neutral",
  completeSteps = [],
  primaryDisabled = false,
  primaryTitle,
  isAcceptedHire = false,
}: OnboardingWizardHeaderProps) {
  const currentMeta = STEP_META.find((s) => s.step === currentStep) ?? STEP_META[0];
  const isReviewStep = currentStep === 5;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-caption text-text-muted">
            <Link href="/staff" className="hover:text-text transition-colors">
              Staff
            </Link>
            <span>/</span>
            <Link href="/staff" className="hover:text-text transition-colors">
              People
            </Link>
            <span>/</span>
            <span className="text-text-secondary">New</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="text-display-s text-text">
              {fullName.trim() || "New staff"}
            </h1>
            <span
              className={cn(
                "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                statusTone === "success" && "bg-success-surface text-success",
                statusTone === "error" && "bg-error-surface text-error",
                statusTone === "neutral" && "bg-background-subtle text-text-secondary",
              )}
            >
              {statusLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onSaveDraft}
            className="px-4"
          >
            {isAcceptedHire ? "Save changes" : "Save draft"}
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={onPrimaryAction}
            disabled={isSubmitting || primaryDisabled}
            title={primaryTitle}
            className="gap-2 px-4"
          >
            {isReviewStep ? (
              isAcceptedHire ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{isSubmitting ? "Activating..." : "Approve & activate"}</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>{isSubmitting ? "Sending..." : currentMeta.nextLabel}</span>
                </>
              )
            ) : (
              <>
                <span>{currentMeta.nextLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </div>
      </div>

      <StaffTabBar active="people" />

      <div className="rounded-[16px] border border-border bg-surface px-5 py-3 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2 sm:gap-3">
            {STEP_META.map((item, idx) => {
              const isDone = completeSteps.includes(item.step) && !(item.step === currentStep);
              const isActive = item.step === currentStep;
              return (
                <div key={item.step} className="flex items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => onStepSelect(item.step)}
                    className="group flex items-center gap-2 text-left transition-opacity hover:opacity-90"
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-caption-bold tnum transition-colors",
                        isDone && "bg-success text-surface",
                        isActive && "bg-primary text-surface",
                        !isDone &&
                          !isActive &&
                          "border border-border bg-surface text-text-muted group-hover:border-border-input",
                      )}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : item.step}
                    </span>
                    <span
                      className={cn(
                        "whitespace-nowrap text-label transition-colors",
                        isActive ? "text-label-semi text-text" : "text-text-secondary",
                      )}
                    >
                      {item.label}
                    </span>
                  </button>
                  {idx < STEP_META.length - 1 && (
                    <div
                      className={cn(
                        "hidden h-px w-8 lg:block xl:w-14",
                        isDone ? "bg-success" : "bg-border",
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <span className="text-caption text-text-muted tnum">
            Step {currentStep} of 5
          </span>
        </div>
      </div>
    </div>
  );
}
