"use client";

import React, { useRef, useState } from "react";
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
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ImageCropModal } from "@/components/media/image-crop-modal";
import {
  IMAGE_UPLOAD_PRESETS,
  type ImageUploadPreset,
} from "@/lib/images/process-image";
import { CmsApi } from "@/lib/api/cms";
import { BruviIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";
import type {
  CmsBannerTargetType,
  CmsCategoryItem,
  CmsCityOption,
  CmsCustomOfferItem,
  CmsProductItem,
  CmsSection,
} from "@/types/cms";
import {
  Check,
  GripVertical,
  Image as ImageIcon,
  MapPin,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";

interface CustomSectionDrawerProps {
  section: CmsSection | null;
  categories: CmsCategoryItem[];
  products: CmsProductItem[];
  cities: CmsCityOption[];
  onClose: () => void;
  onSave: (updated: CmsSection) => void;
}

type BannerAspectRatio = "16:9" | "18:5" | "4:3" | "1:1" | "2:1";
type SurfaceStyle = "none" | "warm" | "brand" | "navy";
type CategoryCardStyle = "tile" | "pill";
type ProductSortBy =
  | "manual"
  | "price_asc"
  | "price_desc"
  | "popular"
  | "today_popular"
  | "most_purchased";

function sortCmsProducts(
  list: CmsProductItem[],
  sortBy: ProductSortBy,
): CmsProductItem[] {
  if (sortBy === "price_asc") {
    return [...list].sort((a, b) => a.pricePaise - b.pricePaise);
  }
  if (sortBy === "price_desc") {
    return [...list].sort((a, b) => b.pricePaise - a.pricePaise);
  }
  if (
    sortBy === "popular" ||
    sortBy === "today_popular" ||
    sortBy === "most_purchased"
  ) {
    return [...list].sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) || b.pricePaise - a.pricePaise,
    );
  }
  return list;
}

const PRICE_PRESETS = [149, 199, 249, 299];

const ASPECT_RATIO_PRESET: Record<BannerAspectRatio, ImageUploadPreset> = {
  "16:9": IMAGE_UPLOAD_PRESETS.cmsBanner,
  "18:5": IMAGE_UPLOAD_PRESETS.cmsSubBanner,
  "4:3": IMAGE_UPLOAD_PRESETS.cmsOffer4x3,
  "1:1": IMAGE_UPLOAD_PRESETS.product,
  "2:1": IMAGE_UPLOAD_PRESETS.cmsWide2x1,
};

function defaultRouteForTarget(
  targetType: CmsBannerTargetType,
  targetId?: string | null,
): string {
  switch (targetType) {
    case "lab":
      return "/lab";
    case "rewards":
      return "/rewards";
    case "cart":
      return "/cart";
    case "category":
      return targetId ? `/home/category/${targetId}` : "/menu";
    case "menu_item":
      return targetId ? `/product/${targetId}` : "/menu";
    case "none":
      return "";
    default:
      return "/menu";
  }
}

function NavigationTargetFields({
  targetType,
  targetId,
  targetRoute,
  categories,
  products,
  allowNone = true,
  allowProduct = true,
  onChange,
}: {
  targetType: CmsBannerTargetType;
  targetId?: string | null;
  targetRoute: string;
  categories: CmsCategoryItem[];
  products: CmsProductItem[];
  allowNone?: boolean;
  allowProduct?: boolean;
  onChange: (patch: {
    targetType: CmsBannerTargetType;
    targetId?: string | null;
    targetRoute: string;
  }) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Select
        value={targetType}
        onChange={(e) => {
          const nextType = e.target.value as CmsBannerTargetType;
          const nextId =
            nextType === "category"
              ? categories[0]?.id ?? null
              : nextType === "menu_item"
                ? products[0]?.id ?? null
                : null;
          onChange({
            targetType: nextType,
            targetId: nextId,
            targetRoute: defaultRouteForTarget(nextType, nextId),
          });
        }}
        className="h-8 rounded-[10px] text-[12px]"
      >
        {allowNone && <option value="none">No Navigation</option>}
        <option value="menu">Full Menu</option>
        <option value="category">Specific Category</option>
        {allowProduct && <option value="menu_item">Specific Menu Item</option>}
        <option value="lab">Bruvi Lab</option>
        <option value="rewards">Rewards</option>
        <option value="cart">Cart</option>
        <option value="custom">Custom Route</option>
      </Select>

      {targetType === "category" && (
        <Select
          value={targetId ?? ""}
          onChange={(e) =>
            onChange({
              targetType,
              targetId: e.target.value || null,
              targetRoute: defaultRouteForTarget("category", e.target.value),
            })
          }
          className="h-8 rounded-[10px] text-[12px]"
        >
          <option value="">Select category...</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      )}

      {targetType === "menu_item" && (
        <Select
          value={targetId ?? ""}
          onChange={(e) =>
            onChange({
              targetType,
              targetId: e.target.value || null,
              targetRoute: defaultRouteForTarget("menu_item", e.target.value),
            })
          }
          className="h-8 rounded-[10px] text-[12px]"
        >
          <option value="">Select menu item...</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.formattedPrice})
            </option>
          ))}
        </Select>
      )}

      {targetType === "custom" && (
        <Input
          value={targetRoute}
          onChange={(e) =>
            onChange({
              targetType,
              targetId: null,
              targetRoute: e.target.value,
            })
          }
          placeholder="/menu or /rewards"
          className="h-8 rounded-[10px] text-[12px]"
        />
      )}
    </div>
  );
}

