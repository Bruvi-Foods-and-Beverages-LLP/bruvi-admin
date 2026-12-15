"use client";

import React from "react";
import Link from "next/link";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { BruviIcon, type BruviIconName } from "@/components/icons";
import { cn } from "@/lib/utils/cn";
import type { CmsCategoryItem } from "@/types/cms";
import { GripVertical, ExternalLink, Loader2 } from "lucide-react";

interface CategoriesManagerViewProps {
  categories: CmsCategoryItem[];
  isLoading: boolean;
  isLiveApi: boolean;
  savingCategoryId: string | null;
  syncError: string | null;
  onReorder: (categories: CmsCategoryItem[]) => void;
  onUpdateIcon: (category: CmsCategoryItem, icon: BruviIconName) => void;
  onToggleVisibility: (category: CmsCategoryItem, enabled: boolean) => void;
}

const CATEGORY_ICONS: { value: BruviIconName; label: string }[] = [
  { value: "phin", label: "Phin" },
  { value: "leaf", label: "Matcha Leaf" },
  { value: "bean", label: "Coffee Bean" },
  { value: "bowl", label: "Food Bowl" },
  { value: "coffee", label: "Hot Coffee" },
  { value: "iced", label: "Iced Drink" },
  { value: "cup", label: "Cup" },
  { value: "pastry", label: "Pastry" },
  { value: "flask", label: "Bruvi Lab" },
  { value: "star", label: "Featured" },
];

function SortableCategoryRow({
  category,
  index,
  isSaving,
  onUpdateIcon,
  onToggleVisibility,
}: {
  category: CmsCategoryItem;
  index: number;
  isSaving: boolean;
  onUpdateIcon: (category: CmsCategoryItem, icon: BruviIconName) => void;
  onToggleVisibility: (category: CmsCategoryItem, enabled: boolean) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-[14px] border border-border bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
        isDragging && "opacity-60 shadow-lg ring-2 ring-primary/30 z-20",
        !category.enabled && "bg-background-subtle/60 opacity-75",
      )}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          aria-label={`Reorder ${category.name}`}
          {...attributes}
          {...listeners}
          className="p-1.5 rounded-[8px] text-text-muted hover:text-text hover:bg-background-subtle cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        <div
          className="w-12 h-12 rounded-[12px] flex items-center justify-center shrink-0 border border-border/50"
          style={{ backgroundColor: category.surfaceColor }}
        >
          <BruviIcon
            name={category.icon}
            size={24}
            style={{ color: category.iconColor }}
          />
        </div>

        {/* Read-only API Name & Metadata */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-text-muted tabular-nums">
              #{index + 1}
            </span>
            <p className="text-label text-text truncate">{category.name}</p>
            {category.slug && (
              <span className="text-[11px] text-text-muted font-mono truncate">
                /{category.slug}
              </span>
            )}
          </div>
          <p className="text-caption text-text-muted mt-0.5">
            Name & colors synced from Catalog API (read-only here)
          </p>
        </div>
      </div>

      {/* Only Icon Edit (persisted to Category API) + Active Toggle */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-1.5">
          {isSaving && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
          )}
          <Select
            value={category.icon}
            onChange={(e) =>
              onUpdateIcon(category, e.target.value as BruviIconName)
            }
            className="h-9 w-36 rounded-[10px]"
            aria-label={`Icon for ${category.name}`}
          >
            {CATEGORY_ICONS.map((ic) => (
              <option key={ic.value} value={ic.value}>
                {ic.label}
              </option>
            ))}
          </Select>
        </div>

        <Switch
          checked={category.enabled}
          onCheckedChange={(enabled) => onToggleVisibility(category, enabled)}
          aria-label={`Toggle ${category.name}`}
        />
      </div>
    </div>
  );
}

export function CategoriesManagerView({
  categories,
  isLoading,
  isLiveApi,
  savingCategoryId,
  syncError,
  onReorder,
  onUpdateIcon,
  onToggleVisibility,
}: CategoriesManagerViewProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = categories.findIndex((c) => c.id === active.id);
      const newIndex = categories.findIndex((c) => c.id === over.id);
      onReorder(arrayMove(categories, oldIndex, newIndex));
    }
  };

  return (
    <Card className="rounded-[16px] shadow-none">
      <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
              4-Column Home Strip
            </p>
            <Badge variant={isLiveApi ? "success" : "warning"}>
              {isLiveApi ? "Live Catalog API" : "Preview Fallback"}
            </Badge>
          </div>
          <CardTitle className="mt-0.5 text-[18px] font-extrabold text-text">
            Category Order & Icons ({categories.length})
          </CardTitle>
          <p className="text-caption text-text-secondary mt-0.5">
            Drag to reorder categories or update their mobile icon. Icon and order changes sync directly to the Category API.
          </p>
        </div>

        <Link
          href="/catalog/categories"
          className="inline-flex items-center gap-1.5 text-caption-bold text-primary hover:underline shrink-0"
        >
          <span>Manage in Catalog</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </CardHeader>

      <CardContent className="flex flex-col gap-2.5">
        {syncError && (
          <div className="rounded-[12px] bg-error-surface border border-error/20 px-3.5 py-2 text-caption-bold text-error">
            {syncError}
          </div>
        )}

        {isLoading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-caption text-text-muted">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span>Loading categories from Catalog API…</span>
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-[14px] border border-dashed border-border bg-background-subtle/50 py-10 px-4 flex flex-col items-center justify-center text-center gap-2">
            <p className="text-label text-text">No categories found</p>
            <p className="text-caption text-text-muted max-w-sm">
              Create categories in the Catalog module first. Once created, you can reorder them and customize their mobile icons here.
            </p>
            <Link
              href="/catalog/categories"
              className="mt-1 inline-flex items-center gap-1.5 text-caption-bold text-primary hover:underline"
            >
              <span>Go to Catalog Categories</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={categories.map((c) => c.id)}
              strategy={verticalListSortingStrategy}
            >
              {categories.map((cat, idx) => (
                <SortableCategoryRow
                  key={cat.id}
                  category={cat}
                  index={idx}
                  isSaving={savingCategoryId === cat.id}
                  onUpdateIcon={onUpdateIcon}
                  onToggleVisibility={onToggleVisibility}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </CardContent>
    </Card>
  );
}
