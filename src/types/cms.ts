import type { BruviIconName } from "@/components/icons";

export type CmsTab = "layout" | "banners" | "categories" | "featured";

export type CmsSectionType =
  | "greeting"
  | "hero_image_banner"
  | "your_usual"
  | "categories"
  | "promo_banner"
  | "sub_banner"
  | "lab_preview"
  | "popular_products"
  | "custom_banner"
  | "custom_category_grid"
  | "custom_product_carousel"
  | "custom_product_grid"
  | "custom_offers"
  | "custom_price_band";

export interface CmsCustomOfferItem {
  id: string;
  imageUrl: string | null;
  title?: string;
  subtitle?: string;
  badge?: string;
  ctaLabel?: string;
  targetType?: CmsBannerTargetType;
  targetId?: string | null;
  targetRoute: string;
}

export interface CmsSection {
  id: string;
  type: CmsSectionType;
  label: string;
  description: string;
  enabled: boolean;
  isSystem?: boolean;
  displayOrder?: number;
  /** Optional reference id when section maps to a specific banner slot */
  bannerId?: string | null;
  config?: Record<string, unknown>;
}

export interface CmsCategoryItem {
  id: string;
  name: string;
  slug?: string;
  icon: BruviIconName;
  surfaceColor: string;
  darkSurfaceColor: string;
  iconColor: string;
  darkIconColor: string;
  enabled: boolean;
  metadata?: Record<string, unknown> | null;
}

export type CmsBannerSlot = "hero_image" | "primary" | "sub_banner";

export type CmsBannerTargetType =
  | "menu"
  | "menu_item"
  | "category"
  | "lab"
  | "rewards"
  | "cart"
  | "custom"
  | "none";

export interface CmsCityOption {
  id: string;
  name: string;
  code?: string;
}

export interface CmsBannerItem {
  id: string;
  slot: CmsBannerSlot;
  aspectRatio?: "16:9" | "18:5" | "auto";
  imageUrl?: string | null;
  altText?: string | null;
  ctaLabel?: string | null;
  tag: string;
  title: string;
  subtitle: string;
  surfaceColor: string;
  darkSurfaceColor: string;
  tagColor: string;
  darkTagColor: string;
  targetType?: CmsBannerTargetType;
  targetId?: string | null;
  targetRoute: string;
  cityIds?: string[];
  displayOrder?: number;
  enabled: boolean;
}

export interface CmsLabPreviewConfig {
  enabled: boolean;
  tag: string;
  title: string;
  subtitle: string;
  roastBatch: string;
  brewRatio: string;
  tastingNotes: string[];
  surfaceColor: string;
  darkSurfaceColor: string;
  tagColor: string;
  darkTagColor: string;
  targetRoute: string;
  style: "banner" | "card";
  batchCode?: string;
  cupsSold?: number;
  totalCups?: number;
  windowLabel?: string;
}

export interface CmsProductItem {
  id: string;
  category: string;
  name: string;
  pricePaise: number;
  formattedPrice: string;
  badge?: string;
  glyph: BruviIconName;
  imageUrl?: string;
  surfaceColor: string;
  available: boolean;
  pinned: boolean;
}

export interface CmsYourUsualConfig {
  enabled: boolean;
  overline: string;
  drinkName: string;
  customizations: string;
  pricePaise: number;
  formattedPrice: string;
  imageUrl?: string;
  glyph: BruviIconName;
}

export interface CmsPopularSectionConfig {
  titleTemplate: string;
  ctaLabel: string;
}

export interface CmsStoreOption {
  id: string;
  name: string;
  code?: string;
  city?: string;
  cityId?: string;
}

export interface CmsPreviewControls {
  theme: "light" | "dark";
  isOffline: boolean;
  showFloatingCart: boolean;
  storeId: string | null;
  storeName: string;
  cityId: string | null;
  userName: string;
  unreadCount: number;
  selectedSectionId: string | null;
}

export interface CmsState {
  status: "draft" | "published";
  lastPublishedAt: string;
  greetingPrefix: string;
  sections: CmsSection[];
  categories: CmsCategoryItem[];
  banners: CmsBannerItem[];
  labPreview: CmsLabPreviewConfig;
  yourUsual: CmsYourUsualConfig;
  popularConfig: CmsPopularSectionConfig;
  popularProducts: CmsProductItem[];
}
