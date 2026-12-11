"use client";

import * as React from "react";
import { Loader2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { FormField } from "@/components/ui/form-field";
import { inr, unitWord, type PrepRecipeDetail } from "./types";

interface PublishPrepModalProps {
  isOpen: boolean;
  decision: "PUBLISH" | "REJECT";
  data: PrepRecipeDetail;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onConfirm: (comment: string) => void;
}

/**
 * A034.4 Publish Prep Change Modal (Figma node 813:42774): approve & publish, or request changes.
 */
export function PublishPrepModal({
  isOpen,
  decision,
  data,
  isSubmitting = false,
  errorMessage = null,
  onClose,
  onConfirm,
}: PublishPrepModalProps) {
  const [comment, setComment] = React.useState("");

  if (!isOpen) return null;

  const v = data.version;
  const unit = unitWord(v.batchUnit);
  const isPublish = decision === "PUBLISH";
  const needsComment = !isPublish && !comment.trim();
  // Publishing moves the linked ingredient to the new unit cost, so every drink using it is recosted.
  const linked = Boolean(data.outputIngredient);
  const costChange = data.live ? v.costPerUnitPaise - data.live.costPerUnitPaise : 0;
  const drinks = data.usedIn.length;
  const recostLabel = !linked
    ? "Not linked"
    : drinks === 0
      ? "None in use"
      : costChange === 0
        ? `${drinks}, cost unchanged`
        : `${drinks}, each ${costChange < 0 ? "cheaper" : "dearer"}`;

  return (
    <SlideOverDrawer
      open
      onClose={isSubmitting ? () => {} : onClose}
      overline={<>{data.name} · {data.code}</>}
      title={<>{isPublish ? `Approve and publish v${v.versionNumber}?` : `Request changes on v${v.versionNumber}?`}</>}
      subtitle={
        <>
          {isPublish
            ? data.live
              ? `New batches follow v${v.versionNumber}; v${data.live.versionNumber} is retired and kept in the version history. Batches already made can be used up.`
              : `v${v.versionNumber} becomes the live prep recipe.`
            : "The draft goes back to its author with your comment. Nothing changes in stores."}
        </>
      }
      widthClassName="max-w-[520px]"
      footer={
        <>
          <Button type="button" variant="workspace" size="compact" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => onConfirm(comment.trim())}
            disabled={isSubmitting || needsComment}
            className="gap-1.5"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPublish ? `Publish v${v.versionNumber}` : "Send back"}
          </Button>
        </>
      }
    >

      {isPublish && (
        <div className="rounded-[12px] border border-border bg-background-subtle/70 divide-y divide-border">
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">Cost per {unit === "kg" ? "kilo" : "litre"}</span>
            <span className="text-label text-text tnum">
              {data.live ? `${inr(data.live.costPerUnitPaise)} → ` : ""}
              {inr(v.costPerUnitPaise)}
            </span>
          </div>
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">Drinks recosted</span>
            <span className="text-label text-text tnum">{recostLabel}</span>
          </div>
        </div>
      )}

      {isPublish && data.outputIngredient && drinks > 0 && costChange !== 0 && (
        <div className="rounded-[12px] bg-info-surface/70 border border-info/20 px-4 py-3 flex items-start gap-2.5">
          <Package className="h-4 w-4 text-info shrink-0 mt-0.5" />
          <span className="flex flex-col gap-0.5">
            <span className="text-caption-bold text-text">Drink costs follow the new batch</span>
            <span className="text-caption text-text-secondary">
              {data.outputIngredient.name} moves to the v{v.versionNumber} cost when you publish, and the cost and
              margin of every pilot and live drink using it update with it.
            </span>
          </span>
        </div>
      )}

      <FormField label={isPublish ? "Comment (optional)" : "What needs to change"} htmlFor="prep-review-comment">
        <textarea
          id="prep-review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          maxLength={1000}
          className="w-full rounded-[12px] border border-border-input bg-surface px-3 py-2 text-body-s text-text placeholder:text-gray-400 focus:outline-none focus:border-2 focus:border-primary"
        />
      </FormField>

      {errorMessage && (
        <p className="text-body-s text-error" role="alert">
          {errorMessage}
        </p>
      )}
    </SlideOverDrawer>
  );
}
