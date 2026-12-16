import type { CmsPreviewControls, CmsState } from "@/types/cms";

export const DEFAULT_CMS_PREVIEW_CONTROLS: CmsPreviewControls = {
  theme: "light",
  isOffline: false,
  showFloatingCart: false,
  storeId: null,
  storeName: "BRUVI",
  cityId: null,
  userName: "Guest",
  unreadCount: 0,
  selectedSectionId: "sec-hero-banner",
};

export const CMS_COLOR_PRESETS = [
  {
    id: "matcha",
    label: "Matcha Mist",
    surfaceColor: "#EBF1DE",
    darkSurfaceColor: "#1B2816",
    tagColor: "#566F2C",
    darkTagColor: "#8DAA57",
  },
  {
    id: "sky",
    label: "Bruvi Sky",
    surfaceColor: "#E8F5FD",
    darkSurfaceColor: "#1C3A66",
    tagColor: "#1C3A66",
    darkTagColor: "#A9D8F3",
  },
  {
    id: "cream",
    label: "Warm Cream",
    surfaceColor: "#F7F2E8",
    darkSurfaceColor: "#26211B",
    tagColor: "#6B4430",
    darkTagColor: "#EADFCB",
  },
  {
    id: "coffee",
    label: "Roasted Phin",
    surfaceColor: "#F3E8DF",
    darkSurfaceColor: "#2A1E17",
    tagColor: "#6B4430",
    darkTagColor: "#9A6B4F",
  },
  {
    id: "navy",
    label: "Midnight Navy",
    surfaceColor: "#1C3A66",
    darkSurfaceColor: "#0F2340",
    tagColor: "#A9D8F3",
    darkTagColor: "#A9D8F3",
  },
] as const;

/**
 * Production-clean default CMS state: contains only the structural home section
 * positions with zero hardcoded banners, categories, lab batches, or products.
 */
export const DEFAULT_CMS_STATE: CmsState = {
  status: "published",
  lastPublishedAt: "—",
  greetingPrefix: "Morning",
  sections: [
    {
      id: "sec-greeting",
      type: "greeting",
      label: "Dynamic Greeting",
      description: "Personalized Archivo Display greeting anchored below pickup header.",
      enabled: true,
    },
    {
      id: "sec-hero-banner",
      type: "hero_image_banner",
      label: "16:9 Hero Image Banner",
      description: "Full-width 16:9 image-only banner with navigation above Your Usual.",
      enabled: true,
      bannerId: null,
    },
    {
      id: "sec-your-usual",
      type: "your_usual",
      label: "Your Usual",
      description: "Dark navy 1-tap reorder card for the customer's signature drink.",
      enabled: true,
    },
    {
      id: "sec-categories",
      type: "categories",
      label: "Quick Categories",
      description: "4-column horizontal icon tiles synced from Catalog Categories API.",
      enabled: true,
    },
    {
      id: "sec-promo-1",
      type: "promo_banner",
      label: "Bruvi Lab Banner",
      description: "Live Bruvi Lab spotlight banner synced automatically from Lab API.",
      enabled: true,
      bannerId: null,
    },
    {
      id: "sec-sub-banner",
      type: "sub_banner",
      label: "Sub-Banner (18:5 Image)",
      description: "Elongated image-only promotional strip matching Lab banner height.",
      enabled: false,
      bannerId: null,
    },
    {
      id: "sec-popular",
      type: "popular_products",
      label: "Popular at Store",
      description: "Horizontal 171px product shelf synced from Catalog & Store Menu API.",
      enabled: true,
    },
  ],
  categories: [],
  banners: [],
  labPreview: {
    enabled: true,
    tag: "",
    title: "",
    subtitle: "",
    roastBatch: "",
    brewRatio: "",
    tastingNotes: [],
    surfaceColor: "#EBF1DE",
    darkSurfaceColor: "#1B2816",
    tagColor: "#566F2C",
    darkTagColor: "#8DAA57",
    targetRoute: "/lab",
    style: "banner",
  },
  yourUsual: {
    enabled: true,
    overline: "YOUR USUAL",
    drinkName: "",
    customizations: "",
    pricePaise: 0,
    formattedPrice: "",
    glyph: "iced",
  },
  popularConfig: {
    titleTemplate: "Popular at {store}",
    ctaLabel: "See all",
  },
  popularProducts: [],
};
