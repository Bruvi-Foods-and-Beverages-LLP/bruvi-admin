import { apiClient } from "@/lib/api/client";
import { StorageApi } from "@/lib/api/storage";
import type {
  CmsBannerItem,
  CmsBannerSlot,
  CmsBannerTargetType,
  CmsCityOption,
  CmsSection,
  CmsStoreOption,
} from "@/types/cms";

export interface CmsBackendBannerDto {
  id: string;
  slot: CmsBannerSlot;
  aspectRatio: "16:9" | "18:5" | "auto";
  imageUrl: string | null;
  altText: string | null;
  ctaLabel: string | null;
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
  displayOrder: number;
  isActive: boolean;
}

export interface CmsBackendHomeState {
  status: "draft" | "published";
  lastPublishedAt: string;
  sections: CmsSection[];
  banners: CmsBackendBannerDto[];
}

export function mapBackendBanner(b: CmsBackendBannerDto): CmsBannerItem {
  return {
    id: b.id,
    slot: b.slot,
    aspectRatio: b.aspectRatio ?? (b.slot === "hero_image" ? "16:9" : "auto"),
    imageUrl: b.imageUrl ?? null,
    altText: b.altText ?? null,
    ctaLabel: b.ctaLabel ?? null,
    tag: b.tag ?? "",
    title: b.title ?? "",
    subtitle: b.subtitle ?? "",
    surfaceColor: b.surfaceColor ?? "#EBF1DE",
    darkSurfaceColor: b.darkSurfaceColor ?? "#1B2816",
    tagColor: b.tagColor ?? "#566F2C",
    darkTagColor: b.darkTagColor ?? "#8DAA57",
    targetType: b.targetType ?? "menu",
    targetId: b.targetId ?? null,
    targetRoute: b.targetRoute ?? "/menu",
    cityIds: Array.isArray(b.cityIds) ? b.cityIds : [],
    displayOrder: b.displayOrder ?? 0,
    enabled: Boolean(b.isActive),
  };
}