function SortableOrderChip({
  id,
  title,
  subtitle,
  onRemove,
}: {
  id: string;
  title: string;
  subtitle?: string;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });
  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-[10px] border border-border bg-white px-2.5 py-1.5 flex items-center gap-2",
        isDragging && "opacity-60 ring-2 ring-primary/30 z-20",
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${title}`}
        className="text-text-muted hover:text-text cursor-grab active:cursor-grabbing shrink-0"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-bold text-text truncate">{title}</p>
        {subtitle && (
          <p className="text-[10px] text-text-muted truncate">{subtitle}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${title}`}
        className="text-text-muted hover:text-error p-0.5 shrink-0 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function SortableOfferCard({
  item,
  index,
  aspectRatio,
  categories,
  products,
  onUploadClick,
  onUpdate,
  onRemove,
}: {
  item: CmsCustomOfferItem;
  index: number;
  aspectRatio: BannerAspectRatio;
  categories: CmsCategoryItem[];
  products: CmsProductItem[];
  onUploadClick: () => void;
  onUpdate: (patch: Partial<CmsCustomOfferItem>) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });
  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const thumbAspect =
    aspectRatio === "1:1"
      ? "aspect-square w-14"
      : aspectRatio === "4:3"
        ? "aspect-[4/3] w-16"
        : aspectRatio === "18:5"
          ? "aspect-[18/5] w-24"
          : "aspect-video w-20";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-[12px] border border-border bg-white p-3 flex flex-col gap-2.5",
        isDragging && "opacity-65 shadow-md ring-2 ring-primary/30 z-20",
      )}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder card ${index + 1}`}
          className="p-1 rounded-[6px] text-text-muted hover:text-text hover:bg-background-subtle cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        <div
          className={cn(
            "rounded-[8px] bg-[#1C3A66] overflow-hidden shrink-0 flex items-center justify-center",
            thumbAspect,
          )}
        >
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.title || `Card ${index + 1}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-4 h-4 text-[#A9D8F3]" />
          )}
        </div>

        <div className="flex-1 min-w-0 flex items-center gap-1.5">
          <Button
            type="button"
            variant="workspace"
            size="sm"
            onClick={onUploadClick}
          >
            <Upload className="w-3.5 h-3.5 text-primary" />
            <span>{item.imageUrl ? "Crop / Replace" : "Upload & Crop"}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="h-8 w-8 text-text-muted hover:text-error ml-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Input
          value={item.title ?? ""}
          onChange={(e) => onUpdate({ title: e.target.value })}
          placeholder="Title (optional)"
          className="h-8 rounded-[10px] text-[12px]"
        />
        <Input
          value={item.badge ?? ""}
          onChange={(e) => onUpdate({ badge: e.target.value })}
          placeholder="Badge (e.g. 20% OFF)"
          className="h-8 rounded-[10px] text-[12px]"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Input
          value={item.subtitle ?? ""}
          onChange={(e) => onUpdate({ subtitle: e.target.value })}
          placeholder="Subtitle (optional)"
          className="h-8 rounded-[10px] text-[12px]"
        />
        <Input
          value={item.ctaLabel ?? ""}
          onChange={(e) => onUpdate({ ctaLabel: e.target.value })}
          placeholder="CTA label (optional)"
          className="h-8 rounded-[10px] text-[12px]"
        />
      </div>

      <NavigationTargetFields
        targetType={item.targetType ?? "menu"}
        targetId={item.targetId}
        targetRoute={item.targetRoute ?? "/menu"}
        categories={categories}
        products={products}
        onChange={(patch) => onUpdate(patch)}
      />
    </div>
  );
}

