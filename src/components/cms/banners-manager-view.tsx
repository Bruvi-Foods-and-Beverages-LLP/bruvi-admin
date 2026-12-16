"use client";

import React, { useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { ImageCropModal } from "@/components/media/image-crop-modal";
import { IMAGE_UPLOAD_PRESETS } from "@/lib/images/process-image";
import { CmsApi } from "@/lib/api/cms";
import { cn } from "@/lib/utils/cn";
import type {
  CmsBannerItem,
  CmsBannerTargetType,
  CmsCategoryItem,
  CmsCityOption,
  CmsLabPreviewConfig,
  CmsProductItem,
} from "@/types/cms";
import {
  Pencil,
  Plus,
  Upload,
  Trash2,
  Image as ImageIcon,
  Loader2,
  MapPin,
  X,
} from "lucide-react";

interface BannersManagerViewProps {
  banners: CmsBannerItem[];
  categories: CmsCategoryItem[];
  products: CmsProductItem[];
  lab: CmsLabPreviewConfig;
  cities: CmsCityOption[];
  onSaveBanner: (banner: CmsBannerItem, isNew: boolean) => Promise<void>;
  onToggleBanner: (banner: CmsBannerItem, enabled: boolean) => Promise<void>;
  onDeleteBanner: (id: string) => Promise<void>;
}

const TARGET_TYPE_OPTIONS: { value: CmsBannerTargetType; label: string }[] = [
  { value: "menu", label: "Full Menu" },
  { value: "menu_item", label: "Menu Item (Product)" },
  { value: "category", label: "Category" },
  { value: "lab", label: "Bruvi Lab" },
  { value: "rewards", label: "Rewards & Loyalty" },
  { value: "custom", label: "Custom Route" },
];

function createDraftBanner(
  slot: "hero_image" | "sub_banner",
  displayOrder: number,
): CmsBannerItem {
  if (slot === "hero_image") {
    return {
      id: `draft-hero-${Date.now()}`,
      slot: "hero_image",
      aspectRatio: "16:9",
      imageUrl: null,
      altText: "",
      ctaLabel: "Explore Menu",
      tag: "",
      title: "",
      subtitle: "",
      surfaceColor: "#1C3A66",
      darkSurfaceColor: "#0F2340",
      tagColor: "#A9D8F3",
      darkTagColor: "#A9D8F3",
      targetType: "menu",
      targetId: null,
      targetRoute: "/menu",
      cityIds: [],
      displayOrder,
      enabled: true,
    };
  }
  return {
    id: `draft-sub-${Date.now()}`,
    slot: "sub_banner",
    aspectRatio: "18:5",
    imageUrl: null,
    altText: "",
    ctaLabel: null,
    tag: "",
    title: "",
    subtitle: "",
    surfaceColor: "#EBF1DE",
    darkSurfaceColor: "#1B2816",
    tagColor: "#566F2C",
    darkTagColor: "#8DAA57",
    targetType: "menu",
    targetId: null,
    targetRoute: "/menu",
    cityIds: [],
    displayOrder,
    enabled: true,
  };
}

export function BannersManagerView({
  banners,
  categories,
  products,
  lab,
  cities,
  onSaveBanner,
  onToggleBanner,
  onDeleteBanner,
}: BannersManagerViewProps) {
  const [drawerBanner, setDrawerBanner] = useState<CmsBannerItem | null>(null);
  const [isNewDraft, setIsNewDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const heroBanners = banners.filter((b) => b.slot === "hero_image");
  const subBanners = banners.filter((b) => b.slot === "sub_banner");

  const openNewDrawer = (slot: "hero_image" | "sub_banner") => {
    const order =
      slot === "hero_image" ? heroBanners.length : subBanners.length;
    setDrawerBanner(createDraftBanner(slot, order));
    setIsNewDraft(true);
    setSaveError(null);
    setPendingCropFile(null);
  };

  const openEditDrawer = (banner: CmsBannerItem) => {
    setDrawerBanner({
      ...banner,
      aspectRatio: banner.slot === "sub_banner" ? "18:5" : "16:9",
      targetType: banner.targetType ?? "menu",
      cityIds: banner.cityIds ?? [],
    });
    setIsNewDraft(false);
    setSaveError(null);
    setPendingCropFile(null);
  };

  const closeDrawer = () => {
    setDrawerBanner(null);
    setIsNewDraft(false);
    setSaveError(null);
    setPendingCropFile(null);
  };

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!file || !drawerBanner) return;
    setPendingCropFile(file);
  };

  const handleTargetTypeChange = (targetType: CmsBannerTargetType) => {
    if (!drawerBanner) return;
    if (targetType === "menu") {
      setDrawerBanner({
        ...drawerBanner,
        targetType,
        targetId: null,
        targetRoute: "/menu",
      });
    } else if (targetType === "rewards") {
      setDrawerBanner({
        ...drawerBanner,
        targetType,
        targetId: null,
        targetRoute: "/rewards",
      });
    } else if (targetType === "lab") {
      setDrawerBanner({
        ...drawerBanner,
        targetType,
        targetId: null,
        targetRoute: "/lab",
      });
    } else if (targetType === "menu_item") {
      const first = products[0];
      setDrawerBanner({
        ...drawerBanner,
        targetType,
        targetId: first?.id ?? null,
        targetRoute: first ? `/menu/product/${first.id}` : "/menu",
      });
    } else if (targetType === "category") {
      const first = categories[0];
      setDrawerBanner({
        ...drawerBanner,
        targetType,
        targetId: first?.id ?? null,
        targetRoute: first ? `/menu?category=${first.id}` : "/menu",
      });
    } else {
      setDrawerBanner({
        ...drawerBanner,
        targetType: "custom",
        targetId: null,
      });
    }
  };

  const handleToggleCity = (cityId: string) => {
    if (!drawerBanner) return;
    const current = drawerBanner.cityIds ?? [];
    const next = current.includes(cityId)
      ? current.filter((id) => id !== cityId)
      : [...current, cityId];
    setDrawerBanner({ ...drawerBanner, cityIds: next });
  };

  const handleSave = async () => {
    if (!drawerBanner) return;
    setSaving(true);
    setSaveError(null);
    try {
      await onSaveBanner(drawerBanner, isNewDraft);
      closeDrawer();
    } catch {
      setSaveError("Could not sync banner with database. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const formatCitySummary = (cityIds?: string[]) => {
    if (!cityIds || cityIds.length === 0) return "All Cities";
    const names = cityIds
      .map((id) => cities.find((c) => c.id === id)?.name)
      .filter(Boolean);
    if (names.length === 0) return `${cityIds.length} city`;
    return names.join(", ");
  };

  const isSubBanner = drawerBanner?.slot === "sub_banner";
  const activePreset = isSubBanner
    ? IMAGE_UPLOAD_PRESETS.cmsSubBanner
    : IMAGE_UPLOAD_PRESETS.cmsBanner;

  return (
    <div className="flex flex-col gap-5">
      {/* 1. 16:9 Image-Only Hero Banners (Above Your Usual) */}
      <Card className="rounded-[16px] shadow-none">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                Above Your Usual · 16:9
              </p>
              <Badge variant="brand">Image-Only + Navigation</Badge>
            </div>
            <CardTitle className="mt-0.5 text-[18px] font-extrabold text-text">
              16:9 Hero Image Banners ({heroBanners.length})
            </CardTitle>
            <p className="text-caption text-text-secondary mt-0.5">
              Full-width 16:9 image slides with city targeting, optional CTA button, and deep-link navigation.
            </p>
          </div>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => openNewDrawer("hero_image")}
          >
            <Plus className="w-4 h-4 text-primary" />
            <span>Add 16:9 Slide</span>
          </Button>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          {heroBanners.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-border bg-background-subtle/50 py-10 px-4 flex flex-col items-center justify-center text-center gap-2">
              <div className="w-11 h-11 rounded-[12px] bg-surface-brand text-primary flex items-center justify-center">
                <ImageIcon className="w-5 h-5" />
              </div>
              <p className="text-label text-text">No 16:9 hero slides yet</p>
              <p className="text-caption text-text-muted max-w-sm">
                Add an image-only 16:9 banner above Your Usual with navigation to a menu item, category, or Bruvi Lab.
              </p>
              <Button
                type="button"
                variant="default"
                size="compact"
                className="mt-2"
                onClick={() => openNewDrawer("hero_image")}
              >
                <Plus className="w-4 h-4" />
                <span>Add 16:9 Slide</span>
              </Button>
            </div>
          ) : (
            heroBanners.map((banner, idx) => (
              <div
                key={banner.id}
                className={cn(
                  "rounded-[14px] border border-border bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors",
                  !banner.enabled && "bg-background-subtle/60 opacity-80",
                )}
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="w-28 aspect-video rounded-[10px] border border-border bg-[#1C3A66] overflow-hidden shrink-0 flex items-center justify-center">
                    {banner.imageUrl ? (
                      <img
                        src={banner.imageUrl}
                        alt={banner.altText || `Hero slide ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-[#A9D8F3]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="brand">Slide #{idx + 1} · 16:9</Badge>
                      <Badge variant="outline">
                        <MapPin className="w-3 h-3 mr-1" />
                        {formatCitySummary(banner.cityIds)}
                      </Badge>
                      {banner.ctaLabel && (
                        <Badge variant="outline">CTA: {banner.ctaLabel}</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-label text-text truncate">
                      {banner.altText || `Hero Image Banner #${idx + 1}`}
                    </p>
                    <p className="text-caption text-text-secondary truncate">
                      Opens{" "}
                      <code className="text-primary font-semibold">
                        {banner.targetRoute}
                      </code>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="workspace"
                    size="compact"
                    onClick={() => openEditDrawer(banner)}
                  >
                    <Pencil className="w-3.5 h-3.5 text-text-muted" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Delete slide"
                    onClick={() => void onDeleteBanner(banner.id)}
                    className="h-9 w-9 text-text-muted hover:text-error"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <Switch
                    checked={banner.enabled}
                    onCheckedChange={(enabled) =>
                      void onToggleBanner(banner, enabled)
                    }
                    aria-label={`Toggle hero slide ${idx + 1}`}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* 2. Elongated Sub-Banners (18:5 Image-Only Strip matching Bruvi Lab Banner size, No Button) */}
      <Card className="rounded-[16px] shadow-none">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                Elongated Strip · 18:5
              </p>
              <Badge variant="outline">Image-Only · No Button</Badge>
            </div>
            <CardTitle className="mt-0.5 text-[18px] font-extrabold text-text">
              Sub-Banners ({subBanners.length})
            </CardTitle>
            <p className="text-caption text-text-secondary mt-0.5">
              Same compact height as the Bruvi Lab Banner (358×100 / 18:5). Pure image with tap navigation and city targeting.
            </p>
          </div>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => openNewDrawer("sub_banner")}
          >
            <Plus className="w-4 h-4 text-primary" />
            <span>Add Sub-Banner</span>
          </Button>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          {subBanners.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-border bg-background-subtle/50 py-10 px-4 flex flex-col items-center justify-center text-center gap-2">
              <div className="w-11 h-11 rounded-[12px] bg-surface-brand text-primary flex items-center justify-center">
                <ImageIcon className="w-5 h-5" />
              </div>
              <p className="text-label text-text">No sub-banners yet</p>
              <p className="text-caption text-text-muted max-w-sm">
                Add an elongated 18:5 image strip with deep-link navigation to any menu item, category, or Bruvi Lab.
              </p>
              <Button
                type="button"
                variant="default"
                size="compact"
                className="mt-2"
                onClick={() => openNewDrawer("sub_banner")}
              >
                <Plus className="w-4 h-4" />
                <span>Add Sub-Banner</span>
              </Button>
            </div>
          ) : (
            subBanners.map((banner, idx) => (
              <div
                key={banner.id}
                className={cn(
                  "rounded-[14px] border border-border bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors",
                  !banner.enabled && "bg-background-subtle/60 opacity-80",
                )}
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  {/* 18:5 Elongated Thumbnail */}
                  <div className="w-36 aspect-[358/100] rounded-[10px] border border-border bg-[#EBF1DE] overflow-hidden shrink-0 flex items-center justify-center">
                    {banner.imageUrl ? (
                      <img
                        src={banner.imageUrl}
                        alt={
                          banner.altText ||
                          banner.title ||
                          `Sub-banner ${idx + 1}`
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-[#566F2C]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">
                        Sub-Banner #{idx + 1} · 18:5
                      </Badge>
                      <Badge variant="outline">
                        <MapPin className="w-3 h-3 mr-1" />
                        {formatCitySummary(banner.cityIds)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-label text-text truncate">
                      {banner.altText ||
                        banner.title ||
                        `Elongated Sub-Banner #${idx + 1}`}
                    </p>
                    <p className="text-caption text-text-secondary truncate">
                      Opens{" "}
                      <code className="text-primary font-semibold">
                        {banner.targetRoute}
                      </code>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="workspace"
                    size="compact"
                    onClick={() => openEditDrawer(banner)}
                  >
                    <Pencil className="w-3.5 h-3.5 text-text-muted" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Delete sub-banner"
                    onClick={() => void onDeleteBanner(banner.id)}
                    className="h-9 w-9 text-text-muted hover:text-error"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <Switch
                    checked={banner.enabled}
                    onCheckedChange={(enabled) =>
                      void onToggleBanner(banner, enabled)
                    }
                    aria-label={`Toggle sub-banner ${idx + 1}`}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Instant Slide-Over Banner Editor (Unified for 16:9 Hero & 18:5 Sub-Banner) */}
      <SlideOverDrawer
        open={Boolean(drawerBanner)}
        onClose={closeDrawer}
        overline={
          isSubBanner
            ? isNewDraft
              ? "New 18:5 Sub-Banner"
              : "Edit 18:5 Sub-Banner"
            : isNewDraft
              ? "New 16:9 Hero Slide"
              : "Edit 16:9 Hero Slide"
        }
        title={
          drawerBanner?.altText ||
          (isSubBanner
            ? "Elongated Sub-Banner (18:5)"
            : "16:9 Image-Only Hero Banner")
        }
        subtitle="Upload & crop image, set navigation target, and select city visibility."
        footer={
          <div className="flex items-center justify-between gap-2 w-full">
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={closeDrawer}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {saving
                  ? "Saving…"
                  : isNewDraft
                    ? "Create & Save"
                    : "Save Changes"}
              </span>
            </Button>
          </div>
        }
      >
        {drawerBanner && (
          <div className="flex flex-col gap-5">
            {saveError && (
              <div className="rounded-[12px] bg-error-surface border border-error/20 px-3 py-2 text-caption-bold text-error">
                {saveError}
              </div>
            )}

            {/* Image Upload & Aspect Preview */}
            <div className="flex flex-col gap-3">
              <div
                className={cn(
                  "relative w-full rounded-[12px] border border-border overflow-hidden flex items-center justify-center",
                  isSubBanner
                    ? "aspect-[358/100] bg-[#EBF1DE]"
                    : "aspect-video bg-[#1C3A66]",
                )}
              >
                {drawerBanner.imageUrl ? (
                  <>
                    <img
                      src={drawerBanner.imageUrl}
                      alt={drawerBanner.altText || "Banner preview"}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Clear image"
                      onClick={() =>
                        setDrawerBanner({ ...drawerBanner, imageUrl: null })
                      }
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#0F2340]/75 text-white flex items-center justify-center hover:bg-[#0F2340]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <div
                    className={cn(
                      "flex flex-col items-center gap-1 px-4 text-center",
                      isSubBanner ? "text-[#566F2C]" : "text-[#A9D8F3]",
                    )}
                  >
                    <ImageIcon className="w-5 h-5" />
                    <span className="text-caption-bold">
                      {isSubBanner
                        ? "Elongated 18:5 Strip (1080×300 recommended)"
                        : "16:9 Image Required (1280×720 recommended)"}
                    </span>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept={activePreset.acceptTypes.join(",")}
                className="hidden"
                onChange={handleFilePicked}
              />
              <Button
                type="button"
                variant="workspace"
                size="compact"
                onClick={() => fileInputRef.current?.click()}
                className="w-full"
              >
                <Upload className="w-4 h-4 text-primary" />
                <span>
                  {drawerBanner.imageUrl
                    ? `Replace & Crop ${isSubBanner ? "18:5" : "16:9"} Image`
                    : `Upload & Crop ${isSubBanner ? "18:5" : "16:9"} Image`}
                </span>
              </Button>

              <div className="flex flex-col gap-1.5">
                <label className="text-caption-bold text-text">Image URL</label>
                <Input
                  value={drawerBanner.imageUrl ?? ""}
                  onChange={(e) =>
                    setDrawerBanner({
                      ...drawerBanner,
                      imageUrl: e.target.value || null,
                    })
                  }
                  className="rounded-[12px]"
                  placeholder="https://..."
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-caption-bold text-text">
                  Banner Label / Alt Text
                </label>
                <Input
                  value={drawerBanner.altText ?? ""}
                  onChange={(e) =>
                    setDrawerBanner({
                      ...drawerBanner,
                      altText: e.target.value,
                    })
                  }
                  className="rounded-[12px]"
                  placeholder={
                    isSubBanner
                      ? "Morning Phin 2× Beans Strip"
                      : "Summer Salted Cream Launch"
                  }
                />
              </div>

              {/* Optional CTA Button Toggle (Hero Image Banner only; Sub-Banner has no button) */}
              {!isSubBanner && (
                <div className="rounded-[12px] border border-border bg-background-subtle/40 p-3 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-caption-bold text-text">
                        Navigation Button (CTA)
                      </p>
                      <p className="text-[11px] text-text-muted">
                        Disable for a pure image-only slide with no overlay button.
                      </p>
                    </div>
                    <Switch
                      checked={Boolean(drawerBanner.ctaLabel)}
                      onCheckedChange={(enabled) =>
                        setDrawerBanner({
                          ...drawerBanner,
                          ctaLabel: enabled ? "Explore Menu" : null,
                        })
                      }
                      aria-label="Toggle navigation button"
                    />
                  </div>

                  {drawerBanner.ctaLabel !== null &&
                    drawerBanner.ctaLabel !== undefined && (
                      <Input
                        value={drawerBanner.ctaLabel}
                        onChange={(e) =>
                          setDrawerBanner({
                            ...drawerBanner,
                            ctaLabel: e.target.value,
                          })
                        }
                        className="rounded-[12px] bg-white"
                        placeholder="Explore Menu"
                      />
                    )}
                </div>
              )}
            </div>

            {/* 2-Step Cascading Navigation Target Picker */}
            <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-3">
              <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                Navigation Destination
              </p>

              <div className="flex flex-col gap-1.5">
                <label className="text-caption-bold text-text">
                  Open Destination
                </label>
                <Select
                  value={drawerBanner.targetType ?? "menu"}
                  onChange={(e) =>
                    handleTargetTypeChange(
                      e.target.value as CmsBannerTargetType,
                    )
                  }
                >
                  {TARGET_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>

              {drawerBanner.targetType === "menu_item" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-caption-bold text-text">
                    Select Menu Item
                  </label>
                  <Select
                    value={drawerBanner.targetId ?? ""}
                    onChange={(e) => {
                      const id = e.target.value;
                      setDrawerBanner({
                        ...drawerBanner,
                        targetId: id,
                        targetRoute: id ? `/menu/product/${id}` : "/menu",
                      });
                    }}
                  >
                    <option value="">Choose a menu item…</option>
                    {products.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.name} ({prod.formattedPrice})
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              {drawerBanner.targetType === "category" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-caption-bold text-text">
                    Select Category
                  </label>
                  <Select
                    value={drawerBanner.targetId ?? ""}
                    onChange={(e) => {
                      const id = e.target.value;
                      setDrawerBanner({
                        ...drawerBanner,
                        targetId: id,
                        targetRoute: id ? `/menu?category=${id}` : "/menu",
                      });
                    }}
                  >
                    <option value="">Choose a category…</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              {drawerBanner.targetType === "lab" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-caption-bold text-text">
                    Bruvi Lab Destination
                  </label>
                  <Select
                    value={drawerBanner.targetId ?? "lab-home"}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDrawerBanner({
                        ...drawerBanner,
                        targetId: val === "lab-home" ? null : val,
                        targetRoute:
                          val === "lab-home" ? "/lab" : `/lab/batch/${val}`,
                      });
                    }}
                  >
                    <option value="lab-home">Bruvi Lab Home (/lab)</option>
                    {lab.batchCode && (
                      <option value={lab.batchCode}>
                        Active Batch: {lab.title} ({lab.batchCode})
                      </option>
                    )}
                  </Select>
                </div>
              )}

              {drawerBanner.targetType === "custom" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-caption-bold text-text">
                    Custom Deep-Link Route
                  </label>
                  <Input
                    value={drawerBanner.targetRoute}
                    onChange={(e) =>
                      setDrawerBanner({
                        ...drawerBanner,
                        targetRoute: e.target.value,
                      })
                    }
                    className="rounded-[12px] bg-white"
                    placeholder="/menu?promo=summer"
                  />
                </div>
              )}

              <p className="text-[11px] text-text-muted">
                Resolved route:{" "}
                <code className="text-primary font-semibold">
                  {drawerBanner.targetRoute}
                </code>
              </p>
            </div>

            {/* City Targeting */}
            <div className="rounded-[14px] border border-border bg-background-subtle/50 p-3.5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-overline font-serif uppercase tracking-[1.54px] text-text-muted">
                  City Visibility
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setDrawerBanner({ ...drawerBanner, cityIds: [] })
                  }
                  className={cn(
                    "text-[11px] font-bold px-2 py-0.5 rounded-full border cursor-pointer transition-colors",
                    (drawerBanner.cityIds?.length ?? 0) === 0
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-text-secondary border-border hover:border-border-input",
                  )}
                >
                  All Cities
                </button>
              </div>

              {cities.length === 0 ? (
                <p className="text-caption text-text-muted">
                  Showing in all cities (no city filters loaded).
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {cities.map((city) => {
                    const selected = (drawerBanner.cityIds ?? []).includes(
                      city.id,
                    );
                    return (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => handleToggleCity(city.id)}
                        className={cn(
                          "h-8 px-3 rounded-full border text-caption-bold inline-flex items-center gap-1.5 cursor-pointer transition-all",
                          selected
                            ? "bg-surface-brand border-primary text-primary"
                            : "bg-white border-border text-text-secondary hover:border-border-input",
                        )}
                      >
                        <MapPin className="w-3 h-3" />
                        <span>{city.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </SlideOverDrawer>

      {/* Global Reusable Image Crop & Upload Modal (16:9 Hero or 18:5 Sub-Banner) */}
      <ImageCropModal
        file={pendingCropFile}
        preset={activePreset}
        title={
          isSubBanner
            ? "Crop elongated sub-banner (18:5)"
            : "Crop 16:9 hero banner"
        }
        onCancel={() => setPendingCropFile(null)}
        onConfirm={async ({ file }) => {
          const imageUrl = await CmsApi.uploadHeroImage(file);
          setDrawerBanner((prev) => (prev ? { ...prev, imageUrl } : prev));
          setPendingCropFile(null);
        }}
      />
    </div>
  );
}
