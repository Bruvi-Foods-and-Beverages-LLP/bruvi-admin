"use client";

import React from "react";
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
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { BruviIcon, type BruviIconName } from "@/components/icons";
import { cn } from "@/lib/utils/cn";
import type { CmsSection, CmsSectionType, CmsState, CmsTab } from "@/types/cms";
import { GripVertical, Plus, ArrowUpRight, Pencil, Trash2, Eye, EyeOff } from "lucide-react";

interface HomeLayoutBuilderProps {
  state: CmsState;
  selectedSectionId: string | null;
  onSelectSection: (id: string) => void;
  onReorderSections: (sections: CmsSection[]) => void;
  onToggleSection: (id: string, enabled: boolean) => void;
  onUpdateGreeting: (prefix: string) => void;
  onOpenAddSection: () => void;
  onEditSection: (section: CmsSection) => void;
  onDeleteSection: (id: string) => void;
  onNavigateTab: (tab: CmsTab) => void;
}

const SECTION_ICON: Record<CmsSectionType, BruviIconName> = {
  greeting: "profile",
  hero_image_banner: "monitor",
  your_usual: "coffee",
  categories: "layout",
  promo_banner: "flask",
  sub_banner: "tag",
  lab_preview: "flask",
  popular_products: "star",
  custom_banner: "monitor",
  custom_category_grid: "layout",
  custom_product_carousel: "coffee",
  custom_product_grid: "layout",
  custom_offers: "tag",
  custom_price_band: "tag",
};

const SECTION_TARGET_TAB: Record<CmsSectionType, CmsTab | null> = {
  greeting: null,
  hero_image_banner: "banners",
  your_usual: "featured",
  categories: "categories",
  promo_banner: null,
  sub_banner: "banners",
  lab_preview: null,
  popular_products: "featured",
  custom_banner: null,
  custom_category_grid: null,
  custom_product_carousel: null,
  custom_product_grid: null,
  custom_offers: null,
  custom_price_band: null,
};

function SortableSectionRow({
  section,
  index,
  isSelected,
  onSelect,
  onToggle,
  onEdit,
  onDelete,
  onNavigateTab,
}: {
  section: CmsSection;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  onToggle: (enabled: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
  onNavigateTab: (tab: CmsTab) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const targetTab = SECTION_TARGET_TAB[section.type];
  const isCustom = !section.isSystem && section.type.startsWith("custom_");

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={cn(
        "group rounded-[14px] border bg-white p-3.5 flex items-center gap-3 transition-all cursor-pointer",
        isDragging && "opacity-60 shadow-lg ring-2 ring-primary/30 z-20",
        isSelected
          ? "border-primary bg-surface-brand/25"
          : "border-border hover:border-border-input",
        !section.enabled && "bg-background-subtle/60",
      )}
    >
      {/* Drag Handle */}
      <button
        type="button"
        aria-label={`Reorder ${section.label}`}
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="p-1.5 rounded-[8px] text-text-muted hover:text-text hover:bg-background-subtle cursor-grab active:cursor-grabbing shrink-0"
      >
        <GripVertical className="w-4 h-4" />
      </button>

      {/* Order Index + Icon */}
      <div
        className={cn(
          "w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0",
          section.enabled
            ? "bg-surface-brand text-primary"
            : "bg-background-subtle text-text-muted",
        )}
      >
        <BruviIcon name={SECTION_ICON[section.type]} size={18} />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-text-muted tabular-nums">
            #{index + 1}
          </span>
          <p className="text-label text-text truncate">{section.label}</p>
          <Badge variant={section.enabled ? "brand" : "outline"}>
            {section.enabled ? "Visible" : "Hidden"}
          </Badge>
        </div>
        <p className="mt-0.5 text-caption text-text-muted truncate">
          {section.description}
        </p>
      </div>

      {/* Quick Configure + Edit/Delete + Toggle */}
      <div
        className="flex items-center gap-2 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        {isCustom && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onEdit}
              className="h-8 px-2.5 text-caption-bold text-primary hover:bg-surface-brand"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onDelete}
              aria-label={`Delete ${section.label}`}
              className="h-8 w-8 p-0 text-text-muted hover:text-red-600 hover:bg-red-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </>
        )}

        {targetTab && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onNavigateTab(targetTab)}
            className="h-8 px-2.5 text-caption-bold text-primary hover:bg-surface-brand"
          >
            <span>Configure</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        )}

        <Switch
          checked={section.enabled}
          onCheckedChange={onToggle}
          aria-label={`Toggle ${section.label}`}
        />
      </div>
    </div>
  );
}

