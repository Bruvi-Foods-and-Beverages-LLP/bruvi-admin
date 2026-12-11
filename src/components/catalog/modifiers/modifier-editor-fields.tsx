"use client";

import { Info } from "lucide-react";
import { ModifierOptionsCard } from "./modifier-options-card";
import { ModifierSelectionRulesCard } from "./modifier-selection-rules-card";
import { ModifierLinkedProductsCard, ModifierLivePreviewCard, ModifierStoreStockCard } from "./modifier-side-cards";
import { previewGroup, type GroupDraft } from "@/lib/catalog/modifier-editor";
import { STOCK_NOTE } from "@/lib/catalog/modifier-groups";
import type { ModifierGroupDetail } from "@/types/catalog";

interface Props {
  group: ModifierGroupDetail;
  draft: GroupDraft;
  nestable: { id: string; name: string }[];
  canEdit: boolean;
  canEditStock: boolean;
  onChange: (draft: GroupDraft) => void;
}

export function ModifierEditorFields({ group, draft, nestable, canEdit, canEditStock, onChange }: Props) {
  return (
    <div className="flex flex-col gap-6 @5xl:flex-row @5xl:items-start">
      <div className="flex w-full min-w-0 flex-col gap-5 @5xl:flex-1">
        <ModifierOptionsCard draft={draft} original={group} nestable={nestable} canEdit={canEdit} onChange={onChange} />
        <ModifierSelectionRulesCard draft={draft} canEdit={canEdit} onChange={onChange} />
        <p className="flex items-start gap-2 px-1 text-caption text-text-secondary">
          <Info className="size-4 shrink-0" aria-hidden />
          {STOCK_NOTE[group.groupType]}
        </p>
      </div>
      <div className="flex w-full flex-col gap-5 @5xl:w-[400px] @5xl:shrink-0">
        <ModifierLivePreviewCard group={previewGroup(group.id, draft)} />
        <ModifierLinkedProductsCard group={group} />
        <ModifierStoreStockCard group={group} canEdit={canEditStock} />
      </div>
    </div>
  );
}
