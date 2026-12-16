"use client";

import React, { useState } from "react";
import { BruviIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";
import type {
  CmsPreviewControls,
  CmsSection,
  CmsState,
} from "@/types/cms";
import { Moon, Sun, WifiOff, ShoppingBag, Smartphone } from "lucide-react";

interface MobileHomePreviewProps {
  state: CmsState;
  controls: CmsPreviewControls;
  stores?: import("@/types/cms").CmsStoreOption[];
  onChangeControls: (patch: Partial<CmsPreviewControls>) => void;
  onChangeStore?: (storeId: string) => void;
  onSelectSection?: (sectionId: string) => void;
}

/**
 * Determine legible foreground text color for custom hex backgrounds.
 */
function isDarkHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.52;
}

export function MobileHomePreview({
  state,
  controls,
  stores = [],
  onChangeControls,
  onChangeStore,
  onSelectSection,
}: MobileHomePreviewProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({
    "prod-salted-cream": 1,
  });
  const [heroIndex, setHeroIndex] = useState(0);

  const isDark = controls.theme === "dark";

  // Exact Bruvi Mobile Palette tokens (palette_scale.dart / bruvi_palette.dart)
  const palette = {
    bg: isDark ? "#0F2340" : "#FFFFFF",
    bgSubtle: isDark ? "#18202C" : "#F5F7FA",
    surfaceWarm: isDark ? "#26211B" : "#F7F2E8",
    primary: isDark ? "#A9D8F3" : "#1C3A66",
    text: isDark ? "#FFFFFF" : "#0F2340",
    textSecondary: isDark ? "#CDE9F9" : "#3F4B5E",
    textMuted: isDark ? "#BCC6D3" : "#55647A",
    border: isDark ? "#64738A" : "#DCE2EA",
    borderInput: "#7F8CA0",
  };

  const shortStoreName = controls.storeName.replace(/^BRUVI\s+/i, "");
  const popularTitle = state.popularConfig.titleTemplate.replace(
    "{store}",
    shortStoreName,
  );

  const visibleCategories = state.categories.filter((c) => c.enabled);
  const visibleProducts = state.popularProducts;

  const totalCartItems = Object.values(quantities).reduce((a, b) => a + b, 0);
  const displayCartCount = totalCartItems > 0 ? totalCartItems : 2;
  const displayCartTotal =
    totalCartItems > 0
      ? `₹${Math.round(
          Object.entries(quantities).reduce((sum, [id, qty]) => {
            const prod = state.popularProducts.find((p) => p.id === id);
            return sum + ((prod?.pricePaise ?? 26000) / 100) * qty;
          }, 0),
        )}`
      : "₹480";

  const handleStep = (id: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      return { ...prev, [id]: next };
    });
  };

  const renderSection = (section: CmsSection) => {
    if (!section.enabled) return null;
    const isSelected = controls.selectedSectionId === section.id;

    const wrapSelectable = (content: React.ReactNode) => (
      <div
        key={section.id}
        role="button"
        tabIndex={0}
        onClick={() => onSelectSection?.(section.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectSection?.(section.id);
          }
        }}
        className={cn(
          "relative rounded-[14px] transition-all cursor-pointer group",
          isSelected
            ? "ring-2 ring-[#2F5690] ring-offset-2"
            : "hover:ring-1 hover:ring-[#A9D8F3] hover:ring-offset-1",
        )}
        style={{
          ["--tw-ring-offset-color" as string]: palette.bg,
        }}
      >
        {isSelected && (
          <span className="absolute -top-2.5 right-2 z-10 rounded-full bg-[#1C3A66] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#A9D8F3] shadow-xs">
            Editing
          </span>
        )}
        {content}
      </div>
    );

    switch (section.type) {
      case "greeting":
        return wrapSelectable(
          <div className="pt-0.5">
            <h2
              className="font-display font-black text-[32px] leading-[38px] tracking-[-0.96px]"
              style={{
                color: palette.text,
                fontVariationSettings: "'wght' 900, 'wdth' 125",
              }}
            >
              {state.greetingPrefix},
              <br />
              {controls.userName}.
            </h2>
          </div>,
        );

      case "hero_image_banner": {
        const heroSlides = state.banners.filter(
          (b) =>
            b.slot === "hero_image" &&
            b.enabled &&
            Boolean(b.imageUrl && b.imageUrl.trim()) &&
            (!controls.cityId ||
              !b.cityIds?.length ||
              b.cityIds.includes(controls.cityId)),
        );
        if (heroSlides.length === 0) return null;
        const safeIdx = heroIndex % heroSlides.length;
        const slide = heroSlides[safeIdx];

        return wrapSelectable(
          <div className="relative w-full aspect-video rounded-[12px] overflow-hidden bg-[#1C3A66]">
            {slide.imageUrl ? (
              <img
                src={slide.imageUrl}
                alt={slide.altText || "Bruvi Hero Banner"}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#1C3A66] to-[#0F2340] text-[#A9D8F3]">
                <BruviIcon name="monitor" size={28} />
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  16:9 Image Banner
                </span>
              </div>
            )}

            {/* Subtle bottom gradient for navigation legibility */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0F2340]/65 to-transparent" />

            {/* Left / Right Carousel Navigation Arrows */}
            {heroSlides.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous hero slide"
                  onClick={(e) => {
                    e.stopPropagation();
                    setHeroIndex(
                      (safeIdx - 1 + heroSlides.length) % heroSlides.length,
                    );
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#0F2340]/55 text-white flex items-center justify-center backdrop-blur-xs hover:bg-[#0F2340]/80"
                >
                  <BruviIcon name="chevron-left" size={14} />
                </button>
                <button
                  type="button"
                  aria-label="Next hero slide"
                  onClick={(e) => {
                    e.stopPropagation();
                    setHeroIndex((safeIdx + 1) % heroSlides.length);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#0F2340]/55 text-white flex items-center justify-center backdrop-blur-xs hover:bg-[#0F2340]/80"
                >
                  <BruviIcon name="chevron" size={14} />
                </button>
              </>
            )}

            {/* Carousel Indicator Dots — consistently pinned to bottom-left */}
            {heroSlides.length > 1 && (
              <div className="absolute left-3 bottom-3.5 flex items-center gap-1.5">
                {heroSlides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setHeroIndex(idx);
                    }}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      idx === safeIdx
                        ? "w-4 bg-[#A9D8F3]"
                        : "w-1.5 bg-white/60",
                    )}
                  />
                ))}
              </div>
            )}

            {/* Optional CTA Button — independently pinned to bottom-right */}
            {slide.ctaLabel && (
              <span className="absolute right-3 bottom-2.5 h-7 px-3 rounded-full bg-[#A9D8F3] text-[#0F2340] font-sans font-bold text-[11px] inline-flex items-center gap-1 shadow-xs">
                <span>{slide.ctaLabel}</span>
                <BruviIcon name="arrow-right" size={12} />
              </span>
            )}
          </div>,
        );
      }

      case "your_usual": {
        if (!state.yourUsual.enabled || !state.yourUsual.drinkName.trim()) {
          return null;
        }
        return wrapSelectable(
          <div
            className="rounded-[12px] p-5 flex items-center gap-4"
            style={{ backgroundColor: "#1C3A66" }}
          >
            <div className="flex-1 min-w-0 flex flex-col items-start">
              <span
                className="font-serif text-[11px] leading-[14px] uppercase tracking-[1.54px]"
                style={{ color: "#A9D8F3" }}
              >
                {state.yourUsual.overline || "YOUR USUAL"}
              </span>
              <p className="mt-2 font-sans font-extrabold text-[18px] leading-[26px] text-white truncate w-full">
                {state.yourUsual.drinkName}
              </p>
              <p className="mt-2 font-sans text-[14px] leading-[20px] text-[#CDE9F9] line-clamp-2">
                {state.yourUsual.customizations}
              </p>
              <button
                type="button"
                onClick={(e) => e.stopPropagation()}
                className="mt-4 h-12 px-4 rounded-[8px] font-sans font-bold text-[15px] leading-[20px] inline-flex items-center justify-center transition-opacity"
                style={{
                  backgroundColor: controls.isOffline
                    ? "rgba(255,255,255,0.08)"
                    : "#A9D8F3",
                  color: controls.isOffline ? "#CDE9F9" : "#0F2340",
                }}
              >
                {controls.isOffline
                  ? "Order again"
                  : `Order again ${state.yourUsual.formattedPrice}`}
              </button>
            </div>
            <div
              className="w-[96px] h-[120px] shrink-0 rounded-[12px] overflow-hidden flex items-center justify-center"
              style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
            >
              {state.yourUsual.imageUrl ? (
                <img
                  src={state.yourUsual.imageUrl}
                  alt={state.yourUsual.drinkName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <BruviIcon
                  name={state.yourUsual.glyph}
                  size={40}
                  className="text-[#A9D8F3]"
                />
              )}
            </div>
          </div>,
        );
      }

      case "categories": {
        if (visibleCategories.length === 0) return null;
        return wrapSelectable(
          <div className="grid grid-cols-4 gap-3">
            {visibleCategories.slice(0, 4).map((cat) => {
              const bg = isDark ? cat.darkSurfaceColor : cat.surfaceColor;
              const fg = isDark ? cat.darkIconColor : cat.iconColor;
              return (
                <div key={cat.id} className="flex flex-col items-center">
                  <div
                    className="w-full h-[72px] rounded-[12px] flex items-center justify-center"
                    style={{ backgroundColor: bg }}
                  >
                    <BruviIcon
                      name={cat.icon}
                      size={32}
                      style={{ color: fg }}
                    />
                  </div>
                  <span
                    className="mt-2 font-sans font-bold text-[12px] leading-[16px] truncate max-w-full"
                    style={{ color: palette.text }}
                  >
                    {cat.name}
                  </span>
                </div>
              );
            })}
          </div>,
        );
      }

      case "promo_banner": {
        const lab = state.labPreview;
        if (!lab.title.trim()) return null;
        const bg = isDark ? "#1B2816" : "#EBF1DE";
        const tagFg = isDark ? "#8DAA57" : "#566F2C";
        const darkBg = isDarkHex(bg);

        return wrapSelectable(
          <div
            className="w-full rounded-[12px] p-4 flex items-center gap-3"
            style={{ backgroundColor: bg }}
          >
            <div className="flex-1 min-w-0">
              <p
                className="font-serif text-[11px] leading-[14px] uppercase tracking-[1.54px] truncate"
                style={{ color: tagFg }}
              >
                {lab.tag}
              </p>
              <p
                className="mt-1 font-sans font-extrabold text-[18px] leading-[26px] truncate"
                style={{ color: darkBg ? "#FFFFFF" : "#0F2340" }}
              >
                {lab.title}
              </p>
              <p
                className="mt-1 font-sans text-[14px] leading-[20px] truncate"
                style={{ color: darkBg ? "#CDE9F9" : "#3F4B5E" }}
              >
                {lab.subtitle}
              </p>
            </div>
            <BruviIcon
              name="chevron"
              size={20}
              className="shrink-0"
              style={{ color: tagFg }}
            />
          </div>,
        );
      }

      case "sub_banner": {
        const subSlides = state.banners.filter(
          (b) =>
            b.slot === "sub_banner" &&
            b.enabled &&
            Boolean(b.imageUrl && b.imageUrl.trim()) &&
            (!controls.cityId ||
              !b.cityIds?.length ||
              b.cityIds.includes(controls.cityId)),
        );
        if (subSlides.length === 0) return null;
        const slide = subSlides[0];

        return wrapSelectable(
          <div className="relative w-full aspect-[358/100] rounded-[12px] overflow-hidden bg-[#EBF1DE]">
            {slide.imageUrl ? (
              <img
                src={slide.imageUrl}
                alt={slide.altText || slide.title || "Sub-Banner"}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#EBF1DE] to-[#E8F5FD] text-[#1C3A66]">
                <BruviIcon name="tag" size={18} />
                <span className="text-[12px] font-bold">
                  Elongated Sub-Banner (18:5 Image)
                </span>
              </div>
            )}
          </div>,
        );
      }

      case "lab_preview": {
        if (!state.labPreview.enabled) return null;
        const lab = state.labPreview;
        const bg = isDark ? lab.darkSurfaceColor : lab.surfaceColor;
        const tagFg = isDark ? lab.darkTagColor : lab.tagColor;
        const darkBg = isDarkHex(bg);

        if (lab.style === "banner") {
          return wrapSelectable(
            <div
              className="w-full rounded-[12px] p-4 flex items-center gap-3"
              style={{ backgroundColor: bg }}
            >
              <div className="flex-1 min-w-0">
                <p
                  className="font-serif text-[11px] leading-[14px] uppercase tracking-[1.54px] truncate"
                  style={{ color: tagFg }}
                >
                  {lab.tag}
                </p>
                <p
                  className="mt-1 font-sans font-extrabold text-[18px] leading-[26px] truncate"
                  style={{ color: darkBg ? "#FFFFFF" : "#0F2340" }}
                >
                  {lab.title}
                </p>
                <p
                  className="mt-1 font-sans text-[14px] leading-[20px] truncate"
                  style={{ color: darkBg ? "#CDE9F9" : "#3F4B5E" }}
                >
                  {lab.subtitle}
                </p>
              </div>
              <BruviIcon
                name="chevron"
                size={20}
                className="shrink-0"
                style={{ color: tagFg }}
              />
            </div>,
          );
        }

        return wrapSelectable(
          <div
            className="w-full rounded-[12px] p-4 flex flex-col gap-3"
            style={{ backgroundColor: bg }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <BruviIcon name="flask" size={14} style={{ color: tagFg }} />
                  <p
                    className="font-serif text-[11px] leading-[14px] uppercase tracking-[1.54px] truncate"
                    style={{ color: tagFg }}
                  >
                    {lab.tag}
                  </p>
                </div>
                <p
                  className="mt-1 font-sans font-extrabold text-[18px] leading-[24px] truncate"
                  style={{ color: darkBg ? "#FFFFFF" : "#0F2340" }}
                >
                  {lab.title}
                </p>
                <p
                  className="mt-0.5 font-sans text-[13px] leading-[18px] line-clamp-2"
                  style={{ color: darkBg ? "#CDE9F9" : "#3F4B5E" }}
                >
                  {lab.subtitle}
                </p>
              </div>
              <BruviIcon
                name="chevron"
                size={20}
                className="shrink-0 mt-1"
                style={{ color: tagFg }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                style={{
                  backgroundColor: darkBg
                    ? "rgba(255,255,255,0.12)"
                    : "rgba(15,35,64,0.08)",
                  color: darkBg ? "#FFFFFF" : "#0F2340",
                }}
              >
                {lab.roastBatch}
              </span>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                style={{
                  backgroundColor: darkBg
                    ? "rgba(255,255,255,0.12)"
                    : "rgba(15,35,64,0.08)",
                  color: darkBg ? "#FFFFFF" : "#0F2340",
                }}
              >
                Ratio {lab.brewRatio}
              </span>
              {lab.tastingNotes.slice(0, 3).map((note) => (
                <span
                  key={note}
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    border: `1px solid ${darkBg ? "rgba(255,255,255,0.22)" : "rgba(15,35,64,0.15)"}`,
                    color: tagFg,
                  }}
                >
                  {note}
                </span>
              ))}
            </div>
          </div>,
        );
      }

      case "popular_products":
        if (visibleProducts.length === 0) return null;
        return wrapSelectable(
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3
                className="font-sans font-extrabold text-[20px] leading-[28px] tracking-[-0.3px] truncate"
                style={{ color: palette.text }}
              >
                {popularTitle}
              </h3>
              <span
                className="font-sans font-bold text-[14px] leading-[20px] shrink-0"
                style={{ color: palette.primary }}
              >
                {state.popularConfig.ctaLabel}
              </span>
            </div>

            <div className="mt-4 flex gap-4 overflow-x-auto pb-1 no-scrollbar">
              {visibleProducts.map((product) => {
                const qty = quantities[product.id] ?? 0;
                return (
                  <div
                    key={product.id}
                    className={cn(
                      "w-[171px] shrink-0 flex flex-col",
                      !product.available && "opacity-45",
                    )}
                  >
                    <div
                      className="relative w-[171px] h-[171px] rounded-[12px] overflow-hidden flex items-center justify-center"
                      style={{
                        backgroundColor: isDark
                          ? "#26211B"
                          : product.surfaceColor || palette.surfaceWarm,
                      }}
                    >
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <BruviIcon
                          name={product.glyph}
                          size={44}
                          style={{ color: palette.textMuted }}
                        />
                      )}
                      {product.badge && (
                        <span
                          className="absolute top-2 left-2 rounded-[4px] px-1.5 py-0.5 font-serif text-[10px] leading-[12px] uppercase tracking-[1.2px]"
                          style={{
                            backgroundColor: isDark ? "#A9D8F3" : "#1C3A66",
                            color: isDark ? "#0F2340" : "#FFFFFF",
                          }}
                        >
                          {product.badge}
                        </span>
                      )}
                    </div>

                    <span
                      className="mt-3 font-serif text-[11px] leading-[14px] uppercase tracking-[1.54px] truncate"
                      style={{ color: palette.textMuted }}
                    >
                      {product.category}
                    </span>

                    <p
                      className="mt-0.5 h-[48px] font-sans font-bold text-[16px] leading-[24px] line-clamp-2"
                      style={{ color: palette.text }}
                    >
                      {product.name}
                    </p>

                    <div className="mt-3 h-9 flex items-center justify-between">
                      <span
                        className="font-display font-extrabold text-[16px] leading-[24px] tracking-[-0.48px] tabular-nums"
                        style={{
                          color: palette.text,
                          fontVariationSettings: "'wght' 800, 'wdth' 112",
                        }}
                      >
                        {product.formattedPrice}
                      </span>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (product.available) handleStep(product.id, 1);
                          }}
                          aria-label={`Add ${product.name}`}
                          className="w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-95"
                          style={{
                            backgroundColor: isDark ? "#A9D8F3" : "#1C3A66",
                            color: isDark ? "#0F2340" : "#FFFFFF",
                          }}
                        >
                          <BruviIcon name="add" size={18} />
                        </button>
                      ) : (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="h-9 px-1.5 rounded-full flex items-center gap-2 border-[1.5px]"
                          style={{
                            backgroundColor: palette.bg,
                            borderColor: palette.borderInput,
                            color: palette.text,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleStep(product.id, -1)}
                            className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-[14px]"
                          >
                            −
                          </button>
                          <span className="text-[13px] font-extrabold tabular-nums min-w-[14px] text-center">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStep(product.id, 1)}
                            className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-[14px]"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>,
        );

      case "custom_banner": {
        const cfg = (section.config ?? {}) as Record<string, unknown>;
        const cityIds = Array.isArray(cfg.cityIds) ? (cfg.cityIds as string[]) : [];
        if (cityIds.length > 0 && controls.cityId && !cityIds.includes(controls.cityId)) {
          return null;
        }
        const slides = Array.isArray(cfg.items)
          ? (cfg.items as Array<{
              id: string;
              imageUrl?: string | null;
              title?: string;
              subtitle?: string;
              badge?: string;
              ctaLabel?: string;
            }>)
          : [];
        const firstSlide = slides[0];
        const imageUrl =
          firstSlide?.imageUrl ??
          (typeof cfg.imageUrl === "string" ? cfg.imageUrl : "");
        const title =
          firstSlide?.title ||
          (typeof cfg.title === "string" && cfg.title.trim()
            ? cfg.title.trim()
            : section.label);
        const aspectCls =
          cfg.aspectRatio === "18:5"
            ? "aspect-[18/5]"
            : cfg.aspectRatio === "4:3"
              ? "aspect-[4/3]"
              : cfg.aspectRatio === "1:1"
                ? "aspect-square"
                : cfg.aspectRatio === "2:1"
                  ? "aspect-[2/1]"
                  : "aspect-[16/9]";
        const showOverlay = cfg.showOverlayText === true;

        return wrapSelectable(
          <div className={cn("w-full rounded-[14px] overflow-hidden bg-[#E8F5FD] relative", aspectCls)}>
            {imageUrl ? (
              <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#1C3A66] border border-dashed border-[#A9D8F3] rounded-[14px]">
                <BruviIcon name="monitor" size={20} />
                <span className="text-[12px] font-bold">
                  {title} ({String(cfg.aspectRatio ?? "16:9")})
                </span>
              </div>
            )}
            {showOverlay && (firstSlide?.badge || firstSlide?.title || firstSlide?.ctaLabel) && (
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F2340]/80 via-[#0F2340]/20 to-transparent p-3.5 flex flex-col justify-end text-white">
                {firstSlide?.badge && (
                  <span className="self-start rounded-[4px] bg-[#A9D8F3] text-[#0F2340] px-1.5 py-0.5 font-serif text-[10px] uppercase tracking-[1.2px] mb-1">
                    {firstSlide.badge}
                  </span>
                )}
                {firstSlide?.title && (
                  <p className="font-sans font-extrabold text-[15px] leading-[20px] truncate">
                    {firstSlide.title}
                  </p>
                )}
                {firstSlide?.subtitle && (
                  <p className="font-sans text-[12px] text-white/85 truncate">
                    {firstSlide.subtitle}
                  </p>
                )}
              </div>
            )}
            {slides.length > 1 && (
              <div className="absolute bottom-2.5 left-3 flex items-center gap-1">
                {slides.map((s, idx) => (
                  <span
                    key={s.id}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      idx === 0 ? "w-4 bg-white" : "w-1.5 bg-white/50",
                    )}
                  />
                ))}
              </div>
            )}
          </div>,
        );
      }

      case "custom_category_grid": {
        const cfg = (section.config ?? {}) as Record<string, unknown>;
        const cityIds = Array.isArray(cfg.cityIds) ? (cfg.cityIds as string[]) : [];
        if (cityIds.length > 0 && controls.cityId && !cityIds.includes(controls.cityId)) {
          return null;
        }
        const catIds = Array.isArray(cfg.categoryIds) ? (cfg.categoryIds as string[]) : [];
        const cats =
          catIds.length > 0
            ? catIds
                .map((id) => state.categories.find((c) => c.id === id))
                .filter((c): c is NonNullable<typeof c> => Boolean(c))
            : state.categories.filter((c) => c.enabled);
        const showHeader = cfg.showHeader !== false;
        const title =
          typeof cfg.title === "string" && cfg.title.trim()
            ? cfg.title.trim()
            : section.label;
        const subtitle = typeof cfg.subtitle === "string" ? cfg.subtitle.trim() : "";
        const showCta = cfg.showCta !== false;
        const ctaLabel =
          typeof cfg.ctaLabel === "string" && cfg.ctaLabel.trim()
            ? cfg.ctaLabel.trim()
            : "";
        const isGrid = cfg.layout !== "carousel";
        const cols = cfg.columns === 4 ? "grid-cols-4" : "grid-cols-3";
        const showLabels = cfg.showLabels !== false;
        const surfaceBg =
          cfg.surfaceStyle === "warm"
            ? "#F7F2E8"
            : cfg.surfaceStyle === "brand"
              ? "#E8F5FD"
              : cfg.surfaceStyle === "navy"
                ? "#0F2340"
                : undefined;
        const headingColor = cfg.surfaceStyle === "navy" ? "#FFFFFF" : palette.text;

        return wrapSelectable(
          <div
            className={cn(surfaceBg && "rounded-[14px] p-3.5")}
            style={surfaceBg ? { backgroundColor: surfaceBg } : undefined}
          >
            {showHeader && (
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3
                    className="font-sans font-extrabold text-[20px] leading-[28px] tracking-[-0.3px] truncate"
                    style={{ color: headingColor }}
                  >
                    {title}
                  </h3>
                  {subtitle && (
                    <p
                      className="text-[12px] truncate"
                      style={{ color: cfg.surfaceStyle === "navy" ? "#CDE9F9" : palette.textMuted }}
                    >
                      {subtitle}
                    </p>
                  )}
                </div>
                {showCta && ctaLabel && (
                  <span
                    className="font-sans font-bold text-[14px] leading-[20px] shrink-0"
                    style={{ color: cfg.surfaceStyle === "navy" ? "#A9D8F3" : palette.primary }}
                  >
                    {ctaLabel}
                  </span>
                )}
              </div>
            )}
            {cats.length === 0 ? (
              <div className="mt-3 rounded-[12px] border border-dashed border-border p-4 text-center text-[12px] text-text-muted">
                No categories selected
              </div>
            ) : (
              <div
                className={
                  isGrid
                    ? cn("mt-3 grid gap-2.5", cols)
                    : "mt-3 flex gap-2.5 overflow-x-auto pb-1 no-scrollbar"
                }
              >
                {cats.map((cat) => (
                  <div
                    key={cat.id}
                    className={cn(
                      "flex flex-col items-center",
                      !isGrid && "w-[78px] shrink-0",
                    )}
                  >
                    <div
                      className={cn(
                        "w-full rounded-[12px] flex items-center justify-center",
                        isGrid && !showLabels ? "aspect-square" : "h-[72px]",
                      )}
                      style={{
                        backgroundColor: isDark
                          ? "#26211B"
                          : cat.surfaceColor || "#F5F7FA",
                      }}
                    >
                      <BruviIcon
                        name={cat.icon}
                        size={28}
                        style={{ color: isDark ? "#A9D8F3" : cat.iconColor || "#0F2340" }}
                      />
                    </div>
                    {showLabels && (
                      <span
                        className="mt-2 font-sans font-bold text-[12px] leading-[16px] truncate max-w-full text-center"
                        style={{ color: headingColor }}
                      >
                        {cat.name}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>,
        );
      }

      case "custom_product_carousel":
      case "custom_product_grid":
      case "custom_price_band": {
        const cfg = (section.config ?? {}) as Record<string, unknown>;
        const cityIds = Array.isArray(cfg.cityIds) ? (cfg.cityIds as string[]) : [];
        if (cityIds.length > 0 && controls.cityId && !cityIds.includes(controls.cityId)) {
          return null;
        }
        const showHeader = cfg.showHeader !== false;
        const title =
          typeof cfg.title === "string" && cfg.title.trim()
            ? cfg.title.trim()
            : section.label;
        const subtitle = typeof cfg.subtitle === "string" ? cfg.subtitle.trim() : "";
        const showCta = cfg.showCta !== false;
        const ctaLabel =
          typeof cfg.ctaLabel === "string" && cfg.ctaLabel.trim()
            ? cfg.ctaLabel.trim()
            : "See all";
        const showPrice = cfg.showPrice !== false;
        const showAddButton = cfg.showAddButton !== false;
        const showBadge = cfg.showBadge !== false;
        const showCategory = cfg.showCategory !== false;
        const surfaceBg =
          cfg.surfaceStyle === "warm"
            ? "#F7F2E8"
            : cfg.surfaceStyle === "brand"
              ? "#E8F5FD"
              : cfg.surfaceStyle === "navy"
                ? "#0F2340"
                : undefined;
        const headingColor = cfg.surfaceStyle === "navy" ? "#FFFFFF" : palette.text;
        const mutedColor = cfg.surfaceStyle === "navy" ? "#CDE9F9" : palette.textMuted;

        let items: typeof visibleProducts = [];
        const sortBy = typeof cfg.sortBy === "string" ? cfg.sortBy : "manual";
        const applyPreviewSort = (list: typeof visibleProducts) => {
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
        };

        if (section.type === "custom_price_band") {
          const maxPrice = Number(cfg.maxPriceRupees ?? 149);
          const catId = typeof cfg.categoryId === "string" ? cfg.categoryId : "";
          const catName = catId
            ? state.categories.find((c) => c.id === catId)?.name.toLowerCase()
            : "";
          const limit = typeof cfg.limit === "number" ? cfg.limit : 12;
          items = state.popularProducts.filter(
            (p) =>
              p.available &&
              p.pricePaise <= maxPrice * 100 &&
              (!catName || p.category.toLowerCase() === catName),
          );
          items = applyPreviewSort(items).slice(0, limit);
        } else if (cfg.selectAll === true) {
          items = applyPreviewSort(
            state.popularProducts.filter((p) => p.available),
          );
        } else {
          const ids = Array.isArray(cfg.productIds) ? (cfg.productIds as string[]) : [];
          const picked =
            ids.length > 0
              ? ids
                  .map((id) => state.popularProducts.find((p) => p.id === id))
                  .filter((p): p is NonNullable<typeof p> => Boolean(p))
              : [];
          items = applyPreviewSort(picked);
        }

        const isGrid =
          section.type === "custom_product_grid" ||
          (section.type === "custom_price_band" && cfg.layout === "grid");
        const gridCols = cfg.columns === 3 ? "grid-cols-3" : "grid-cols-2";

        return wrapSelectable(
          <div
            className={cn(surfaceBg && "rounded-[14px] p-3.5")}
            style={surfaceBg ? { backgroundColor: surfaceBg } : undefined}
          >
            {showHeader && (
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3
                    className="font-sans font-extrabold text-[20px] leading-[28px] tracking-[-0.3px] truncate"
                    style={{ color: headingColor }}
                  >
                    {title}
                  </h3>
                  {subtitle && (
                    <p className="text-[12px] truncate" style={{ color: mutedColor }}>
                      {subtitle}
                    </p>
                  )}
                </div>
                {showCta && ctaLabel && (
                  <span
                    className="font-sans font-bold text-[14px] leading-[20px] shrink-0"
                    style={{ color: cfg.surfaceStyle === "navy" ? "#A9D8F3" : palette.primary }}
                  >
                    {ctaLabel}
                  </span>
                )}
              </div>
            )}

            {items.length === 0 ? (
              <div className="mt-3 rounded-[12px] border border-dashed border-border p-4 text-center text-[12px] text-text-muted">
                {section.type === "custom_price_band"
                  ? `No products under ₹${Number(cfg.maxPriceRupees ?? 149)}`
                  : "No products selected yet"}
              </div>
            ) : (
              <div
                className={
                  isGrid
                    ? cn("mt-4 grid gap-3", gridCols)
                    : "mt-4 flex gap-4 overflow-x-auto pb-1 no-scrollbar"
                }
              >
                {items.map((product) => {
                  const qty = quantities[product.id] ?? 0;
                  return (
                    <div
                      key={product.id}
                      className={cn(
                        isGrid ? "w-full flex flex-col" : "w-[171px] shrink-0 flex flex-col",
                        !product.available && "opacity-45",
                      )}
                    >
                      <div
                        className={cn(
                          "relative rounded-[12px] overflow-hidden flex items-center justify-center",
                          isGrid ? "w-full aspect-square" : "w-[171px] h-[171px]",
                        )}
                        style={{
                          backgroundColor: isDark
                            ? "#26211B"
                            : product.surfaceColor || palette.surfaceWarm,
                        }}
                      >
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <BruviIcon
                            name={product.glyph}
                            size={44}
                            style={{ color: palette.textMuted }}
                          />
                        )}
                        {showBadge && product.badge && (
                          <span
                            className="absolute top-2 left-2 rounded-[4px] px-1.5 py-0.5 font-serif text-[10px] leading-[12px] uppercase tracking-[1.2px]"
                            style={{
                              backgroundColor: isDark ? "#A9D8F3" : "#1C3A66",
                              color: isDark ? "#0F2340" : "#FFFFFF",
                            }}
                          >
                            {product.badge}
                          </span>
                        )}
                      </div>
                      {showCategory && (
                        <span
                          className="mt-2.5 font-serif text-[11px] leading-[14px] uppercase tracking-[1.54px] truncate"
                          style={{ color: mutedColor }}
                        >
                          {product.category}
                        </span>
                      )}
                      <p
                        className="mt-0.5 h-[44px] font-sans font-bold text-[15px] leading-[22px] line-clamp-2"
                        style={{ color: headingColor }}
                      >
                        {product.name}
                      </p>
                      {(showPrice || showAddButton) && (
                        <div className="mt-2 h-8 flex items-center justify-between">
                          {showPrice ? (
                            <span
                              className="font-display font-extrabold text-[15px] leading-[22px] tabular-nums"
                              style={{ color: headingColor }}
                            >
                              {product.formattedPrice}
                            </span>
                          ) : (
                            <span />
                          )}
                          {showAddButton && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (product.available) handleStep(product.id, 1);
                              }}
                              className="w-8 h-8 rounded-full flex items-center justify-center"
                              style={{
                                backgroundColor: isDark || cfg.surfaceStyle === "navy" ? "#A9D8F3" : "#1C3A66",
                                color: isDark || cfg.surfaceStyle === "navy" ? "#0F2340" : "#FFFFFF",
                              }}
                            >
                              <span className="text-[13px] font-extrabold">
                                {qty > 0 ? qty : "+"}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>,
        );
      }

      case "custom_offers": {
        const cfg = (section.config ?? {}) as Record<string, unknown>;
        const cityIds = Array.isArray(cfg.cityIds) ? (cfg.cityIds as string[]) : [];
        if (cityIds.length > 0 && controls.cityId && !cityIds.includes(controls.cityId)) {
          return null;
        }
        const showHeader = cfg.showHeader !== false;
        const title =
          typeof cfg.title === "string" && cfg.title.trim()
            ? cfg.title.trim()
            : section.label;
        const subtitle = typeof cfg.subtitle === "string" ? cfg.subtitle.trim() : "";
        const offers = Array.isArray(cfg.items)
          ? (cfg.items as Array<{
              id: string;
              title?: string;
              subtitle?: string;
              badge?: string;
              imageUrl?: string;
            }>)
          : [];
        const aspectCls =
          cfg.aspectRatio === "18:5"
            ? "w-[280px] aspect-[18/5]"
            : cfg.aspectRatio === "4:3"
              ? "w-[200px] aspect-[4/3]"
              : cfg.aspectRatio === "1:1"
                ? "w-[156px] aspect-square"
                : cfg.aspectRatio === "2:1"
                  ? "w-[260px] aspect-[2/1]"
                  : "w-[240px] aspect-[16/9]";
        const showOverlay = cfg.showOverlayText === true;

        return wrapSelectable(
          <div>
            {showHeader && (
              <div>
                <h3
                  className="font-sans font-extrabold text-[20px] leading-[28px] tracking-[-0.3px] truncate"
                  style={{ color: palette.text }}
                >
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-[12px] truncate" style={{ color: palette.textMuted }}>
                    {subtitle}
                  </p>
                )}
              </div>
            )}
            {offers.length === 0 ? (
              <div className="mt-3 rounded-[12px] border border-dashed border-border p-4 text-center text-[12px] text-text-muted">
                No offer cards uploaded yet
              </div>
            ) : (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                {offers.map((offer) => (
                  <div
                    key={offer.id}
                    className={cn(
                      "rounded-[12px] overflow-hidden shrink-0 bg-[#E8F5FD] relative",
                      aspectCls,
                    )}
                  >
                    {offer.imageUrl ? (
                      <img
                        src={offer.imageUrl}
                        alt={offer.title || "Offer"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[12px] font-bold text-[#1C3A66]">
                        {offer.title || "Offer"}
                      </div>
                    )}
                    {showOverlay && (offer.badge || offer.title) && (
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0F2340]/75 via-transparent to-transparent p-2.5 flex flex-col justify-end text-white">
                        {offer.badge && (
                          <span className="self-start rounded-[4px] bg-[#A9D8F3] text-[#0F2340] px-1.5 py-0.5 font-serif text-[9px] uppercase tracking-[1px] mb-0.5">
                            {offer.badge}
                          </span>
                        )}
                        {offer.title && (
                          <p className="text-[12px] font-extrabold truncate">
                            {offer.title}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>,
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Preview Simulation Controls Bar */}
      <div className="w-full max-w-[390px] rounded-[16px] border border-border bg-white p-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Smartphone className="w-4 h-4 text-primary" />
          <span className="text-caption-bold text-text">
            1:1 Mobile Preview
          </span>
          <span className="text-[11px] font-medium text-text-muted">
            390×844
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              onChangeControls({
                theme: isDark ? "light" : "dark",
              })
            }
            title="Toggle Light / Dark mobile theme"
            className={cn(
              "h-7 px-2 rounded-[8px] text-[11px] font-bold inline-flex items-center gap-1 border transition-colors cursor-pointer",
              isDark
                ? "bg-[#0F2340] text-[#A9D8F3] border-[#0F2340]"
                : "bg-background-subtle text-text border-border hover:bg-white",
            )}
          >
            {isDark ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
            <span>{isDark ? "Dark" : "Light"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeControls({ isOffline: !controls.isOffline })
            }
            title="Simulate Offline Banner"
            className={cn(
              "h-7 px-2 rounded-[8px] text-[11px] font-bold inline-flex items-center gap-1 border transition-colors cursor-pointer",
              controls.isOffline
                ? "bg-warning-surface text-warning border-warning/30"
                : "bg-background-subtle text-text-muted border-border hover:text-text",
            )}
          >
            <WifiOff className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeControls({
                showFloatingCart: !controls.showFloatingCart,
              })
            }
            title="Toggle Floating Cart Bar"
            className={cn(
              "h-7 px-2 rounded-[8px] text-[11px] font-bold inline-flex items-center gap-1 border transition-colors cursor-pointer",
              controls.showFloatingCart
                ? "bg-surface-brand text-primary border-primary/20"
                : "bg-background-subtle text-text-muted border-border hover:text-text",
            )}
          >
            <ShoppingBag className="w-3 h-3" />
          </button>
        </div>
        </div>

        {stores.length > 0 && onChangeStore && (
          <select
            aria-label="Preview store"
            value={controls.storeId ?? stores[0]?.id ?? ""}
            onChange={(e) => onChangeStore(e.target.value)}
            className="h-8 w-full rounded-[10px] border border-border bg-background-subtle px-2.5 text-[12px] font-bold text-text focus:outline-none focus:ring-2 focus:ring-focus/40"
          >
            {stores.map((st) => (
              <option key={st.id} value={st.id}>
                Store: {st.name}
                {st.city ? ` (${st.city})` : ""}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* 390x844 Phone Bezel Frame */}
      <div
        className="w-full max-w-[390px] h-[780px] rounded-[44px] border-[6px] border-[#0F2340] overflow-hidden flex flex-col relative shadow-[0_18px_42px_rgba(15,35,64,0.18)] select-none"
        style={{ backgroundColor: palette.bg }}
      >
        {/* iOS Status Bar + Dynamic Island */}
        <div
          className="h-[46px] px-7 flex items-center justify-between shrink-0"
          style={{ backgroundColor: palette.bg, color: palette.text }}
        >
          <span className="text-[13px] font-bold tracking-tight">9:41</span>
          <div className="w-[104px] h-[26px] rounded-full bg-[#0B121F]" />
          <div className="flex items-center gap-1.5">
            <BruviIcon name="wifi" size={14} />
            <BruviIcon name="battery" size={16} />
          </div>
        </div>

        {/* Scrollable Home Content */}
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-24 no-scrollbar space-y-6">
          {/* HomeHeader */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p
                className="font-sans font-medium text-[12px] leading-[16px]"
                style={{ color: palette.textSecondary }}
              >
                Pickup from
              </p>
              <div className="mt-0.5 flex items-center gap-3">
                <span
                  className="font-sans font-extrabold text-[18px] leading-[26px] truncate"
                  style={{ color: palette.text }}
                >
                  {controls.storeName}
                </span>
                <span
                  className="font-sans font-bold text-[14px] leading-[20px] shrink-0"
                  style={{ color: palette.primary }}
                >
                  Change
                </span>
              </div>
            </div>

            <div
              className="relative w-11 h-11 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: palette.bgSubtle,
                color: palette.text,
              }}
            >
              <BruviIcon name="notification" size={20} />
              {controls.unreadCount > 0 && (
                <span
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center border-2"
                  style={{
                    backgroundColor: isDark ? "#A9D8F3" : "#1C3A66",
                    color: isDark ? "#0F2340" : "#FFFFFF",
                    borderColor: palette.bg,
                  }}
                >
                  {controls.unreadCount > 99 ? "99+" : controls.unreadCount}
                </span>
              )}
            </div>
          </div>

          {/* Offline Banner (Conditional) */}
          {controls.isOffline && (
            <div
              className="rounded-[12px] px-4 py-3 flex items-center gap-3"
              style={{ backgroundColor: "#FDF0D8" }}
            >
              <BruviIcon
                name="offline"
                size={20}
                className="shrink-0"
                style={{ color: "#9A5B00" }}
              />
              <div className="flex-1 min-w-0">
                <p
                  className="font-sans font-extrabold text-[14px] leading-[20px]"
                  style={{ color: "#9A5B00" }}
                >
                  You’re offline
                </p>
                <p
                  className="font-sans text-[12px] leading-[16px]"
                  style={{ color: "#3F4B5E" }}
                >
                  Showing your last menu. Ordering is paused.
                </p>
              </div>
              <span
                className="font-sans font-bold text-[14px] shrink-0"
                style={{ color: "#1C3A66" }}
              >
                Retry
              </span>
            </div>
          )}

          {/* Ordered CMS Sections */}
          {state.sections.map((section) => renderSection(section))}
        </div>

        {/* Floating Cart Bar */}
        {controls.showFloatingCart && (
          <div className="absolute left-4 right-4 bottom-[78px] z-20">
            <div
              className="h-16 rounded-[16px] pl-5 pr-2 py-2 flex items-center justify-between shadow-[0_4px_12px_rgba(15,35,64,0.14),0_12px_32px_rgba(15,35,64,0.18)]"
              style={{
                backgroundColor: "#1C3A66",
                border: isDark ? "1px solid rgba(169,216,243,0.22)" : "none",
              }}
            >
              <div className="flex flex-col">
                <span className="font-sans font-bold text-[12px] leading-[16px] text-[#CDE9F9]">
                  {displayCartCount}{" "}
                  {displayCartCount === 1 ? "item" : "items"}
                </span>
                <span className="font-display font-extrabold text-[18px] leading-[24px] text-white tabular-nums">
                  {displayCartTotal}
                </span>
              </div>
              <div className="h-12 px-4 rounded-[12px] bg-[#A9D8F3] text-[#1C3A66] font-sans font-bold text-[14px] inline-flex items-center gap-1.5">
                <span>View cart</span>
                <BruviIcon name="arrow-right" size={16} />
              </div>
            </div>
          </div>
        )}

        {/* BruviBottomNavBar */}
        <div
          className="shrink-0 border-t px-2 pt-[9px] pb-4 grid grid-cols-5"
          style={{
            backgroundColor: palette.bg,
            borderColor: palette.border,
          }}
        >
          {[
            { label: "Home", icon: "home-filled" as const, active: true },
            { label: "Menu", icon: "menu" as const, active: false },
            { label: "Orders", icon: "cart" as const, active: false },
            { label: "Rewards", icon: "rewards" as const, active: false },
            { label: "Profile", icon: "profile" as const, active: false },
          ].map((tab) => (
            <div
              key={tab.label}
              className="h-[46px] flex flex-col items-center justify-center gap-1"
              style={{
                color: tab.active ? palette.primary : palette.textSecondary,
              }}
            >
              <BruviIcon name={tab.icon} size={22} />
              <span
                className={cn(
                  "text-[11px] leading-[14px]",
                  tab.active ? "font-bold" : "font-medium",
                )}
              >
                {tab.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