export function HomeLayoutBuilder({
  state,
  selectedSectionId,
  onSelectSection,
  onReorderSections,
  onToggleSection,
  onUpdateGreeting,
  onOpenAddSection,
  onEditSection,
  onDeleteSection,
  onNavigateTab,
}: HomeLayoutBuilderProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = state.sections.findIndex((s) => s.id === active.id);
      const newIndex = state.sections.findIndex((s) => s.id === over.id);
      onReorderSections(arrayMove(state.sections, oldIndex, newIndex));
    }
  };

  const selectedSection = state.sections.find(
    (s) => s.id === selectedSectionId,
  );
  const enabledCount = state.sections.filter((s) => s.enabled).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Sortable Section Stack */}
      <Card className="rounded-[16px] shadow-none">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
          <div>
            <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
              Drag & Drop Order
            </p>
            <CardTitle className="mt-0.5 text-[18px] font-extrabold text-text">
              Home Screen Sections ({enabledCount}/{state.sections.length} active)
            </CardTitle>
          </div>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={onOpenAddSection}
          >
            <Plus className="w-4 h-4 text-primary" />
            <span>Add Section</span>
          </Button>
        </CardHeader>

        <CardContent className="flex flex-col gap-2.5">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={state.sections.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              {state.sections.map((section, idx) => (
                <SortableSectionRow
                  key={section.id}
                  section={section}
                  index={idx}
                  isSelected={selectedSectionId === section.id}
                  onSelect={() => onSelectSection(section.id)}
                  onToggle={(enabled) => onToggleSection(section.id, enabled)}
                  onEdit={() => onEditSection(section)}
                  onDelete={() => onDeleteSection(section.id)}
                  onNavigateTab={onNavigateTab}
                />
              ))}
            </SortableContext>
          </DndContext>
        </CardContent>
      </Card>

      {/* Contextual Quick Inspector */}
      {selectedSection && (
        <Card className="rounded-[16px] shadow-none bg-background-subtle/50">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-white border border-border flex items-center justify-center shrink-0 text-primary">
                <BruviIcon
                  name={SECTION_ICON[selectedSection.type]}
                  size={20}
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-label text-text">
                    {selectedSection.label}
                  </span>
                  {selectedSection.enabled ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-success">
                      <Eye className="w-3 h-3" /> Shown on Home
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-text-muted">
                      <EyeOff className="w-3 h-3" /> Hidden
                    </span>
                  )}
                </div>
                <p className="text-caption text-text-secondary mt-0.5">
                  {selectedSection.description}
                </p>
              </div>
            </div>

            {selectedSection.type === "greeting" ? (
              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="greeting-prefix"
                  className="text-caption-bold text-text-secondary whitespace-nowrap"
                >
                  Greeting prefix
                </label>
                <Input
                  id="greeting-prefix"
                  value={state.greetingPrefix}
                  onChange={(e) => onUpdateGreeting(e.target.value)}
                  className="h-9 w-40 rounded-[12px] bg-white"
                  placeholder="Morning"
                />
              </div>
            ) : (
              SECTION_TARGET_TAB[selectedSection.type] && (
                <Button
                  type="button"
                  variant="default"
                  size="compact"
                  onClick={() => {
                    const tab = SECTION_TARGET_TAB[selectedSection.type];
                    if (tab) onNavigateTab(tab);
                  }}
                >
                  <span>Edit {selectedSection.label}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Button>
              )
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
