"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CmsHeader } from "./cms-header";
import { HomeLayoutBuilder } from "./home-layout-builder";
import { BannersManagerView } from "./banners-manager-view";
import { CategoriesManagerView } from "./categories-manager-view";
import { PopularUsualView } from "./popular-usual-view";
import { MobileHomePreview } from "./mobile-home-preview";
import {
  AddSectionModal,
  CUSTOM_SECTION_OPTIONS,
  type CustomCmsSectionType,
} from "./add-section-modal";
import { CustomSectionDrawer } from "./custom-section-drawer";
import { CatalogApi } from "@/lib/api/catalog";
import { CmsApi, mapBackendBanner } from "@/lib/api/cms";
import { LabApi } from "@/lib/api/lab";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchCities } from "@/store/slices/cities-slice";
import { useAppStore } from "@/stores/use-app-store";
import { useStoresStore } from "@/stores/use-stores-store";
import type { BruviIconName } from "@/components/icons";
import {
  DEFAULT_CMS_PREVIEW_CONTROLS,
  DEFAULT_CMS_STATE,
} from "@/lib/cms/default-cms-state";
import type { CategoryItem, CatalogProduct } from "@/types/catalog";
import type {
  CmsBannerItem,
  CmsCategoryItem,
  CmsCityOption,
  CmsPreviewControls,
  CmsProductItem,
  CmsSection,
  CmsState,
  CmsStoreOption,
  CmsTab,
} from "@/types/cms";

function mapApiCategory(cat: CategoryItem): CmsCategoryItem {
  const metaIcon =
    cat.metadata && typeof cat.metadata.icon === "string"
      ? (cat.metadata.icon as BruviIconName)
      : "cup";
  const surface =
    cat.bg_color_theme ?? cat.bgColorTheme ?? cat.bgColorHex ?? "#F5F7FA";
  const iconColor =
    cat.color_theme ?? cat.colorTheme ?? cat.colorHex ?? "#0F2340";

  return {
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    icon: metaIcon,
    surfaceColor: surface,
    darkSurfaceColor: "#1C3A66",
    iconColor,
    darkIconColor: "#A9D8F3",
    enabled: cat.is_active ?? cat.isActive ?? true,
    metadata: cat.metadata ?? {},
  };
}

function mapApiProduct(prod: CatalogProduct): CmsProductItem {
  const rupees =
    prod.basePriceRupees ?? Math.round((prod.basePricePaise ?? 0) / 100);
  return {
    id: prod.id,
    category: (prod.categoryName || "MENU").toUpperCase(),
    name: prod.name,
    pricePaise: prod.basePricePaise,
    formattedPrice: prod.basePriceFormatted || `₹${rupees}`,
    badge: prod.isLabPilot
      ? "LAB DROP"
      : prod.isBestseller
        ? "BESTSELLER"
        : undefined,
    glyph: prod.isLabPilot ? "flask" : "coffee",
    imageUrl: prod.thumbnailUrl || prod.imageUrl || undefined,
    surfaceColor: prod.categoryBgColor || "#F7F2E8",
    available: prod.status === "ACTIVE",
    pinned: prod.isBestseller,
  };
}

