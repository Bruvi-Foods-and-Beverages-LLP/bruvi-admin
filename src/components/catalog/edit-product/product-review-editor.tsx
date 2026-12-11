"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, Clock, Loader2, Store, TrendingUp } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchProductById, updateProduct } from "@/store/slices/catalog-slice";
import { fetchModifierGroups } from "@/store/slices/modifier-groups-slice";
import { fetchStores } from "@/store/slices/stores-slice";
import { CatalogApi } from "@/lib/api/catalog";
import { TAX_CLASSES } from "@/lib/catalog/product-form";
import { ProductImage } from "@/components/catalog/product-image";
import { ProductCustomisationModal } from "@/components/catalog/detail/product-customisation-modal";
import { FormField, FormInput, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { Skeleton } from "@/components/ui/skeleton";
import { ActionStatusModal, useActionStatusModal } from "@/components/feedback";
import { cn } from "@/lib/utils/cn";
import type { CityPriceRule, ProductDetail, ProductModifierBinding } from "@/types/catalog";

interface ProductVersionRecord {
  version: number;
  status: "LIVE" | "SCHEDULED" | "DRAFT" | "SUPERSEDED";
  basePricePaise: number;
  taxRatePercent: number;
  hsnCode?: string | null;
  note?: string | null;
  scheduledFor?: string | null;
  publishedAt?: string | null;
  updatedBy?: string;
  createdAt?: string;
}

interface ProductReviewEditorProps {
  productId: string;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatScheduleLabel(localValue: string): string {
  const d = new Date(localValue);
  if (Number.isNaN(d.getTime())) return "scheduled time";
  const datePart = d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const timePart = d
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
    .toLowerCase();
  return `${datePart}, ${timePart}`;
}

function formatDefaultScheduleLocal(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setHours(6, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ProductReviewEditor({ productId }: ProductReviewEditorProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const actionStatus = useActionStatusModal();

  const { selectedProduct, isLoading } = useAppSelector((s) => s.catalog);
  const { stores } = useAppSelector((s) => s.stores);
  const modifierGroups = useAppSelector((s) => s.modifierGroups.groups);

  const [cityRules, setCityRules] = React.useState<CityPriceRule[]>([]);
  const [bindings, setBindings] = React.useState<ProductModifierBinding[]>([]);
  const [managingCustomisation, setManagingCustomisation] = React.useState(false);
  const [reloadBindings, setReloadBindings] = React.useState(0);
  const [hasLoaded, setHasLoaded] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  // Editable pricing & version state
  const [priceRupees, setPriceRupees] = React.useState("");
  const [taxClass, setTaxClass] = React.useState("5:2101");
  const [whenMode, setWhenMode] = React.useState<"NOW" | "SCHEDULE">("NOW");
  const [scheduledLocal, setScheduledLocal] = React.useState(formatDefaultScheduleLocal);
  const [versionNote, setVersionNote] = React.useState("");
  const [isSaving, setIsSaving] = React.useState(false);
  const [hydratedId, setHydratedId] = React.useState<string | null>(null);
  const [customisationChanged, setCustomisationChanged] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    Promise.all([
      dispatch(fetchProductById(productId)).unwrap(),
      dispatch(fetchStores()).unwrap().catch(() => []),
      CatalogApi.getCityPriceRules().catch(() => []),
    ])
      .then(([, , rules]) => {
        if (!alive) return;
        setCityRules(Array.isArray(rules) ? rules : []);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (!alive) return;
        setLoadError(err instanceof Error ? err.message : "Failed to load product");
      })
      .finally(() => {
        if (alive) setHasLoaded(true);
      });

    return () => {
      alive = false;
    };
  }, [dispatch, productId]);

  React.useEffect(() => {
    if (modifierGroups.length === 0) void dispatch(fetchModifierGroups());
  }, [dispatch, modifierGroups.length]);

  React.useEffect(() => {
    let alive = true;
    CatalogApi.getProductModifierBindings(productId)
      .then((rows) => {
        if (alive && Array.isArray(rows)) setBindings(rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [productId, reloadBindings]);

  const product: ProductDetail | null =
    selectedProduct && selectedProduct.id === productId
      ? (selectedProduct as ProductDetail)
      : null;

  // Hydrate initial editable values once product arrives
  if (product && product.id !== hydratedId) {
    setHydratedId(product.id);
    const meta = (product.metadata || {}) as Record<string, unknown>;
    const draft = meta.draftVersion as ProductVersionRecord | null | undefined;
    const scheduled = meta.scheduledVersion as ProductVersionRecord | null | undefined;

    const seedPricePaise = draft?.basePricePaise ?? scheduled?.basePricePaise ?? product.basePricePaise;
    const seedTaxRate = draft?.taxRatePercent ?? scheduled?.taxRatePercent ?? product.taxRatePercent ?? 5;
    const seedHsn = draft?.hsnCode ?? scheduled?.hsnCode ?? product.hsnCode ?? "2101";
    const matchedTax =
      TAX_CLASSES.find((t) => Number(t.taxRatePercent) === Number(seedTaxRate) && t.hsnCode === seedHsn) ??
      TAX_CLASSES.find((t) => Number(t.taxRatePercent) === Number(seedTaxRate)) ??
      TAX_CLASSES[0];

    setPriceRupees(String(Math.round(seedPricePaise / 100)));
    setTaxClass(matchedTax.value);
    if (scheduled?.scheduledFor || product.scheduledPriceDate) {
      setWhenMode("SCHEDULE");
      const iso = scheduled?.scheduledFor || product.scheduledPriceDate;
      if (iso) {
        const d = new Date(iso);
        if (!Number.isNaN(d.getTime())) {
          const pad = (n: number) => String(n).padStart(2, "0");
          setScheduledLocal(
            `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`,
          );
        }
      }
    }
    if (draft?.note || scheduled?.note) {
      setVersionNote((draft?.note || scheduled?.note) ?? "");
    }
  }

  if (!hasLoaded || (isLoading && !product)) {
    return (
      <div className="w-full flex flex-col gap-6 pb-12">
        <Skeleton className="h-20 w-full rounded-[16px]" />
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6">
          <div className="flex flex-col gap-5">
            <Skeleton className="h-[238px] w-full rounded-[16px]" />
            <Skeleton className="h-[256px] w-full rounded-[16px]" />
            <Skeleton className="h-12 w-full rounded-[16px]" />
            <Skeleton className="h-12 w-full rounded-[16px]" />
          </div>
          <Skeleton className="h-[588px] w-full rounded-[16px]" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="w-full py-12 flex flex-col items-start gap-3">
        <h1 className="text-display-s text-text">Product not found</h1>
        <p className="text-body-s text-text-muted">{loadError || "Could not load this product."}</p>
        <Link
          href="/catalog"
          className="h-9 px-4 rounded-[12px] border border-border-input bg-surface text-label text-text inline-flex items-center"
        >
          Back to products
        </Link>
      </div>
    );
  }

  const meta = (product.metadata || {}) as Record<string, unknown>;
  const liveVersion = typeof meta.version === "number" && meta.version >= 1 ? meta.version : 1;
  const nextVersion = liveVersion + 1;
  const liveSince = formatShortDate(
    (typeof meta.versionLiveSince === "string" && meta.versionLiveSince) || product.updatedAt || product.createdAt,
  );
  const versions = Array.isArray(meta.versions) ? (meta.versions as ProductVersionRecord[]) : [];

  const livePricePaise = product.basePricePaise;
  const livePriceRupees = Math.round(livePricePaise / 100);
  const parsedPriceRupees = Number(priceRupees);
  const newPriceRupees = Number.isFinite(parsedPriceRupees) && parsedPriceRupees >= 0 ? parsedPriceRupees : livePriceRupees;
  const newPricePaise = Math.round(newPriceRupees * 100);

  const selectedTax = TAX_CLASSES.find((t) => t.value === taxClass) ?? TAX_CLASSES[0];
  const priceChanged = newPricePaise !== livePricePaise;
  const taxChanged =
    Number(selectedTax.taxRatePercent) !== Number(product.taxRatePercent ?? 5) ||
    selectedTax.hsnCode !== (product.hsnCode || "2101");
  const changedCount = (priceChanged ? 1 : 0) + (taxChanged ? 1 : 0);

  const priceDiffRupees = newPriceRupees - livePriceRupees;
  const pricePct =
    livePriceRupees > 0 ? ((priceDiffRupees / livePriceRupees) * 100).toFixed(1) : "0.0";

  // Margin calculation from real recipe cost
  const costPaise = product.estimatedCostPaise || 0;
  const costRupees = (costPaise / 100).toFixed(2);
  const oldMargin =
    livePricePaise > 0 ? (((livePricePaise - costPaise) / livePricePaise) * 100).toFixed(1) : "0.0";
  const newMargin =
    newPricePaise > 0 ? (((newPricePaise - costPaise) / newPricePaise) * 100).toFixed(1) : "0.0";

  // Effective price by city list (from real cityPriceRules + stores carrying this product)
  const productStoreIds = new Set(product.storeIds ?? []);
  const productStores = stores.filter((s) => productStoreIds.has(s.id));
  const cityStoreCount = new Map<string, number>();
  for (const s of productStores) {
    const cname = s.cityName || s.city || "Other";
    cityStoreCount.set(cname, (cityStoreCount.get(cname) ?? 0) + 1);
  }

  const priceListRows = cityRules
    .filter((r) => r.isActive)
    .map((rule) => {
      const cname = rule.cities?.name || rule.name || "City";
      const deltaRupees = Math.round((rule.deltaPricePaise || 0) / 100);
      const pctMod = Number(rule.percentageModifier || 0);
      const applyRule = (baseRs: number) =>
        Math.round(baseRs * (1 + pctMod / 100) + deltaRupees);

      const ruleDesc =
        deltaRupees === 0 && pctMod === 0
          ? `${cname} · inherits base`
          : `${cname} · base ${deltaRupees >= 0 ? `+₹${deltaRupees}` : `-₹${Math.abs(deltaRupees)}`}`;

      return {
        id: rule.id,
        label: ruleDesc,
        storeCount: cityStoreCount.get(cname) ?? 0,
        nowRupees: applyRule(livePriceRupees),
        afterRupees: applyRule(newPriceRupees),
      };
    });

  if (priceListRows.length === 0) {
    priceListRows.push({
      id: "base",
      label: "Base menu · all stores",
      storeCount: productStores.length || (product.storeIds?.length ?? 0),
      nowRupees: livePriceRupees,
      afterRupees: newPriceRupees,
    });
  }

  const storeOverridesCount = product.overrides?.length ?? 0;
  const affectedStoreCount = product.storeIds?.length ?? 0;

  // Product display summary
  const menuMeta = (meta.menuDisplay || {}) as Record<string, unknown>;
  const displaySummary = [
    product.imageUrl ? "Photo set" : "No photo",
    product.isVegetarian ? "Veg" : "Non-veg",
    typeof menuMeta.kicker === "string" && menuMeta.kicker ? menuMeta.kicker : null,
    `${affectedStoreCount} stores`,
  ]
    .filter(Boolean)
    .join(" · ");

  // Customisation summary
  const customisationSummary =
    bindings.length === 0
      ? "No customisation groups assigned yet"
      : bindings
          .map((b) => {
            const def = b.options.find((o) => o.id === b.defaultModifierId || o.isDefault);
            return def ? `${b.name}: ${def.name}` : b.name;
          })
          .join(" · ");

  const handleSaveVersion = async (mode: "NOW" | "SCHEDULE" | "DRAFT") => {
    if (newPricePaise < 0 || !Number.isFinite(newPricePaise)) return;
    setIsSaving(true);

    const scheduledIso =
      mode === "SCHEDULE" ? new Date(scheduledLocal).toISOString() : null;

    actionStatus.showLoading(
      mode === "NOW"
        ? `Publishing v${nextVersion}...`
        : mode === "SCHEDULE"
          ? `Scheduling v${nextVersion}...`
          : `Saving v${nextVersion} draft...`,
      `Updating ${product.name}...`,
    );

    try {
      await CatalogApi.publishProductVersion(product.id, {
        mode,
        basePricePaise: newPricePaise,
        taxRatePercent: selectedTax.taxRatePercent,
        hsnCode: selectedTax.hsnCode,
        scheduledFor: scheduledIso,
        versionNote: versionNote.trim() || null,
      });

      await dispatch(fetchProductById(product.id)).unwrap();
      setHydratedId(null);

      actionStatus.showSuccess({
        title:
          mode === "NOW"
            ? `Version v${nextVersion} Published`
            : mode === "SCHEDULE"
              ? `Version v${nextVersion} Scheduled`
              : `Draft v${nextVersion} Saved`,
        description:
          mode === "NOW"
            ? `${product.name} is now live at ₹${newPriceRupees}.`
            : mode === "SCHEDULE"
              ? `Scheduled to go live on ${formatShortDate(scheduledIso)} at ₹${newPriceRupees}.`
              : `Draft v${nextVersion} saved without changing the live menu.`,
        primaryActionLabel: "View product",
        onPrimaryAction: () => {
          actionStatus.closeModal();
          router.push(`/catalog/${product.id}`);
        },
        secondaryActionLabel: "Stay here",
        onSecondaryAction: actionStatus.closeModal,
      });
    } catch (err) {
      actionStatus.showError(err, {
        title: "Unable to Save Version",
        primaryActionLabel: "Close",
        onPrimaryAction: actionStatus.closeModal,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between">
      <div className="w-full flex-1 pb-8 flex flex-col gap-6">
        {/* Header (no top tabs) */}
        <div className="flex flex-col gap-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-s text-text-muted">
            <Link href="/catalog" className="hover:text-text hover:underline">
              Catalog
            </Link>
            <span>/</span>
            <Link href="/catalog" className="hover:text-text hover:underline">
              Products
            </Link>
            <span>/</span>
            <Link href={`/catalog/${product.id}`} className="text-text hover:underline truncate max-w-[260px]">
              {product.name}
            </Link>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s text-text">Edit {product.name}</h1>
            {product.status === "DRAFT" && (
              <span className="h-6 px-2.5 rounded-[12px] inline-flex items-center gap-1.5 text-[12px] leading-4 font-bold bg-[#ebeff4] text-[#55647a]">
                <span className="h-2 w-2 rounded-full bg-[#55647a]" />
                <span>Draft</span>
              </span>
            )}
          </div>
          {product.status === "DRAFT" && (
            <div className="mt-2 w-full rounded-[12px] border border-[#DCE2EA] bg-[#F5F7FA] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-[13px] leading-5 text-[#3F4B5E]">
                <strong className="text-[#0F2340]">Draft product:</strong> Publish this product to make it live on your allowed channels and stores.
              </span>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  href={`/catalog/${product.id}/edit/details?returnTo=${encodeURIComponent(`/catalog/${product.id}/edit`)}`}
                  className="text-[13px] font-bold text-[#0F2340] hover:underline"
                >
                  Edit full details
                </Link>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={async () => {
                    setIsSaving(true);
                    actionStatus.showLoading("Publishing product...", `Publishing ${product.name}...`);
                    try {
                      await dispatch(updateProduct({ id: product.id, payload: { status: "ACTIVE" } })).unwrap();
                      actionStatus.showSuccess({
                        title: "Product Published",
                        description: `${product.name} is now live on the allowed stores and channels.`,
                        primaryActionLabel: "View product",
                        onPrimaryAction: () => {
                          actionStatus.closeModal();
                          router.push(`/catalog/${product.id}`);
                        },
                        secondaryActionLabel: "Stay here",
                        onSecondaryAction: actionStatus.closeModal,
                      });
                    } catch (err) {
                      actionStatus.showError(err, {
                        title: "Unable to Publish Product",
                        primaryActionLabel: "Close",
                        onPrimaryAction: actionStatus.closeModal,
                      });
                    } finally {
                      setIsSaving(false);
                    }
                  }}
                  className="h-8 px-3 rounded-[10px] bg-[#1C3A66] hover:bg-[#0F2340] text-white text-[13px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  Publish product
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Two-column layout (Figma 474:227687: 712px + 400px) */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 items-start">
          {/* Left Column */}
          <div className="min-w-0 flex flex-col gap-5">
            {/* 1. Product Price & Tax Card (Figma 474:227743) */}
            <div className="rounded-[16px] border border-border bg-surface p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative h-16 w-16 rounded-[12px] border border-border bg-background-subtle overflow-hidden shrink-0">
                  <ProductImage src={product.imageUrl} alt={product.name} sizes="64px" />
                </div>

                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-text truncate">
                    {product.name}
                  </h2>
                  <p className="text-body-s text-text-secondary truncate">
                    {product.sku} · {product.category?.name || "Menu"} · v{liveVersion} live since {liveSince} · {changedCount} field{changedCount === 1 ? "" : "s"} changed
                  </p>
                </div>

                <span className="inline-flex items-center h-6 px-2 rounded-[12px] bg-warning-surface text-warning text-caption-bold shrink-0">
                  Editing · v{nextVersion} draft
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  label="Base price"
                  htmlFor="edit-base-price"
                  counter={
                    <span
                      className={cn(
                        "inline-flex items-center h-5 px-2 rounded-[4px] text-caption-bold",
                        priceChanged
                          ? "bg-warning-surface text-warning"
                          : "bg-background-subtle text-text-muted",
                      )}
                    >
                      {priceChanged ? "Changed" : "Unchanged"}
                    </span>
                  }
                  hint={
                    priceChanged
                      ? `${priceDiffRupees >= 0 ? `+₹${priceDiffRupees}` : `-₹${Math.abs(priceDiffRupees)}`} (${Number(pricePct) >= 0 ? `+${pricePct}%` : `${pricePct}%`}) · tax inclusive`
                      : `No change from ₹${livePriceRupees} · tax inclusive`
                  }
                >
                  <FormInput
                    id="edit-base-price"
                    type="number"
                    min={0}
                    step="1"
                    prefix="₹"
                    value={priceRupees}
                    onChange={(e) => setPriceRupees(e.target.value)}
                    className="h-[52px] text-price-s text-text tnum"
                    suffix={
                      priceChanged ? (
                        <span className="text-body-s text-text-muted line-through tnum">
                          ₹{livePriceRupees}
                        </span>
                      ) : undefined
                    }
                  />
                </FormField>

                <FormField
                  label="Tax class"
                  htmlFor="edit-tax-class"
                  hint={taxChanged ? "Changed" : "Unchanged"}
                >
                  <FormSelect
                    id="edit-tax-class"
                    value={taxClass}
                    onChange={(e) => setTaxClass(e.target.value)}
                    className="h-[52px]"
                  >
                    {TAX_CLASSES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </FormSelect>
                </FormField>
              </div>
            </div>

            {/* 2. Effective Price by List (Figma 474:227771) */}
            <div className="rounded-[16px] border border-border bg-surface overflow-hidden">
              <div className="px-5 py-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-text">
                    Effective price by list
                  </h2>
                  <p className="text-body-s text-text-secondary">
                    What customers will pay after this change
                  </p>
                </div>
                <Link
                  href="/catalog/pricing"
                  className="text-label text-text-brand hover:underline shrink-0"
                >
                  Open pricing →
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="h-9 bg-background-subtle border-y border-border text-caption-bold uppercase tracking-[0.04em] text-text-secondary whitespace-nowrap">
                      <th className="pl-5 pr-4 text-left">Price list</th>
                      <th className="px-2 w-[96px] text-left">Stores</th>
                      <th className="px-2 w-[96px] text-right">Now</th>
                      <th className="pl-2 pr-5 w-[124px] text-right">
                        {whenMode === "SCHEDULE"
                          ? `From ${formatShortDate(new Date(scheduledLocal).toISOString())}`
                          : "After publish"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {priceListRows.map((row) => {
                      const hasRowDelta = row.afterRupees !== row.nowRupees;
                      return (
                        <tr
                          key={row.id}
                          className="h-12 border-b border-border last:border-b-0"
                        >
                          <td className="pl-5 pr-4 text-label text-text">
                            {row.label}
                          </td>
                          <td className="px-2 w-[96px] text-body-s text-text-secondary text-left tnum">
                            {row.storeCount}
                          </td>
                          <td className="px-2 w-[96px] text-price-xs text-text-muted text-right tnum">
                            ₹{row.nowRupees}
                          </td>
                          <td className="pl-2 pr-5 w-[124px] text-right">
                            {hasRowDelta ? (
                              <span className="inline-flex h-6 items-center px-2 rounded-[4px] bg-warning-surface text-price-xs text-text tnum">
                                ₹{row.afterRupees}
                              </span>
                            ) : (
                              <span className="text-price-xs text-text tnum">
                                ₹{row.afterRupees}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3. Customisation compact row (Figma 474:227804) */}
            <div className="h-12 rounded-[16px] border border-border bg-surface px-5 flex items-center gap-3">
              <span className="text-label text-text shrink-0">
                Customisation · {customisationChanged ? "changed" : "unchanged"}
              </span>
              <span className="text-caption text-text-secondary truncate flex-1">
                {customisationSummary}
              </span>
              <button
                type="button"
                onClick={() => setManagingCustomisation(true)}
                className="text-label text-text-brand hover:underline shrink-0 cursor-pointer"
              >
                Edit →
              </button>
            </div>

            {/* 4. Product Display compact row (navigates to full create-style details editor) */}
            <div className="h-12 rounded-[16px] border border-border bg-surface px-5 flex items-center gap-3">
              <span className="text-label text-text shrink-0">
                Product display · unchanged
              </span>
              <span className="text-caption text-text-secondary truncate flex-1">
                {displaySummary}
              </span>
              <Link
                href={`/catalog/${product.id}/edit/details`}
                className="text-label text-text-brand hover:underline shrink-0"
              >
                Edit →
              </Link>
            </div>
          </div>

          {/* Right Column: Review Change Sidebar (Figma 474:227808) */}
          <div className="w-full flex flex-col gap-5">
            <div className="rounded-[16px] border border-border bg-surface p-5 flex flex-col gap-5">
              <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-text">
                Review change
              </h2>

              {/* Price Delta Banner (Figma 474:227810) */}
              <div className="rounded-[12px] bg-warning-surface p-4 flex items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-caption-bold text-warning">Base price</span>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-[20px] leading-7 font-extrabold text-text-muted tnum">
                      ₹{livePriceRupees}
                    </span>
                    <ArrowRight className="h-5 w-5 text-text-muted shrink-0" />
                    <span className="font-display text-[32px] leading-[38px] font-extrabold text-text tnum">
                      ₹{newPriceRupees}
                    </span>
                  </div>
                </div>
                <span className="text-label text-text tnum shrink-0">
                  {Number(pricePct) >= 0 ? `+${pricePct}%` : `${pricePct}%`}
                </span>
              </div>

              {/* Impact Rows (Figma 474:227821) */}
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <Store className="h-5 w-5 text-text-secondary mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-label text-text">
                      Affects {affectedStoreCount} store{affectedStoreCount === 1 ? "" : "s"}
                    </div>
                    <p className="text-caption text-text-secondary">
                      {storeOverridesCount > 0
                        ? `${storeOverridesCount} store override${storeOverridesCount === 1 ? "" : "s"} stay active`
                        : "Applies uniformly across all assigned stores"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <TrendingUp className="h-5 w-5 text-text-secondary mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-label text-text tnum">
                      {costPaise > 0
                        ? `Margin ${oldMargin}% → ${newMargin}%`
                        : "Recipe cost not linked yet"}
                    </div>
                    <p className="text-caption text-text-secondary tnum">
                      {costPaise > 0
                        ? `Recipe cost ₹${costRupees}`
                        : "Link a recipe to track live gross margin"}
                    </p>
                  </div>
                </div>
              </div>

              {/* When (Figma 474:227838) */}
              <FormField label="When">
                <div className="flex h-12 items-center gap-1 rounded-[12px] bg-background-subtle p-1">
                  <button
                    type="button"
                    onClick={() => setWhenMode("NOW")}
                    className={cn(
                      "h-10 flex-1 rounded-[12px] text-label transition-all cursor-pointer",
                      whenMode === "NOW"
                        ? "bg-surface text-text shadow-raised font-bold"
                        : "text-text-secondary hover:text-text font-bold",
                    )}
                  >
                    Publish now
                  </button>
                  <button
                    type="button"
                    onClick={() => setWhenMode("SCHEDULE")}
                    className={cn(
                      "h-10 flex-1 rounded-[12px] text-label transition-all cursor-pointer",
                      whenMode === "SCHEDULE"
                        ? "bg-surface text-text shadow-raised font-bold"
                        : "text-text-secondary hover:text-text font-bold",
                    )}
                  >
                    Schedule
                  </button>
                </div>

                {whenMode === "SCHEDULE" && (
                  <div className="mt-2 h-[52px] rounded-[12px] border border-border-strong bg-surface px-4 flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-text-secondary shrink-0 pointer-events-none" />
                    <input
                      type="datetime-local"
                      value={scheduledLocal}
                      onChange={(e) => setScheduledLocal(e.target.value)}
                      className="w-full bg-transparent text-body-s font-bold text-text outline-none cursor-pointer"
                    />
                  </div>
                )}
              </FormField>

              {/* Version Note (Figma 474:227852) */}
              <FormField label="Version note" htmlFor="version-note">
                <FormTextarea
                  id="version-note"
                  rows={3}
                  value={versionNote}
                  onChange={(e) => setVersionNote(e.target.value)}
                  placeholder="Explain the reason for this update..."
                />
              </FormField>
            </div>

            {/* Version History Card */}
            {versions.length > 0 && (
              <div className="rounded-[16px] border border-border bg-surface p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-label text-text">Version history</h3>
                  <span className="text-caption text-text-muted tnum">
                    {versions.length} version{versions.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="flex flex-col divide-y divide-border">
                  {versions.slice(0, 5).map((v) => (
                    <div key={`${v.version}-${v.createdAt}`} className="py-2.5 first:pt-0 last:pb-0 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-label text-text tnum">v{v.version}</span>
                          <span
                            className={cn(
                              "inline-flex items-center h-5 px-2 rounded-[4px] text-caption-bold",
                              v.status === "LIVE"
                                ? "bg-success-surface text-success"
                                : v.status === "SCHEDULED"
                                  ? "bg-info-surface text-info"
                                  : "bg-warning-surface text-warning",
                            )}
                          >
                            {v.status === "LIVE"
                              ? "Live"
                              : v.status === "SCHEDULED"
                                ? "Scheduled"
                                : "Draft"}
                          </span>
                        </div>
                        <span className="text-label text-text tnum">
                          ₹{Math.round((v.basePricePaise || 0) / 100)}
                        </span>
                      </div>
                      {v.note && <p className="text-caption text-text-secondary">{v.note}</p>}
                      <div className="flex items-center gap-1.5 text-caption text-text-muted">
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          {v.status === "SCHEDULED" && v.scheduledFor
                            ? `Scheduled ${formatShortDate(v.scheduledFor)}`
                            : formatShortDate(v.publishedAt || v.createdAt)}
                          {v.updatedBy ? ` · ${v.updatedBy}` : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Action Bar (Figma 474:227856) */}
      <div className="sticky -bottom-5 md:-bottom-6 z-20 -mx-4 md:-mx-5 -mb-5 md:-mb-6 mt-8 bg-surface border-t border-border px-4 sm:px-8 min-h-[72px] py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-floating">
        <div className="flex items-center gap-2 min-w-0 flex-wrap" role="status" aria-live="polite">
          <span
            className={cn(
              "h-2 w-2 rounded-full shrink-0",
              changedCount > 0 ? "bg-warning" : "bg-success",
            )}
          />
          <span className="text-label text-text">
            {changedCount} unsaved change{changedCount === 1 ? "" : "s"}
          </span>
          <span className="text-body-s text-text-secondary">
            · {whenMode === "SCHEDULE"
              ? `goes live ${formatScheduleLabel(scheduledLocal)} across ${affectedStoreCount} stores`
              : `publishes immediately across ${affectedStoreCount} stores`}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={() => router.push(`/catalog/${product.id}`)}
            disabled={isSaving}
            className="h-12 px-[21.5px] rounded-[12px] border-[1.5px] border-border-input bg-surface text-label-button text-text hover:bg-background-subtle transition-colors cursor-pointer disabled:opacity-50"
          >
            Discard
          </button>

          <button
            type="button"
            onClick={() => handleSaveVersion("DRAFT")}
            disabled={isSaving}
            className="h-12 px-[21.5px] rounded-[12px] border-[1.5px] border-border-input bg-surface text-label-button text-text hover:bg-background-subtle transition-colors cursor-pointer disabled:opacity-50"
          >
            Save draft
          </button>

          <button
            type="button"
            onClick={() => handleSaveVersion(whenMode)}
            disabled={isSaving}
            className="h-12 px-6 rounded-[12px] bg-primary hover:bg-primary-pressed text-label-button text-on-primary transition-colors cursor-pointer inline-flex items-center gap-2 disabled:opacity-70"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Saving…</span>
              </>
            ) : (
              <>
                <Clock className="h-5 w-5" />
                <span>
                  {whenMode === "SCHEDULE" ? "Schedule change" : "Publish change"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Product Customisation Modal (reused from Product Detail) */}
      {managingCustomisation && (
        <ProductCustomisationModal
          productId={product.id}
          productName={product.name}
          bindings={bindings}
          groups={modifierGroups}
          onClose={() => setManagingCustomisation(false)}
          onSaved={(next) => {
            setBindings(next);
            setCustomisationChanged(true);
            setManagingCustomisation(false);
            setReloadBindings((n) => n + 1);
          }}
        />
      )}

      <ActionStatusModal
        isOpen={actionStatus.state.isOpen}
        status={actionStatus.state.status}
        title={actionStatus.state.title}
        description={actionStatus.state.description}
        primaryActionLabel={actionStatus.state.primaryActionLabel}
        onPrimaryAction={actionStatus.state.onPrimaryAction}
        secondaryActionLabel={actionStatus.state.secondaryActionLabel}
        onSecondaryAction={actionStatus.state.onSecondaryAction}
        onClose={actionStatus.closeModal}
        autoDismissMs={actionStatus.state.autoDismissMs}
      />
    </div>
  );
}
