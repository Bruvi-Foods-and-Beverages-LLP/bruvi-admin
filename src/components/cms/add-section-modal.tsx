"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { BruviIcon, type BruviIconName } from "@/components/icons";
import { cn } from "@/lib/utils/cn";
import type { CmsSectionType } from "@/types/cms";
import { X } from "lucide-react";

export type CustomCmsSectionType = Extract<
  CmsSectionType,
  | "custom_banner"
  | "custom_category_grid"
  | "custom_product_carousel"
  | "custom_product_grid"
  | "custom_offers"
  | "custom_price_band"
>;

interface SectionTypeOption {
  type: CustomCmsSectionType;
  label: string;
  description: string;
  icon: BruviIconName;
}

export const CUSTOM_SECTION_OPTIONS: readonly SectionTypeOption[] = [
  {
    type: "custom_banner",
    label: "Banner",
    description: "Custom 16:9 image banner or slide carousel with navigation.",
    icon: "monitor",
  },
  {
    type: "custom_category_grid",
    label: "Category Grid",
    description: "Curated category carousel or 4-column grid from Catalog.",
    icon: "layout",
  },
  {
    type: "custom_product_carousel",
    label: "Product Carousel",
    description: "Horizontally scrollable shelf of selected menu items.",
    icon: "coffee",
  },
  {
    type: "custom_product_grid",
    label: "Product Grid",
    description: "2-column product grid for featured or seasonal picks.",
    icon: "parcel",
  },
  {
    type: "custom_offers",
    label: "Offers / Festive Offers",
    description: "Horizontally scrollable festive & offer image cards.",
    icon: "tag",
  },
  {
    type: "custom_price_band",
    label: "Under ₹X Price Band",
    description: "Auto-populated menu items priced under your chosen ₹ limit.",
    icon: "star",
  },
];

interface AddSectionModalProps {
  open: boolean;
  onClose: () => void;
  onSelectType: (type: CustomCmsSectionType) => void;
}

export function AddSectionModal({
  open,
  onClose,
  onSelectType,
}: AddSectionModalProps) {
  const [selected, setSelected] =
    useState<CustomCmsSectionType>("custom_banner");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[9990] m-auto flex h-screen w-screen max-h-none max-w-none items-center justify-center bg-black/45 p-4 backdrop:bg-transparent animate-in fade-in"
    >
      <div className="w-full max-w-[460px] rounded-[20px] border border-border bg-white shadow-floating overflow-hidden flex flex-col">
        <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-3">
          <div>
            <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
              Home Screen Builder
            </p>
            <h2 className="mt-0.5 text-[20px] font-extrabold text-text">
              Add Section
            </h2>
            <p className="mt-1 text-body-s text-text-secondary">
              Choose section type:
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="h-8 w-8 rounded-[10px] flex items-center justify-center text-text-muted hover:bg-background-subtle hover:text-text cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-2 flex flex-col gap-2.5 max-h-[60vh] overflow-y-auto">
          {CUSTOM_SECTION_OPTIONS.map((opt) => {
            const active = selected === opt.type;
            return (
              <button
                key={opt.type}
                type="button"
                onClick={() => setSelected(opt.type)}
                className={cn(
                  "w-full rounded-[14px] border px-4 py-3 flex items-center gap-3 text-left transition-all cursor-pointer",
                  active
                    ? "border-primary bg-surface-brand/35 ring-1 ring-primary/30"
                    : "border-border bg-white hover:border-border-input",
                )}
              >
                <span
                  className={cn(
                    "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                    active ? "border-primary" : "border-border-input",
                  )}
                >
                  {active && (
                    <span className="w-2 h-2 rounded-full bg-primary" />
                  )}
                </span>

                <div
                  className={cn(
                    "w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0",
                    active
                      ? "bg-primary text-white"
                      : "bg-background-subtle text-text-secondary",
                  )}
                >
                  <BruviIcon name={opt.icon} size={18} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-label text-text">{opt.label}</p>
                  <p className="text-caption text-text-muted truncate">
                    {opt.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-6 py-4 border-t border-border flex items-center justify-end gap-2 bg-background-subtle/40">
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
            onClick={() => onSelectType(selected)}
          >
            Continue
          </Button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