export function CmsStudio() {
  const [activeTab, setActiveTab] = useState<CmsTab>("layout");
  const [state, setState] = useState<CmsState>(DEFAULT_CMS_STATE);
  const [controls, setControls] = useState<CmsPreviewControls>(
    DEFAULT_CMS_PREVIEW_CONTROLS,
  );
  const [justPublished, setJustPublished] = useState(false);
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);
  const [editingCustomSection, setEditingCustomSection] =
    useState<CmsSection | null>(null);

  const [loadingApi, setLoadingApi] = useState({
    categories: true,
    lab: true,
    products: true,
  });
  const [liveApi, setLiveApi] = useState({
    cms: false,
    categories: false,
    lab: false,
    products: false,
  });
  const [savingCategoryId, setSavingCategoryId] = useState<string | null>(null);
  const [categorySyncError, setCategorySyncError] = useState<string | null>(
    null,
  );
  const dispatch = useAppDispatch();
  const reduxCities = useAppSelector((s) => s.cities.cities);
  const [apiCities, setApiCities] = useState<CmsCityOption[]>([]);
  const globalActiveStoreId = useAppStore((s) => s.activeStoreId);
  const globalStores = useStoresStore((s) => s.stores);
  const [homeStores, setHomeStores] = useState<CmsStoreOption[]>([]);
  const [localStoreId, setLocalStoreId] = useState<string | null>(null);
  const selectedStoreId =
    localStoreId ??
    (globalActiveStoreId && globalActiveStoreId !== "all"
      ? globalActiveStoreId
      : null);

  const cities: CmsCityOption[] = useMemo(
    () =>
      reduxCities.length > 0
        ? reduxCities.map((c) => ({ id: c.id, name: c.name, code: c.code }))
        : apiCities,
    [reduxCities, apiCities],
  );
  const citiesRef = useRef<CmsCityOption[]>(cities);
  useEffect(() => {
    citiesRef.current = cities;
  }, [cities]);

  const stores: CmsStoreOption[] = useMemo(
    () =>
      homeStores.length > 0
        ? homeStores
        : globalStores.map((s) => ({
            id: s.id,
            name: s.name,
            code: s.code,
            city: s.city,
            cityId: s.cityId,
          })),
    [homeStores, globalStores],
  );

  useEffect(() => {
    void dispatch(fetchCities());
  }, [dispatch]);

  useEffect(() => {
    let alive = true;

    async function hydrateFromApis() {
      const [cmsRes, catRes, labRes, prodRes, cityRes] =
        await Promise.allSettled([
          CmsApi.getAdminHomeState(),
          CatalogApi.getCategories(),
          LabApi.getOverview(),
          CatalogApi.getProducts({
            status: "ACTIVE",
            channel: "APP",
            limit: 50,
            sortBy: "display_order",
            sortOrder: "asc",
          }),
          CmsApi.listCities(),
        ]);

      if (!alive) return;

      if (cityRes.status === "fulfilled" && Array.isArray(cityRes.value)) {
        setApiCities(cityRes.value);
      }

      setState((prev) => {
        const next = { ...prev };

        if (cmsRes.status === "fulfilled" && cmsRes.value) {
          const cms = cmsRes.value;
          if (cms.sections.length > 0) {
            const seenSubBanner = { current: false };
            next.sections = cms.sections
              .filter((s) => {
                if (s.type === "lab_preview") return false;
                if (s.type === "sub_banner") {
                  if (seenSubBanner.current) return false;
                  seenSubBanner.current = true;
                }
                return true;
              })
              .map((s) => {
                const isSystem = s.isSystem ?? !s.type.startsWith("custom_");
                if (s.type === "promo_banner") {
                  return {
                    ...s,
                    isSystem,
                    label: "Bruvi Lab Banner",
                    description:
                      "Live Bruvi Lab spotlight banner synced automatically from Lab API.",
                  };
                }
                if (s.type === "sub_banner") {
                  return {
                    ...s,
                    isSystem,
                    label: "Sub-Banner (18:5 Image)",
                    description:
                      "Elongated image-only promotional strip matching Lab banner height.",
                  };
                }
                return { ...s, isSystem };
              });
            const greetingSec = cms.sections.find((s) => s.type === "greeting");
            if (typeof greetingSec?.config?.greetingPrefix === "string") {
              next.greetingPrefix = greetingSec.config.greetingPrefix;
            }
          }
          if (cms.banners.length > 0) {
            next.banners = cms.banners.map(mapBackendBanner);
          }
          next.status = cms.status;
          next.lastPublishedAt = new Date(cms.lastPublishedAt).toLocaleString(
            [],
            { dateStyle: "short", timeStyle: "short" },
          );
        }

        if (
          catRes.status === "fulfilled" &&
          Array.isArray(catRes.value) &&
          catRes.value.length > 0
        ) {
          const sorted = [...catRes.value].sort(
            (a, b) =>
              (a.display_order ?? a.displayOrder ?? 0) -
              (b.display_order ?? b.displayOrder ?? 0),
          );
          next.categories = sorted.map(mapApiCategory);
        }

        if (labRes.status === "fulfilled" && labRes.value?.liveBatch) {
          const b = labRes.value.liveBatch;
          next.labPreview = {
            ...next.labPreview,
            tag: `BRUVI LAB · ${b.batchCode || b.batchNumber}`,
            title: b.name,
            subtitle: b.subtitle || b.description || next.labPreview.subtitle,
            roastBatch: b.batchNumber
              ? `Batch #${b.batchNumber}`
              : next.labPreview.roastBatch,
            batchCode: b.batchCode,
            cupsSold: b.cupsSold,
            totalCups: b.totalCups,
            windowLabel: b.windowLabel,
          };
        }

        if (prodRes.status === "fulfilled") {
          const items = prodRes.value.items ?? prodRes.value.products ?? [];
          if (items.length > 0) {
            next.popularProducts = items.map(mapApiProduct);
          }
        }

        return next;
      });

      setLiveApi({
        cms: cmsRes.status === "fulfilled" && cmsRes.value.sections.length > 0,
        categories: catRes.status === "fulfilled" && catRes.value.length > 0,
        lab: labRes.status === "fulfilled" && Boolean(labRes.value?.liveBatch),
        products:
          prodRes.status === "fulfilled" &&
          (prodRes.value.items?.length ?? prodRes.value.products?.length ?? 0) >
            0,
      });
      setLoadingApi({ categories: false, lab: false, products: false });
    }

    void hydrateFromApis();
    return () => {
      alive = false;
    };
  }, []);

  // Re-fetch store-scoped Popular Products, Bruvi Lab, and Store Metadata whenever selectedStoreId changes
  useEffect(() => {
    let alive = true;

    async function hydrateStoreScope() {
      setLoadingApi((prev) => ({ ...prev, products: true, lab: true }));
      const [homeRes, storeLabRes] = await Promise.allSettled([
        CmsApi.getStoreHomeFeed(selectedStoreId),
        CmsApi.getStoreLabHome(selectedStoreId),
      ]);

      if (!alive) return;

      if (homeRes.status === "fulfilled" && homeRes.value) {
        const home = homeRes.value;
        if (Array.isArray(home.availableStores) && home.availableStores.length > 0) {
          setHomeStores(home.availableStores);
        }

        const resolvedStore = home.store;
        const matchedCity = citiesRef.current.find(
          (c) =>
            resolvedStore?.city &&
            c.name.toLowerCase() === resolvedStore.city.toLowerCase(),
        );

        setControls((prev) => ({
          ...prev,
          storeId: resolvedStore?.id ?? prev.storeId,
          storeName: resolvedStore?.name ?? prev.storeName,
          cityId: matchedCity?.id ?? resolvedStore?.cityId ?? null,
        }));

        if (Array.isArray(home.popularProducts)) {
          setState((prev) => ({
            ...prev,
            popularProducts: home.popularProducts.map((p) => ({
              id: p.id,
              category: (p.category || "MENU").toUpperCase(),
              name: p.name,
              pricePaise: p.pricePaise,
              formattedPrice: p.formattedPrice,
              badge: p.badge,
              glyph: (p.glyph as BruviIconName) || "coffee",
              imageUrl: p.image || undefined,
              surfaceColor: p.surfaceColor || "#F7F2E8",
              available: p.available,
              pinned: false,
            })),
          }));
          setLiveApi((prev) => ({ ...prev, products: true }));
        }
      }

      if (storeLabRes.status === "fulfilled" && storeLabRes.value?.activeExperiment) {
        const exp = storeLabRes.value.activeExperiment;
        setState((prev) => ({
          ...prev,
          labPreview: {
            ...prev.labPreview,
            tag: `BRUVI LAB · ${exp.batchCode || exp.batchNumber}`,
            title: exp.name,
            subtitle: exp.subtitle || prev.labPreview.subtitle,
            roastBatch: exp.batchNumber ? `Batch #${exp.batchNumber}` : prev.labPreview.roastBatch,
            batchCode: exp.batchCode,
            cupsSold: Math.max(0, (exp.totalCups ?? 0) - (exp.cupsLeft ?? 0)),
            totalCups: exp.totalCups,
            tastingNotes:
              Array.isArray(exp.tastingNotes) && exp.tastingNotes.length > 0
                ? exp.tastingNotes
                : prev.labPreview.tastingNotes,
            windowLabel:
              typeof exp.daysLeft === "number"
                ? `${exp.daysLeft}d left · ${exp.cupsLeft} cups left`
                : prev.labPreview.windowLabel,
          },
        }));
        setLiveApi((prev) => ({ ...prev, lab: true }));
      }

      setLoadingApi((prev) => ({ ...prev, products: false, lab: false }));
    }

    void hydrateStoreScope();
    return () => {
      alive = false;
    };
  }, [selectedStoreId]);

  const persistSections = async (sections: CmsSection[]) => {
    setState((prev) => ({ ...prev, sections, status: "draft" }));
    if (!liveApi.cms) return;
    try {
      await CmsApi.updateHomeSections(sections);
    } catch {
      // keep optimistic draft
    }
  };

  const handleCreateCustomSection = (type: CustomCmsSectionType) => {
    const option = CUSTOM_SECTION_OPTIONS.find((o) => o.type === type);
    const title = option?.label ?? "Custom Section";
    const defaultConfig: Record<string, unknown> =
      type === "custom_price_band"
        ? { title: "Under ₹149", maxPriceRupees: 149, cityIds: [] }
        : type === "custom_category_grid"
          ? {
              title,
              layout: "grid",
              columns: 3,
              showLabels: true,
              categoryIds: [],
              cityIds: [],
            }
          : type === "custom_product_carousel" || type === "custom_product_grid"
            ? { title, productIds: [], cityIds: [] }
            : type === "custom_banner"
              ? { title, imageUrl: "", actionType: "none", cityIds: [] }
              : { title, items: [], cityIds: [] };

    const newSection: CmsSection = {
      id: `sec-custom-${Date.now()}`,
      type,
      label: title,
      description: option?.description ?? "Custom home section",
      enabled: true,
      isSystem: false,
      config: defaultConfig,
    };

    const next = [...state.sections, newSection];
    setIsAddSectionOpen(false);
    setControls((prev) => ({ ...prev, selectedSectionId: newSection.id }));
    setEditingCustomSection(newSection);
    void persistSections(next);
  };

  const handleSaveCustomSection = (updated: CmsSection) => {
    const next = state.sections.map((s) => (s.id === updated.id ? updated : s));
    setEditingCustomSection(null);
    void persistSections(next);
  };

  const handleDeleteCustomSection = async (id: string) => {
    const target = state.sections.find((s) => s.id === id);
    if (!target || target.isSystem) return;
    const next = state.sections.filter((s) => s.id !== id);
    setState((prev) => ({ ...prev, sections: next, status: "draft" }));
    setControls((prev) => ({
      ...prev,
      selectedSectionId:
        prev.selectedSectionId === id ? null : prev.selectedSectionId,
    }));
    if (!liveApi.cms) return;
    try {
      await CmsApi.deleteHomeSection(id);
    } catch {
      // keep optimistic deletion
    }
  };

  const handlePublish = async () => {
    if (liveApi.cms) {
      try {
        await CmsApi.updateHomeSections(state.sections);
        const res = await CmsApi.publishHomeLayout();
        setState((prev) => ({
          ...prev,
          status: res.status,
          lastPublishedAt: new Date(res.lastPublishedAt).toLocaleString([], {
            dateStyle: "short",
            timeStyle: "short",
          }),
        }));
      } catch {
        // fallback local feedback
      }
    } else {
      const now = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      setState((prev) => ({
        ...prev,
        status: "published",
        lastPublishedAt: `Today, ${now}`,
      }));
    }
    setJustPublished(true);
    setTimeout(() => setJustPublished(false), 2000);
  };

  const handleReset = () => {
    setState((prev) => ({
      ...DEFAULT_CMS_STATE,
      categories: liveApi.categories
        ? prev.categories
        : DEFAULT_CMS_STATE.categories,
      labPreview: liveApi.lab ? prev.labPreview : DEFAULT_CMS_STATE.labPreview,
      popularProducts: liveApi.products
        ? prev.popularProducts
        : DEFAULT_CMS_STATE.popularProducts,
    }));
    setControls(DEFAULT_CMS_PREVIEW_CONTROLS);
  };

  const handleSaveBanner = async (banner: CmsBannerItem, isNew: boolean) => {
    if (isNew) {
      if (liveApi.cms) {
        const created = await CmsApi.createBanner(banner);
        const mapped = mapBackendBanner(created);
        setState((prev) => ({
          ...prev,
          banners: [...prev.banners, mapped],
          status: "draft",
        }));
        if (mapped.slot === "sub_banner") {
          const existingSub = state.sections.find(
            (s) => s.type === "sub_banner",
          );
          if (!existingSub) {
            const newSec: CmsSection = {
              id: "sec-sub-banner",
              type: "sub_banner",
              label: "Sub-Banner (18:5 Image)",
              description:
                "Elongated image-only promotional strip matching Lab banner height.",
              enabled: true,
              bannerId: mapped.id,
            };
            void persistSections([...state.sections, newSec]);
          } else if (!existingSub.enabled && mapped.enabled) {
            void persistSections(
              state.sections.map((s) =>
                s.id === existingSub.id
                  ? { ...s, enabled: true, bannerId: mapped.id }
                  : s,
              ),
            );
          }
        }
        return;
      }

      const localBanner = { ...banner, id: `banner-${Date.now()}` };
      setState((prev) => ({
        ...prev,
        banners: [...prev.banners, localBanner],
        status: "draft",
      }));
      return;
    }

    if (liveApi.cms) {
      const updatedDto = await CmsApi.updateBanner(banner.id, banner);
      const mapped = mapBackendBanner(updatedDto);
      setState((prev) => ({
        ...prev,
        banners: prev.banners.map((b) => (b.id === mapped.id ? mapped : b)),
        status: "draft",
      }));
      return;
    }

    setState((prev) => ({
      ...prev,
      banners: prev.banners.map((b) => (b.id === banner.id ? banner : b)),
      status: "draft",
    }));
  };

  const handleToggleBanner = async (
    banner: CmsBannerItem,
    enabled: boolean,
  ) => {
    const updated = { ...banner, enabled };
    setState((prev) => ({
      ...prev,
      banners: prev.banners.map((b) => (b.id === banner.id ? updated : b)),
      status: "draft",
    }));
    if (liveApi.cms) {
      try {
        await CmsApi.updateBanner(banner.id, { enabled });
      } catch {
        // keep optimistic state
      }
    }
  };

  const handleDeleteBanner = async (id: string) => {
    setState((prev) => ({
      ...prev,
      banners: prev.banners.filter((b) => b.id !== id),
      status: "draft",
    }));
    if (liveApi.cms) {
      try {
        await CmsApi.deleteBanner(id);
      } catch {
        // keep optimistic state
      }
    }
  };

  const handleUpdateCategoryIcon = async (
    category: CmsCategoryItem,
    icon: BruviIconName,
  ) => {
    setCategorySyncError(null);
    const updated: CmsCategoryItem = {
      ...category,
      icon,
      metadata: { ...(category.metadata ?? {}), icon },
    };
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === category.id ? updated : c,
      ),
    }));

    if (!liveApi.categories) return;

    setSavingCategoryId(category.id);
    try {
      await CatalogApi.updateCategory(category.id, {
        metadata: updated.metadata ?? { icon },
      });
    } catch {
      setCategorySyncError(
        `Could not save icon for "${category.name}" to Category API.`,
      );
    } finally {
      setSavingCategoryId(null);
    }
  };

  const handleToggleCategoryVisibility = async (
    category: CmsCategoryItem,
    enabled: boolean,
  ) => {
    setCategorySyncError(null);
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === category.id ? { ...c, enabled } : c,
      ),
    }));

    if (!liveApi.categories) return;

    setSavingCategoryId(category.id);
    try {
      await CatalogApi.updateCategory(category.id, { isActive: enabled });
    } catch {
      setCategorySyncError(
        `Could not update visibility for "${category.name}" in Category API.`,
      );
    } finally {
      setSavingCategoryId(null);
    }
  };

  const handleReorderCategories = async (categories: CmsCategoryItem[]) => {
    setCategorySyncError(null);
    setState((prev) => ({ ...prev, categories }));

    if (!liveApi.categories) return;

    try {
      await Promise.all(
        categories.map((cat, idx) =>
          CatalogApi.updateCategory(cat.id, { displayOrder: idx }),
        ),
      );
    } catch {
      setCategorySyncError("Could not persist category order to Category API.");
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <CmsHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        status={state.status}
        lastPublishedAt={state.lastPublishedAt}
        justPublished={justPublished}
        onReset={handleReset}
        onPublish={() => void handlePublish()}
      />

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_410px] gap-6 items-start">
        <div className="min-w-0 flex flex-col gap-6">
          {activeTab === "layout" && (
            <HomeLayoutBuilder
              state={state}
              selectedSectionId={controls.selectedSectionId}
              onSelectSection={(id) =>
                setControls((prev) => ({ ...prev, selectedSectionId: id }))
              }
              onReorderSections={(sections) => void persistSections(sections)}
              onToggleSection={(id, enabled) => {
                const next = state.sections.map((s) =>
                  s.id === id ? { ...s, enabled } : s,
                );
                void persistSections(next);
              }}
              onUpdateGreeting={(greetingPrefix) => {
                const next = state.sections.map((s) =>
                  s.type === "greeting"
                    ? { ...s, config: { ...(s.config ?? {}), greetingPrefix } }
                    : s,
                );
                setState((prev) => ({ ...prev, greetingPrefix }));
                void persistSections(next);
              }}
              onOpenAddSection={() => setIsAddSectionOpen(true)}
              onEditSection={(sec) => setEditingCustomSection(sec)}
              onDeleteSection={(id) => void handleDeleteCustomSection(id)}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === "banners" && (
            <BannersManagerView
              banners={state.banners}
              categories={state.categories}
              products={state.popularProducts}
              lab={state.labPreview}
              cities={cities}
              onSaveBanner={handleSaveBanner}
              onToggleBanner={handleToggleBanner}
              onDeleteBanner={handleDeleteBanner}
            />
          )}

          {activeTab === "categories" && (
            <CategoriesManagerView
              categories={state.categories}
              isLoading={loadingApi.categories}
              isLiveApi={liveApi.categories}
              savingCategoryId={savingCategoryId}
              syncError={categorySyncError}
              onReorder={(cats) => void handleReorderCategories(cats)}
              onUpdateIcon={(cat, icon) =>
                void handleUpdateCategoryIcon(cat, icon)
              }
              onToggleVisibility={(cat, en) =>
                void handleToggleCategoryVisibility(cat, en)
              }
            />
          )}

          {activeTab === "featured" && (
            <PopularUsualView
              yourUsual={state.yourUsual}
              popularConfig={state.popularConfig}
              products={state.popularProducts}
              stores={stores}
              selectedStoreId={controls.storeId ?? selectedStoreId}
              selectedStoreName={controls.storeName}
              isLoading={loadingApi.products}
              isLiveApi={liveApi.products}
              onChangeStore={(storeId) => setLocalStoreId(storeId)}
              onToggleYourUsual={(enabled) => {
                const next = state.sections.map((s) =>
                  s.type === "your_usual" ? { ...s, enabled } : s,
                );
                setState((prev) => ({
                  ...prev,
                  yourUsual: { ...prev.yourUsual, enabled },
                }));
                void persistSections(next);
              }}
            />
          )}
        </div>

        <aside className="xl:sticky xl:top-6">
          <MobileHomePreview
            state={state}
            controls={controls}
            stores={stores}
            onChangeControls={(patch) =>
              setControls((prev) => ({ ...prev, ...patch }))
            }
            onChangeStore={(storeId) => setLocalStoreId(storeId)}
            onSelectSection={(sectionId) =>
              setControls((prev) => ({ ...prev, selectedSectionId: sectionId }))
            }
          />
        </aside>
      </div>

      <AddSectionModal
        open={isAddSectionOpen}
        onClose={() => setIsAddSectionOpen(false)}
        onSelectType={handleCreateCustomSection}
      />

      <CustomSectionDrawer
        section={editingCustomSection}
        categories={state.categories}
        products={state.popularProducts}
        cities={cities}
        onClose={() => setEditingCustomSection(null)}
        onSave={handleSaveCustomSection}
      />
    </div>
  );
}