export const CmsApi = {
  async getAdminHomeState(): Promise<CmsBackendHomeState> {
    return apiClient.get<CmsBackendHomeState>("/admin/cms/home");
  },

  async updateHomeSections(sections: CmsSection[]): Promise<CmsBackendHomeState> {
    return apiClient.put<CmsBackendHomeState>("/admin/cms/home/sections", {
      sections: sections.map((s, idx) => ({
        id: s.id,
        type: s.type,
        label: s.label,
        description: s.description ?? "",
        displayOrder: idx,
        enabled: s.enabled,
        isSystem: s.isSystem,
        bannerId: s.bannerId ?? null,
        config: s.config ?? {},
      })),
    });
  },

  async deleteHomeSection(id: string): Promise<{ success: boolean }> {
    return apiClient.delete<{ success: boolean }>(`/admin/cms/home/sections/${id}`);
  },

  async publishHomeLayout(): Promise<CmsBackendHomeState> {
    return apiClient.post<CmsBackendHomeState>("/admin/cms/home/publish");
  },

  async createBanner(
    payload: Partial<CmsBannerItem> & { slot: CmsBannerSlot },
  ): Promise<CmsBackendBannerDto> {
    return apiClient.post<CmsBackendBannerDto>("/admin/cms/banners", {
      slot: payload.slot,
      aspectRatio: payload.aspectRatio ?? (payload.slot === "hero_image" ? "16:9" : "auto"),
      imageUrl: payload.imageUrl ?? null,
      altText: payload.altText ?? null,
      ctaLabel: payload.ctaLabel ?? null,
      tag: payload.tag ?? "",
      title: payload.title ?? "",
      subtitle: payload.subtitle ?? "",
      surfaceColor: payload.surfaceColor ?? "#EBF1DE",
      darkSurfaceColor: payload.darkSurfaceColor ?? "#1B2816",
      tagColor: payload.tagColor ?? "#566F2C",
      darkTagColor: payload.darkTagColor ?? "#8DAA57",
      targetType: payload.targetType ?? "menu",
      targetId: payload.targetId ?? null,
      targetRoute: payload.targetRoute ?? "/menu",
      cityIds: payload.cityIds ?? [],
      displayOrder: payload.displayOrder ?? 0,
      isActive: payload.enabled ?? true,
    });
  },

  async updateBanner(
    id: string,
    payload: Partial<CmsBannerItem>,
  ): Promise<CmsBackendBannerDto> {
    return apiClient.patch<CmsBackendBannerDto>(`/admin/cms/banners/${id}`, {
      ...(payload.slot !== undefined ? { slot: payload.slot } : {}),
      ...(payload.aspectRatio !== undefined ? { aspectRatio: payload.aspectRatio } : {}),
      ...(payload.imageUrl !== undefined ? { imageUrl: payload.imageUrl } : {}),
      ...(payload.altText !== undefined ? { altText: payload.altText } : {}),
      ...(payload.ctaLabel !== undefined ? { ctaLabel: payload.ctaLabel } : {}),
      ...(payload.tag !== undefined ? { tag: payload.tag } : {}),
      ...(payload.title !== undefined ? { title: payload.title } : {}),
      ...(payload.subtitle !== undefined ? { subtitle: payload.subtitle } : {}),
      ...(payload.surfaceColor !== undefined ? { surfaceColor: payload.surfaceColor } : {}),
      ...(payload.darkSurfaceColor !== undefined ? { darkSurfaceColor: payload.darkSurfaceColor } : {}),
      ...(payload.tagColor !== undefined ? { tagColor: payload.tagColor } : {}),
      ...(payload.darkTagColor !== undefined ? { darkTagColor: payload.darkTagColor } : {}),
      ...(payload.targetType !== undefined ? { targetType: payload.targetType } : {}),
      ...(payload.targetId !== undefined ? { targetId: payload.targetId } : {}),
      ...(payload.targetRoute !== undefined ? { targetRoute: payload.targetRoute } : {}),
      ...(payload.cityIds !== undefined ? { cityIds: payload.cityIds } : {}),
      ...(payload.displayOrder !== undefined ? { displayOrder: payload.displayOrder } : {}),
      ...(payload.enabled !== undefined ? { isActive: payload.enabled } : {}),
    });
  },

  async deleteBanner(id: string): Promise<{ success: boolean }> {
    return apiClient.delete<{ success: boolean }>(`/admin/cms/banners/${id}`);
  },

  async reorderBanners(ids: string[]): Promise<CmsBackendBannerDto[]> {
    return apiClient.put<CmsBackendBannerDto[]>("/admin/cms/banners/order", { ids });
  },

  async listCities(): Promise<CmsCityOption[]> {
    const raw = await apiClient.get<
      | Array<{ id?: string; name?: string; cityName?: string; code?: string }>
      | {
          data?: Array<{ id?: string; name?: string; cityName?: string; code?: string }>;
          items?: Array<{ id?: string; name?: string; cityName?: string; code?: string }>;
        }
    >("/cities", { params: { limit: 100, isActive: true } });
    const rows = Array.isArray(raw) ? raw : (raw.data ?? raw.items ?? []);
    return rows
      .filter((c) => Boolean(c.id && (c.name || c.cityName)))
      .map((c) => ({
        id: c.id as string,
        name: (c.name || c.cityName) as string,
        code: c.code,
      }));
  },

  async getStoreHomeFeed(storeId?: string | null): Promise<{
    store: CmsStoreOption;
    availableStores: CmsStoreOption[];
    categories: Array<{ id: string; name: string; icon: string; surfaceColor: string }>;
    popularProducts: Array<{
      id: string;
      category: string;
      name: string;
      price: number;
      pricePaise: number;
      formattedPrice: string;
      badge?: string;
      glyph?: string;
      image?: string | null;
      surfaceColor?: string;
      available: boolean;
    }>;
  }> {
    return apiClient.get("/home", {
      params: {
        ...(storeId ? { storeId } : {}),
        popularLimit: 10,
      },
    });
  },

  async getStoreLabHome(storeId?: string | null): Promise<{
    activeExperiment: {
      id: string;
      batchNumber: string;
      batchCode: string;
      name: string;
      subtitle: string;
      cupsLeft: number;
      totalCups: number;
      daysLeft: number;
      tastingNotes?: string[];
      availableStoresSummary?: string;
    } | null;
  }> {
    return apiClient.get("/lab", {
      params: storeId ? { storeId } : undefined,
    });
  },

  async uploadHeroImage(file: File): Promise<string> {
    const res = await StorageApi.uploadImage(file, {
      bucket: "bruvi-banners",
      folder: "hero",
    });
    const url =
      (res as unknown as { url?: string; publicUrl?: string; cdnUrl?: string }).publicUrl ??
      (res as unknown as { url?: string; cdnUrl?: string }).cdnUrl ??
      (res as unknown as { url?: string }).url;
    if (!url) {
      throw new Error("Image upload succeeded but no URL was returned.");
    }
    return url;
  },
};
