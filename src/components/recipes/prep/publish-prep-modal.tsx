"use client";

import * as React from "react";
import { Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

interface PublishPrepModalProps {
  isOpen: boolean;
  recipeName: string;
  recipeCode: string;
  draftVersion: number;
  liveStoresCount: number;
  costBefore: number;
  costAfter: number;
  drinksRecostedCount: number;
  onClose: () => void;
  onConfirmPublish: (showChangeAtNextBatch: boolean) => void;
}

/**
 * A034.4 Publish Prep Change Modal (Figma node 813:42774)
 */
export function PublishPrepModal({
  isOpen,
  recipeName,
  recipeCode,
  draftVersion,
  liveStoresCount,
  costBefore,
  costAfter,
  drinksRecostedCount,
  onClose,
  onConfirmPublish,
}: PublishPrepModalProps) {
  const [showAtNextBatch, setShowAtNextBatch] = React.useState(true);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/45 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-prep-title"
    >
      <Card variant="modal" className="max-w-[520px] p-6 sm:p-7 flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <span className="text-overline text-text-muted">
            {recipeName} · {recipeCode}
          </span>
          <h2 id="publish-prep-title" className="text-heading-m text-text">
            Publish v{draftVersion} to all {liveStoresCount} stores?
          </h2>
          <p className="text-body-s text-text-secondary">
            From Mon 12 Oct, new batches use Amul whipping cream. Batches already in the chiller stay on v{draftVersion - 1} until they are used up.
          </p>
        </div>

        {/* Summary Card */}
        <div className="rounded-[12px] border border-border bg-background-subtle/70 divide-y divide-border">
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">
              Whipping cream 35%
            </span>
            <span className="text-label text-text">Rich&apos;s → Amul</span>
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">Cost per litre</span>
            <span className="text-label text-success tnum">
              ₹{costBefore.toFixed(2)} → ₹{costAfter.toFixed(2)}
            </span>
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-body-s text-text-secondary">
              Drinks recosted
            </span>
            <span className="text-label text-text tnum">
              {drinksRecostedCount}, each cheaper
            </span>
          </div>
        </div>

        {/* Supply Orders Info Banner */}
        <div className="rounded-[12px] bg-info-surface/70 border border-info/20 px-4 py-3 flex items-start gap-2.5">
          <Package className="h-4 w-4 text-info shrink-0 mt-0.5" />
          <div className="flex flex-col">
            <span className="text-label text-text">
              Supply orders switch with it
            </span>
            <span className="text-caption text-text-muted">
              Standing orders for Rich&apos;s 35% at {liveStoresCount} stores move to Amul from the next delivery.
            </span>
          </div>
        </div>

        {/* Switch Row */}
        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex flex-col">
            <span className="text-label text-text">
              Show the change at the next batch
            </span>
            <span className="text-caption text-text-muted">
              The staff app shows the new ingredient when a barista logs a batch
            </span>
          </div>
          <Switch
            checked={showAtNextBatch}
            onCheckedChange={setShowAtNextBatch}
            aria-label="Show the change at the next batch"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => onConfirmPublish(showAtNextBatch)}
          >
            Publish v{draftVersion}
          </Button>
        </div>
      </Card>
    </div>
  );
}