export function CustomSectionDrawer({
  section,
  categories,
  products,
  cities,
  onClose,
  onSave,
}: CustomSectionDrawerProps) {
  if (!section) return null;

  return (
    <CustomSectionDrawerBody
      key={section.id}
      section={section}
      categories={categories}
      products={products}
      cities={cities}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

function CustomSectionDrawerBody({
  section,
  categories,
  products,
  cities,
  onClose,
  onSave,
}: Omit<CustomSectionDrawerProps, "section"> & { section: CmsSection }) {
  const cfg = section.config ?? {};
  const [title, setTitle] = useState<string>(
    typeof cfg.title === "string" ? cfg.title : section.label,
  );
  const [subtitle, setSubtitle] = useState<string>(
    typeof cfg.subtitle === "string" ? cfg.subtitle : "",
  );
  const [showHeader, setShowHeader] = useState<boolean>(
    cfg.showHeader !== false,
  );
  const [surfaceStyle, setSurfaceStyle] = useState<SurfaceStyle>(
    cfg.surfaceStyle === "warm" ||
      cfg.surfaceStyle === "brand" ||
      cfg.surfaceStyle === "navy"
      ? cfg.surfaceStyle
      : "none",
  );

  // Header CTA & Navigation
  const [showCta, setShowCta] = useState<boolean>(cfg.showCta !== false);
  const [ctaLabel, setCtaLabel] = useState<string>(
    typeof cfg.ctaLabel === "string" ? cfg.ctaLabel : "See all",
  );
  const [ctaTargetType, setCtaTargetType] = useState<CmsBannerTargetType>(
    typeof cfg.ctaTargetType === "string"
      ? (cfg.ctaTargetType as CmsBannerTargetType)
      : "menu",
  );
  const [ctaTargetId, setCtaTargetId] = useState<string | null>(
    typeof cfg.ctaTargetId === "string" ? cfg.ctaTargetId : null,
  );
  const [ctaTargetRoute, setCtaTargetRoute] = useState<string>(
    typeof cfg.ctaTargetRoute === "string" ? cfg.ctaTargetRoute : "/menu",
  );

  // Layout & style options
  const [layout, setLayout] = useState<"carousel" | "grid">(
    section.type === "custom_category_grid"
      ? cfg.layout === "carousel"
        ? "carousel"
        : "grid"
      : cfg.layout === "grid"
        ? "grid"
        : "carousel",
  );
  const [columns, setColumns] = useState<number>(
    typeof cfg.columns === "number"
      ? cfg.columns
      : section.type === "custom_category_grid"
        ? 3
        : 2,
  );
  const [showLabels, setShowLabels] = useState<boolean>(
    cfg.showLabels !== false,
  );
  const cardStyle: CategoryCardStyle = "tile";
  const [aspectRatio, setAspectRatio] = useState<BannerAspectRatio>(
    cfg.aspectRatio === "18:5" ||
      cfg.aspectRatio === "4:3" ||
      cfg.aspectRatio === "1:1" ||
      cfg.aspectRatio === "2:1"
      ? cfg.aspectRatio
      : "16:9",
  );
  const [autoPlay, setAutoPlay] = useState<boolean>(cfg.autoPlay !== false);
  const [showOverlayText, setShowOverlayText] = useState<boolean>(
    cfg.showOverlayText === true,
  );

  // Product display toggles
  const [showPrice, setShowPrice] = useState<boolean>(cfg.showPrice !== false);
  const [showAddButton, setShowAddButton] = useState<boolean>(
    cfg.showAddButton !== false,
  );
  const [showBadge, setShowBadge] = useState<boolean>(cfg.showBadge !== false);
  const [showCategory, setShowCategory] = useState<boolean>(
    cfg.showCategory !== false,
  );

  // Selection & Price Band options
  const [productIds, setProductIds] = useState<string[]>(
    Array.isArray(cfg.productIds) ? (cfg.productIds as string[]) : [],
  );
  const [categoryIds, setCategoryIds] = useState<string[]>(
    Array.isArray(cfg.categoryIds) ? (cfg.categoryIds as string[]) : [],
  );
  const [maxPriceRupees, setMaxPriceRupees] = useState<number>(
    typeof cfg.maxPriceRupees === "number" ? cfg.maxPriceRupees : 199,
  );
  const [selectAllProducts, setSelectAllProducts] = useState<boolean>(
    cfg.selectAll === true,
  );
  const [productSortBy, setProductSortBy] = useState<ProductSortBy>(
    cfg.sortBy === "price_asc" ||
      cfg.sortBy === "price_desc" ||
      cfg.sortBy === "popular" ||
      cfg.sortBy === "today_popular" ||
      cfg.sortBy === "most_purchased"
      ? cfg.sortBy
      : "manual",
  );
  const [priceBandSortBy, setPriceBandSortBy] = useState<ProductSortBy>(
    cfg.sortBy === "price_desc" ||
      cfg.sortBy === "popular" ||
      cfg.sortBy === "today_popular" ||
      cfg.sortBy === "most_purchased"
      ? cfg.sortBy
      : "price_asc",
  );
  const [priceBandLimit, setPriceBandLimit] = useState<number>(
    typeof cfg.limit === "number" ? cfg.limit : 12,
  );
  const [priceBandCategoryId, setPriceBandCategoryId] = useState<string>(
    typeof cfg.categoryId === "string" ? cfg.categoryId : "",
  );
  const [cityIds, setCityIds] = useState<string[]>(
    Array.isArray(cfg.cityIds) ? (cfg.cityIds as string[]) : [],
  );
  const [items, setItems] = useState<CmsCustomOfferItem[]>(
    Array.isArray(cfg.items) ? (cfg.items as CmsCustomOfferItem[]) : [],
  );

  const [search, setSearch] = useState("");
  const [drawerTab, setDrawerTab] = useState<"content" | "design" | "visibility">(
    "content",
  );
  const [productViewMode, setProductViewMode] = useState<"pick" | "order">(
    "pick",
  );
  const [cropTargetId, setCropTargetId] = useState<string | null>(null);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const isProductSection =
    section.type === "custom_product_carousel" ||
    section.type === "custom_product_grid";
  const isCategorySection = section.type === "custom_category_grid";
  const isPriceBand = section.type === "custom_price_band";
  const isMediaSection =
    section.type === "custom_banner" || section.type === "custom_offers";

  const filteredProducts = sortCmsProducts(
    products.filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase()),
    ),
    productSortBy,
  );

  const priceBandCount = products.filter(
    (p) =>
      p.available &&
      p.pricePaise > 0 &&
      p.pricePaise <= maxPriceRupees * 100 &&
      (!priceBandCategoryId ||
        p.category.toLowerCase() ===
          categories
            .find((c) => c.id === priceBandCategoryId)
            ?.name.toLowerCase()),
  ).length;

  const toggleProduct = (id: string) => {
    setSelectAllProducts(false);
    setProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredProducts.map((p) => p.id);
    const allFilteredSelected =
      filteredIds.length > 0 &&
      filteredIds.every((id) => productIds.includes(id));

    if (allFilteredSelected) {
      setSelectAllProducts(false);
      setProductIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      const merged = [
        ...productIds.filter((id) => !filteredIds.includes(id)),
        ...filteredIds,
      ];
      setProductIds(merged);
      setSelectAllProducts(search.trim().length === 0);
    }
  };

  const handleChangeProductSort = (nextSort: ProductSortBy) => {
    setProductSortBy(nextSort);
    if (nextSort !== "manual") {
      setProductIds((prev) => {
        const selectedItems = prev
          .map((id) => products.find((p) => p.id === id))
          .filter((p): p is CmsProductItem => Boolean(p));
        return sortCmsProducts(selectedItems, nextSort).map((p) => p.id);
      });
    }
  };

  const toggleCategory = (id: string) => {
    setCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleCity = (id: string) => {
    setCityIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleDragIdsEnd = (
    event: DragEndEvent,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
  ) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setter((prev) => {
        const oldIndex = prev.indexOf(String(active.id));
        const newIndex = prev.indexOf(String(over.id));
        if (oldIndex < 0 || newIndex < 0) return prev;
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  };

  const handleDragOffersEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setItems((prev) => {
        const oldIndex = prev.findIndex((i) => i.id === active.id);
        const newIndex = prev.findIndex((i) => i.id === over.id);
        if (oldIndex < 0 || newIndex < 0) return prev;
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  };

  const handleAddOfferCard = () => {
    const id = `offer-${Date.now()}`;
    setItems((prev) => [
      ...prev,
      {
        id,
        imageUrl: null,
        title: section.type === "custom_offers" ? "Festive Offer" : "",
        subtitle: "",
        badge: "",
        ctaLabel: "",
        targetType: "menu",
        targetId: null,
        targetRoute: "/menu",
      },
    ]);
  };

  const handleSaveClick = () => {
    const summaryParts: string[] = [];
    if (isProductSection) summaryParts.push(`${productIds.length} items`);
    if (isCategorySection)
      summaryParts.push(
        categoryIds.length > 0
          ? `${categoryIds.length} categories (${layout})`
          : `All categories (${layout})`,
      );
    if (isPriceBand) summaryParts.push(`Under ₹${maxPriceRupees} (${layout})`);
    if (isMediaSection)
      summaryParts.push(`${items.length} cards · ${aspectRatio}`);
    summaryParts.push(
      cityIds.length === 0 ? "All cities" : `${cityIds.length} cities`,
    );

    onSave({
      ...section,
      label: title.trim() || section.label,
      description: summaryParts.join(" · "),
      config: {
        ...(section.config ?? {}),
        title: title.trim() || section.label,
        subtitle: subtitle.trim(),
        showHeader,
        surfaceStyle,
        showCta,
        ctaLabel: showCta ? ctaLabel.trim() : "",
        ctaTargetType,
        ctaTargetId,
        ctaTargetRoute,
        layout,
        columns,
        showLabels,
        cardStyle,
        aspectRatio,
        autoPlay,
        showOverlayText,
        showPrice,
        showAddButton,
        showBadge,
        showCategory,
        productIds,
        categoryIds,
        maxPriceRupees,
        selectAll: selectAllProducts,
        sortBy: isPriceBand ? priceBandSortBy : productSortBy,
        limit: priceBandLimit,
        categoryId: priceBandCategoryId || null,
        cityIds,
        items,
      },
    });
    onClose();
  };

  const cropPreset = ASPECT_RATIO_PRESET[aspectRatio];

  return (
    <>
      <SlideOverDrawer
        open
        onClose={onClose}
        widthClassName="max-w-[660px]"
        overline="Custom Home Section"
        title={title || section.label}
        subtitle="Configure layout, display style, cropping, navigation, and drag-and-drop order."
        footer={
          <div className="flex items-center justify-between gap-2 w-full">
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
              onClick={handleSaveClick}
            >
              Apply Section
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          {/* Segmented Tab Bar */}
          <div className="grid grid-cols-3 gap-1 rounded-[12px] border border-border bg-background-subtle p-1">
            {(
              [
                { id: "content", label: "Content" },
                { id: "design", label: "Design & Layout" },
                {
                  id: "visibility",
                  label:
                    cityIds.length === 0
                      ? "Visibility (All)"
                      : `Visibility (${cityIds.length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDrawerTab(tab.id)}
                className={cn(
                  "h-8 rounded-[9px] text-[12px] font-bold transition-colors cursor-pointer",
                  drawerTab === tab.id
                    ? "bg-white text-primary shadow-xs border border-border/60"
                    : "text-text-secondary hover:text-text",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 2: DESIGN & LAYOUT */}
          {drawerTab === "design" && (
            <div className="flex flex-col gap-4">
              <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                    Header &amp; Surface Style
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-text-muted">
                      Show Header
                    </span>
                    <Switch
                      checked={showHeader}
                      onCheckedChange={setShowHeader}
                      aria-label="Toggle section header"
                    />
                  </div>
                </div>

                {showHeader && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-text-muted">
                        Title
                      </label>
                      <Input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="h-9 rounded-[10px] bg-white text-[13px]"
                        placeholder={
                          isPriceBand
                            ? `Under ₹${maxPriceRupees}`
                            : "Weekend Specials"
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-text-muted">
                        Subtitle (optional)
                      </label>
                      <Input
                        value={subtitle}
                        onChange={(e) => setSubtitle(e.target.value)}
                        className="h-9 rounded-[10px] bg-white text-[13px]"
                        placeholder="Curated for you"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-text-muted">
                    Container Surface
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: "none", label: "Clean", dot: "bg-white border-border" },
                        { id: "warm", label: "Warm", dot: "bg-[#F7F2E8] border-[#E2D6BE]" },
                        { id: "brand", label: "Sky", dot: "bg-[#E8F5FD] border-[#A9D8F3]" },
                        { id: "navy", label: "Navy", dot: "bg-[#0F2340] border-[#0F2340]" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSurfaceStyle(opt.id)}
                        className={cn(
                          "h-8 rounded-[10px] border text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5",
                          surfaceStyle === opt.id
                            ? "bg-primary text-white border-primary"
                            : "bg-white text-text-secondary border-border",
                        )}
                      >
                        <span className={cn("w-2.5 h-2.5 rounded-full border", opt.dot)} />
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {section.type !== "custom_banner" && (
                  <div className="pt-2 border-t border-border/70 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-bold text-text">
                        Header Action Link
                      </span>
                      <Switch
                        checked={showCta}
                        onCheckedChange={setShowCta}
                        aria-label="Toggle header CTA"
                      />
                    </div>
                    {showCta && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-start">
                        <Input
                          value={ctaLabel}
                          onChange={(e) => setCtaLabel(e.target.value)}
                          className="h-8 rounded-[10px] bg-white text-[12px]"
                          placeholder="See all"
                        />
                        <NavigationTargetFields
                          targetType={ctaTargetType}
                          targetId={ctaTargetId}
                          targetRoute={ctaTargetRoute}
                          categories={categories}
                          products={products}
                          allowNone={false}
                          allowProduct={false}
                          onChange={(patch) => {
                            setCtaTargetType(patch.targetType);
                            setCtaTargetId(patch.targetId ?? null);
                            setCtaTargetRoute(patch.targetRoute);
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {(isProductSection || isPriceBand) && (
                <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-2.5">
                  <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                    Product Card Display
                  </p>
                  {(section.type === "custom_product_grid" ||
                    (isPriceBand && layout === "grid")) && (
                    <div className="flex items-center justify-between">
                      <span className="text-caption-bold text-text">
                        Grid Columns
                      </span>
                      <div className="flex items-center gap-1">
                        {[2, 3].map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => setColumns(col)}
                            className={cn(
                              "h-7 px-2.5 rounded-full text-[11px] font-bold border cursor-pointer",
                              columns === col
                                ? "bg-primary text-white border-primary"
                                : "bg-white text-text-secondary border-border",
                            )}
                          >
                            {col} Cols
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "Price", checked: showPrice, set: setShowPrice },
                      {
                        label: "+ Add Button",
                        checked: showAddButton,
                        set: setShowAddButton,
                      },
                      { label: "Badges", checked: showBadge, set: setShowBadge },
                      {
                        label: "Category Tag",
                        checked: showCategory,
                        set: setShowCategory,
                      },
                    ].map((opt) => (
                      <label
                        key={opt.label}
                        className="rounded-[10px] border border-border bg-white px-2.5 py-1.5 flex items-center justify-between cursor-pointer"
                      >
                        <span className="text-[12px] font-semibold text-text">
                          {opt.label}
                        </span>
                        <Switch
                          checked={opt.checked}
                          onCheckedChange={opt.set}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {isCategorySection && (
                <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-3">
                  <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                    Category Layout &amp; Style
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {(["carousel", "grid"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setLayout(mode)}
                          className={cn(
                            "h-7 px-2.5 rounded-full text-[11px] font-bold border cursor-pointer capitalize",
                            layout === mode
                              ? "bg-primary text-white border-primary"
                              : "bg-white text-text-secondary border-border",
                          )}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                    {layout === "grid" && (
                      <div className="flex items-center gap-1">
                        {[3, 4].map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => setColumns(col)}
                            className={cn(
                              "h-7 px-2.5 rounded-full text-[11px] font-bold border cursor-pointer",
                              columns === col
                                ? "bg-primary text-white border-primary"
                                : "bg-white text-text-secondary border-border",
                            )}
                          >
                            {col} Cols
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <label className="flex items-center justify-between rounded-[10px] border border-border bg-white px-2.5 py-1.5 cursor-pointer">
                    <span className="text-[12px] font-semibold text-text">
                      Show Category Names
                    </span>
                    <Switch
                      checked={showLabels}
                      onCheckedChange={setShowLabels}
                    />
                  </label>
                </div>
              )}

              {isMediaSection && (
                <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-3">
                  <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                    Aspect Ratio &amp; Behavior
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(["16:9", "18:5", "4:3", "1:1", "2:1"] as const).map((ar) => (
                      <button
                        key={ar}
                        type="button"
                        onClick={() => setAspectRatio(ar)}
                        className={cn(
                          "h-7 px-2.5 rounded-full text-[11px] font-bold border cursor-pointer",
                          aspectRatio === ar
                            ? "bg-primary text-white border-primary"
                            : "bg-white text-text-secondary border-border",
                        )}
                      >
                        {ar}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <label className="flex items-center gap-2 text-[12px] font-semibold text-text cursor-pointer">
                      <Switch
                        checked={showOverlayText}
                        onCheckedChange={setShowOverlayText}
                      />
                      <span>Show Text Overlay</span>
                    </label>
                    {section.type === "custom_banner" && (
                      <label className="flex items-center gap-2 text-[12px] font-semibold text-text cursor-pointer">
                        <Switch
                          checked={autoPlay}
                          onCheckedChange={setAutoPlay}
                        />
                        <span>Auto-Scroll Slides</span>
                      </label>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 1: CONTENT */}
          {drawerTab === "content" && (
            <div className="flex flex-col gap-4">
              {/* Quick Section Title */}
              <div className="flex items-center gap-2.5">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 rounded-[10px] bg-white flex-1 font-semibold"
                  placeholder={
                    isPriceBand ? `Under ₹${maxPriceRupees}` : "Section heading..."
                  }
                />
                <Badge variant="outline" className="shrink-0 h-9 px-3 rounded-[10px]">
                  {surfaceStyle === "none" ? "Clean" : surfaceStyle.toUpperCase()}
                </Badge>
              </div>

              {/* 1. Under ₹X Price Band Config */}
              {isPriceBand && (
                <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                      Price Band Rules
                    </p>
                    <Badge variant="brand">{priceBandCount} matching</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={10}
                      max={5000}
                      value={maxPriceRupees}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setMaxPriceRupees(val);
                        if (title.startsWith("Under ₹") || !title.trim()) {
                          setTitle(`Under ₹${val}`);
                        }
                      }}
                      className="rounded-[12px] bg-white w-28"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {PRICE_PRESETS.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            setMaxPriceRupees(p);
                            if (title.startsWith("Under ₹") || !title.trim()) {
                              setTitle(`Under ₹${p}`);
                            }
                          }}
                          className={cn(
                            "h-8 px-2.5 rounded-full border text-caption-bold cursor-pointer",
                            maxPriceRupees === p
                              ? "bg-primary text-white border-primary"
                              : "bg-white text-text-secondary border-border",
                          )}
                        >
                          ₹{p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Select
                      value={priceBandCategoryId}
                      onChange={(e) => setPriceBandCategoryId(e.target.value)}
                      className="h-9 rounded-[10px] bg-white text-[12px]"
                    >
                      <option value="">All Categories</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                    <Select
                      value={priceBandSortBy}
                      onChange={(e) =>
                        setPriceBandSortBy(e.target.value as ProductSortBy)
                      }
                      className="h-9 rounded-[10px] bg-white text-[12px]"
                    >
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                      <option value="popular">Popular</option>
                      <option value="today_popular">Today&apos;s Popular</option>
                      <option value="most_purchased">Most Purchased</option>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1">
                      {(["carousel", "grid"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setLayout(mode)}
                          className={cn(
                            "flex-1 h-8 rounded-[10px] text-[11px] font-bold border cursor-pointer capitalize",
                            layout === mode
                              ? "bg-primary text-white border-primary"
                              : "bg-white text-text-secondary border-border",
                          )}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                    <Select
                      value={String(priceBandLimit)}
                      onChange={(e) => setPriceBandLimit(Number(e.target.value))}
                      className="h-8 rounded-[10px] bg-white text-[12px]"
                    >
                      <option value="6">Max 6 items</option>
                      <option value="12">Max 12 items</option>
                      <option value="20">Max 20 items</option>
                    </Select>
                  </div>
                </div>
              )}

              {/* 2. Product Multi-Select + Sort + Select All + Drag-and-Drop Order */}
              {isProductSection && (
                <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: "pick", label: `Browse & Pick (${filteredProducts.length})` },
                          { id: "order", label: `Drag Order (${productIds.length})` },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setProductViewMode(mode.id)}
                          className={cn(
                            "h-7 px-3 rounded-full text-[11px] font-bold border cursor-pointer",
                            productViewMode === mode.id
                              ? "bg-primary text-white border-primary"
                              : "bg-white text-text-secondary border-border",
                          )}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant="brand">
                        {selectAllProducts
                          ? `All (${products.length})`
                          : `${productIds.length} selected`}
                      </Badge>
                      <Button
                        type="button"
                        variant="workspace"
                        size="sm"
                        onClick={handleSelectAllFiltered}
                        className="h-7 px-2.5 text-[11px] font-bold"
                      >
                        {filteredProducts.length > 0 &&
                        filteredProducts.every((p) => productIds.includes(p.id))
                          ? "Clear All"
                          : `Select All (${filteredProducts.length})`}
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search menu items..."
                        className="pl-9 h-9 rounded-[10px] bg-white"
                      />
                    </div>
                    <Select
                      value={productSortBy}
                      onChange={(e) =>
                        handleChangeProductSort(e.target.value as ProductSortBy)
                      }
                      className="h-9 rounded-[10px] bg-white text-[12px]"
                    >
                      <option value="manual">Sort: Custom Drag Order</option>
                      <option value="price_asc">Sort: Price Low to High</option>
                      <option value="price_desc">Sort: Price High to Low</option>
                      <option value="popular">Sort: Popular</option>
                      <option value="today_popular">Sort: Today&apos;s Popular</option>
                      <option value="most_purchased">Sort: Most Purchased</option>
                    </Select>
                  </div>

                  {productViewMode === "order" ? (
                    productIds.length === 0 ? (
                      <p className="text-caption text-text-muted py-6 text-center">
                        No products selected yet. Switch to &ldquo;Browse &amp; Pick&rdquo; to select items.
                      </p>
                    ) : (
                      <div className="max-h-[340px] overflow-y-auto pr-1">
                        <DndContext
                          sensors={sensors}
                          collisionDetection={closestCenter}
                          onDragEnd={(e) => {
                            setProductSortBy("manual");
                            handleDragIdsEnd(e, setProductIds);
                          }}
                        >
                          <SortableContext
                            items={productIds}
                            strategy={verticalListSortingStrategy}
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {productIds.map((pid) => {
                                const prod = products.find((p) => p.id === pid);
                                if (!prod) return null;
                                return (
                                  <SortableOrderChip
                                    key={pid}
                                    id={pid}
                                    title={prod.name}
                                    subtitle={`${prod.category} · ${prod.formattedPrice}`}
                                    onRemove={() => toggleProduct(pid)}
                                  />
                                );
                              })}
                            </div>
                          </SortableContext>
                        </DndContext>
                      </div>
                    )
                  ) : (
                    <div className="max-h-[340px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                      {filteredProducts.map((prod) => {
                        const selected = productIds.includes(prod.id);
                        return (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => toggleProduct(prod.id)}
                            className={cn(
                              "w-full rounded-[10px] border p-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer",
                              selected
                                ? "border-primary bg-surface-brand/35"
                                : "border-border bg-white hover:border-border-input",
                            )}
                          >
                            <span
                              className={cn(
                                "w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0",
                                selected
                                  ? "bg-primary border-primary text-white"
                                  : "border-border-input",
                              )}
                            >
                              {selected && <Check className="w-3 h-3" />}
                            </span>
                            <div className="w-8 h-8 rounded-[8px] bg-surface-warm overflow-hidden shrink-0">
                              {prod.imageUrl && (
                                <img
                                  src={prod.imageUrl}
                                  alt={prod.name}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-caption-bold text-text truncate">
                                {prod.name}
                              </p>
                              <p className="text-[11px] text-text-muted truncate">
                                {prod.category} · {prod.formattedPrice}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 3. Category Grid / Carousel Config + Drag-and-Drop Order */}
              {isCategorySection && (
                <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                      Categories &amp; Order
                    </p>
                    <Badge variant="brand">
                      {categoryIds.length > 0
                        ? `${categoryIds.length} selected`
                        : "All active"}
                    </Badge>
                  </div>

                  {categoryIds.length > 0 && (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(e) => handleDragIdsEnd(e, setCategoryIds)}
                    >
                      <SortableContext
                        items={categoryIds}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {categoryIds.map((cid) => {
                            const cat = categories.find((c) => c.id === cid);
                            if (!cat) return null;
                            return (
                              <SortableOrderChip
                                key={cid}
                                id={cid}
                                title={cat.name}
                                onRemove={() => toggleCategory(cid)}
                              />
                            );
                          })}
                        </div>
                      </SortableContext>
                    </DndContext>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => {
                      const selected = categoryIds.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleCategory(cat.id)}
                          className={cn(
                            "h-9 px-3 rounded-[10px] border inline-flex items-center gap-2 text-caption-bold cursor-pointer",
                            selected
                              ? "border-primary bg-surface-brand/40 text-primary"
                              : "border-border bg-white text-text-secondary",
                          )}
                        >
                          <BruviIcon name={cat.icon} size={15} />
                          <span>{cat.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. Banner / Festive Offers Cards + Cropping + DnD */}
              {isMediaSection && (
                <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                      {section.type === "custom_offers"
                        ? `Offer Image Cards (${aspectRatio})`
                        : `Banner Slides (${aspectRatio})`}
                    </p>
                    <Button
                      type="button"
                      variant="workspace"
                      size="sm"
                      onClick={handleAddOfferCard}
                    >
                      <Plus className="w-3.5 h-3.5 text-primary" />
                      <span>Add Card</span>
                    </Button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={cropPreset.acceptTypes.join(",")}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (fileInputRef.current) fileInputRef.current.value = "";
                      if (file) setPendingCropFile(file);
                    }}
                  />

                  {items.length === 0 ? (
                    <p className="text-caption text-text-muted py-6 text-center">
                      Click &ldquo;Add Card&rdquo; to upload &amp; crop an image and link a destination.
                    </p>
                  ) : (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleDragOffersEnd}
                    >
                      <SortableContext
                        items={items.map((i) => i.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="flex flex-col gap-2.5">
                          {items.map((item, idx) => (
                            <SortableOfferCard
                              key={item.id}
                              item={item}
                              index={idx}
                              aspectRatio={aspectRatio}
                              categories={categories}
                              products={products}
                              onUploadClick={() => {
                                setCropTargetId(item.id);
                                fileInputRef.current?.click();
                              }}
                              onUpdate={(patch) =>
                                setItems((prev) =>
                                  prev.map((x) =>
                                    x.id === item.id ? { ...x, ...patch } : x,
                                  ),
                                )
                              }
                              onRemove={() =>
                                setItems((prev) =>
                                  prev.filter((x) => x.id !== item.id),
                                )
                              }
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CITY VISIBILITY */}
          {drawerTab === "visibility" && (
            <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                  City Visibility
                </p>
                <button
                  type="button"
                  onClick={() => setCityIds([])}
                  className={cn(
                    "text-[11px] font-bold px-2.5 py-1 rounded-full border cursor-pointer",
                    cityIds.length === 0
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-text-secondary border-border",
                  )}
                >
                  All Cities
                </button>
              </div>
              <p className="text-[12px] text-text-muted">
                Choose which cities see this section, or leave &ldquo;All Cities&rdquo; active for global rollout.
              </p>
              <div className="flex flex-wrap gap-2">
                {cities.map((city) => {
                  const selected = cityIds.includes(city.id);
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => toggleCity(city.id)}
                      className={cn(
                        "h-8 px-3 rounded-full border text-caption-bold inline-flex items-center gap-1.5 cursor-pointer",
                        selected
                          ? "bg-surface-brand border-primary text-primary"
                          : "bg-white border-border text-text-secondary",
                      )}
                    >
                      <MapPin className="w-3 h-3" />
                      <span>{city.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </SlideOverDrawer>

      <ImageCropModal
        file={pendingCropFile}
        preset={cropPreset}
        title={`Crop image (${cropPreset.aspectLabel})`}
        onCancel={() => {
          setPendingCropFile(null);
          setCropTargetId(null);
        }}
        onConfirm={async ({ file }) => {
          const url = await CmsApi.uploadHeroImage(file);
          if (cropTargetId) {
            setItems((prev) =>
              prev.map((x) =>
                x.id === cropTargetId ? { ...x, imageUrl: url } : x,
              ),
            );
          }
          setPendingCropFile(null);
          setCropTargetId(null);
        }}
      />
    </>
  );
}
