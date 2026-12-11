"use client";

import * as React from "react";
import { X, Info, Loader2, ChevronDown, Calendar } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store";
import { setDrawerOpen, createStoreOverride } from "@/store/slices/store-overrides-slice";
import { fetchStores } from "@/store/slices/stores-slice";
import { fetchCatalogProducts } from "@/store/slices/catalog-slice";
import { ProductImage } from "@/components/catalog/product-image";
import { ActionStatusModal, useActionStatusModal } from "@/components/feedback";
import { AutoHiddenReason } from "@/types/catalog";

export function AddOverrideDrawer() {
  const dispatch = useAppDispatch();
  const actionStatus = useActionStatusModal();
  const { isDrawerOpen, isSubmitting } = useAppSelector((state) => state.storeOverrides);
  const { stores } = useAppSelector((state) => state.stores);
  const { products } = useAppSelector((state) => state.catalog);

  const [overrideType, setOverrideType] = React.useState<"PRICE" | "AVAILABILITY">("PRICE");
  const [selectedStoreIds, setSelectedStoreIds] = React.useState<string[]>([]);
  const [selectedProductId, setSelectedProductId] = React.useState<string>("");
  const [overridePrice, setOverridePrice] = React.useState<string>("");
  const [isAvailable, setIsAvailable] = React.useState<boolean>(false);
  const [autoHiddenReason, setAutoHiddenReason] = React.useState<AutoHiddenReason>("STOCKOUT");
  const [reasonText, setReasonText] = React.useState<string>("Local promo");
  const [endDate, setEndDate] = React.useState<string>("");
  const [isPermanent, setIsPermanent] = React.useState<boolean>(true);

  React.useEffect(() => {
    if (isDrawerOpen) {
      if (stores.length === 0) dispatch(fetchStores());
      if (products.length === 0) dispatch(fetchCatalogProducts());
    }
  }, [isDrawerOpen, dispatch, stores.length, products.length]);

  // Set default product when products load
  React.useEffect(() => {
    if (products.length > 0 && !selectedProductId) {
      setSelectedProductId(products[0].id);
      const base = products[0].basePriceRupees || Math.round(products[0].basePricePaise / 100);
      setOverridePrice(String(Math.max(1, base - 20)));
    }
  }, [products, selectedProductId]);

  // Set initial selected stores (e.g. first two stores)
  React.useEffect(() => {
    if (stores.length > 0 && selectedStoreIds.length === 0) {
      setSelectedStoreIds([stores[0].id]);
    }
  }, [stores, selectedStoreIds.length]);

  const currentProduct = products.find((p) => p.id === selectedProductId) || products[0];
  const baseRupees = currentProduct
    ? currentProduct.basePriceRupees || Math.round(currentProduct.basePricePaise / 100)
    : 230;

  const numericOverridePrice = parseInt(overridePrice.replace(/[^0-9]/g, ""), 10) || baseRupees;
  const priceDelta = numericOverridePrice - baseRupees;

  // Margin calculation (only when a recipe is assigned)
  const costPaise = currentProduct
    ? currentProduct.estimatedCostPaise || currentProduct.margin?.estimatedCostPaise || 0
    : 0;
  const hasRecipe = Boolean(currentProduct?.hasRecipe || currentProduct?.recipeId || costPaise > 0);
  const costRupees = costPaise / 100;
  const marginPercent =
    hasRecipe && numericOverridePrice > 0
      ? (((numericOverridePrice - costRupees) / numericOverridePrice) * 100).toFixed(1)
      : null;

  // Selected store names
  const selectedStores = stores.filter((s) => selectedStoreIds.includes(s.id));
  const storeNamesText =
    selectedStores.map((s) => s.name).join(" and ") || "selected stores";

  const toggleStore = (storeId: string) => {
    if (selectedStoreIds.includes(storeId)) {
      if (selectedStoreIds.length > 1) {
        setSelectedStoreIds(selectedStoreIds.filter((id) => id !== storeId));
      }
    } else {
      setSelectedStoreIds([...selectedStoreIds, storeId]);
    }
  };

  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId);
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      const base = prod.basePriceRupees || Math.round(prod.basePricePaise / 100);
      setOverridePrice(String(Math.max(1, base - 20)));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProduct || selectedStoreIds.length === 0) return;

    try {
      await dispatch(
        createStoreOverride({
          outletIds: selectedStoreIds,
          productId: currentProduct.id,
          overridePricePaise: overrideType === "PRICE" ? numericOverridePrice * 100 : null,
          isAvailable: overrideType === "PRICE" ? true : isAvailable,
          autoHiddenReason: overrideType === "AVAILABILITY" && !isAvailable ? autoHiddenReason : null,
          autoHiddenDetail: reasonText,
          effectiveFrom: new Date().toISOString(),
          effectiveTo: !isPermanent && endDate ? new Date(endDate).toISOString() : null,
        })
      ).unwrap();
      actionStatus.showSuccess({
        title: "Override Created",
        description: `Applied to ${selectedStoreIds.length} ${selectedStoreIds.length === 1 ? "store" : "stores"}.`,
        autoDismissMs: 1800,
      });
    } catch (err) {
      actionStatus.showError(err, {
        title: "Unable to Create Override",
        primaryActionLabel: "Close",
        onPrimaryAction: actionStatus.closeModal,
      });
    }
  };

  return (
    <>
    {isDrawerOpen && (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-[400px] bg-surface h-full shadow-overlay flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200 border-l border-border">
        {/* Top Header (Figma 474:229376) */}
        <div className="p-6 pb-[17px] border-b border-border flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-[20px] leading-[28px] font-extrabold text-text">
              Add override
            </h2>
            <button
              type="button"
              onClick={() => dispatch(setDrawerOpen(false))}
              className="w-8 h-8 flex items-center justify-center rounded-[12px] text-text-secondary hover:bg-background-subtle hover:text-text transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-body-s text-text-secondary">
            Change price or availability for specific stores.
          </p>
        </div>

        {/* Scrollable Form Body (Figma 474:229385) */}
        <form onSubmit={handleSave} className="flex-1 flex flex-col justify-between">
          <div className="p-6 flex flex-col gap-5">
            {/* 1. Override Type Segmented Control (Figma 474:229386) */}
            <div className="flex flex-col gap-2">
              <label className="text-label text-text">Override type</label>
              <div className="h-12 p-1 rounded-[12px] bg-background-subtle grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setOverrideType("PRICE")}
                  className={`h-10 rounded-[12px] text-label transition-all cursor-pointer ${
                    overrideType === "PRICE"
                      ? "bg-surface text-text shadow-raised"
                      : "text-text-secondary hover:text-text"
                  }`}
                >
                  Price
                </button>
                <button
                  type="button"
                  onClick={() => setOverrideType("AVAILABILITY")}
                  className={`h-10 rounded-[12px] text-label transition-all cursor-pointer ${
                    overrideType === "AVAILABILITY"
                      ? "bg-surface text-text shadow-raised"
                      : "text-text-secondary hover:text-text"
                  }`}
                >
                  Availability
                </button>
              </div>
            </div>

            {/* 2. Stores Unified Chip Input (Figma 474:229393 — single-line horizontal scroll + pinned Add store) */}
            <div className="flex flex-col gap-2">
              <label className="text-label text-text">Stores</label>
              <div className="h-[52px] px-3.5 py-2 rounded-[12px] border border-border-strong focus-within:border-[2px] focus-within:border-[#2f5690] bg-surface flex items-center gap-2">
                {selectedStores.length > 0 && (
                  <div
                    onWheel={(e) => {
                      const el = e.currentTarget;
                      if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                        e.preventDefault();
                        el.scrollLeft += e.deltaY;
                      }
                    }}
                    className={
                      stores.some((s) => !selectedStoreIds.includes(s.id))
                        ? "w-[80%] min-w-0 flex flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar"
                        : "w-full min-w-0 flex flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar"
                    }
                  >
                    {selectedStores.map((store) => (
                      <span
                        key={store.id}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-[16px] bg-surface-brand text-label text-text shrink-0 whitespace-nowrap"
                      >
                        <span>{store.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleStore(store.id)}
                          className="ml-0.5 text-text-secondary hover:text-error cursor-pointer"
                          aria-label={`Remove ${store.name}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                {stores.some((s) => !selectedStoreIds.includes(s.id)) && (
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        toggleStore(e.target.value);
                        e.target.value = "";
                      }
                    }}
                    defaultValue=""
                    className={
                      selectedStores.length > 0
                        ? "h-8 w-[20%] shrink-0 bg-transparent text-body-s text-text-muted outline-none cursor-pointer pl-2 border-l border-border truncate"
                        : "h-8 w-full bg-transparent text-body-s text-text-muted outline-none cursor-pointer"
                    }
                  >
                    <option value="" disabled>
                      Add store…
                    </option>
                    {stores
                      .filter((s) => !selectedStoreIds.includes(s.id))
                      .map((store) => (
                        <option key={store.id} value={store.id}>
                          {store.name} ({store.city})
                        </option>
                      ))}
                  </select>
                )}
              </div>
            </div>

            {/* 3. Product Picker with 32px thumbnail (Figma 474:229407) */}
            <div className="flex flex-col gap-2">
              <label className="text-label text-text">Product</label>
              <div className="relative h-12 px-[13px] rounded-[12px] border border-border-strong bg-surface flex items-center gap-3 focus-within:border-primary">
                <div className="relative h-8 w-8 rounded-[8px] overflow-hidden shrink-0 bg-background-subtle border border-border">
                  <ProductImage
                    src={currentProduct?.imageUrl}
                    alt={currentProduct?.name || "Product"}
                    sizes="32px"
                  />
                </div>
                <select
                  value={selectedProductId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="flex-1 min-w-0 bg-transparent text-body text-text appearance-none pr-6 outline-none cursor-pointer"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary" />
              </div>
            </div>

            {/* 4. Type Specific Fields (Figma 474:229416) */}
            {overrideType === "PRICE" ? (
              <div className="flex flex-col gap-2">
                <label className="text-label text-text">Override price</label>
                <div className="h-12 px-[17px] rounded-[12px] border border-border-strong bg-surface flex items-center gap-2 focus-within:border-primary">
                  <span className="text-body text-text-secondary">₹</span>
                  <input
                    type="number"
                    value={overridePrice}
                    onChange={(e) => setOverridePrice(e.target.value)}
                    className="flex-1 min-w-0 bg-transparent text-price-s text-text tnum outline-none"
                  />
                  <span
                    className={`text-caption-bold tnum shrink-0 ${
                      priceDelta < 0
                        ? "text-success"
                        : priceDelta > 0
                        ? "text-warning"
                        : "text-text-muted"
                    }`}
                  >
                    {priceDelta === 0
                      ? "= base"
                      : `${priceDelta > 0 ? `+₹${priceDelta}` : `−₹${Math.abs(priceDelta)}`} vs base`}
                  </span>
                </div>
                <span className="text-caption text-text-secondary">
                  Base ₹{baseRupees} ·{" "}
                  {marginPercent !== null ? (
                    <>margin at ₹{numericOverridePrice}: {marginPercent}%</>
                  ) : (
                    "No recipe assigned"
                  )}
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                  <label className="text-label text-text">Availability status</label>
                  <div className="relative">
                    <select
                      value={isAvailable ? "available" : "hidden"}
                      onChange={(e) => setIsAvailable(e.target.value === "available")}
                      className="w-full h-12 pl-3.5 pr-9 rounded-[12px] border border-border-strong bg-surface text-body text-text appearance-none focus:outline-none focus:border-primary cursor-pointer"
                    >
                      <option value="hidden">Hidden / Sold out</option>
                      <option value="available">Force available</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary" />
                  </div>
                </div>

                {!isAvailable && (
                  <div className="flex flex-col gap-2">
                    <label className="text-label text-text">Reason category</label>
                    <div className="relative">
                      <select
                        value={autoHiddenReason}
                        onChange={(e) => setAutoHiddenReason(e.target.value as AutoHiddenReason)}
                        className="w-full h-12 pl-3.5 pr-9 rounded-[12px] border border-border-strong bg-surface text-body text-text appearance-none focus:outline-none focus:border-primary cursor-pointer"
                      >
                        <option value="STOCKOUT">Ingredient stockout</option>
                        <option value="EQUIPMENT_FAILURE">Equipment failure</option>
                        <option value="MANUAL_STAFF">Staff manual decision</option>
                        <option value="SCHEDULED_OFF">Scheduled maintenance</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 5. Reason & Ends 2-Column Row (Figma 474:229423) */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <label className="text-label text-text">Reason</label>
                <input
                  type="text"
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  placeholder="Local promo"
                  className="w-full h-12 px-[13px] rounded-[12px] border border-border-strong bg-surface text-body-s text-text focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-label text-text">Ends</label>
                  <button
                    type="button"
                    onClick={() => setIsPermanent(!isPermanent)}
                    className="text-caption-bold text-text-brand hover:underline cursor-pointer"
                  >
                    {isPermanent ? "Set date" : "Permanent"}
                  </button>
                </div>
                {isPermanent ? (
                  <button
                    type="button"
                    onClick={() => setIsPermanent(false)}
                    className="w-full h-12 px-[13px] rounded-[12px] border border-border-strong bg-surface flex items-center gap-2 text-body-s text-text-secondary hover:border-primary transition-colors cursor-pointer text-left"
                  >
                    <Calendar className="h-4 w-4 shrink-0 text-text-secondary" />
                    <span className="truncate">Permanent</span>
                  </button>
                ) : (
                  <div className="h-12 px-[13px] rounded-[12px] border border-border-strong bg-surface flex items-center gap-2 focus-within:border-primary">
                    <Calendar className="h-4 w-4 shrink-0 text-text-secondary pointer-events-none" />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full min-w-0 bg-transparent text-body-s text-text outline-none cursor-pointer"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* 6. Info Summary Banner (Figma 474:229440) */}
            <div className="rounded-[16px] bg-info-surface p-3 flex items-start gap-2">
              <Info className="w-5 h-5 text-info shrink-0 mt-0.5" />
              <p className="text-caption text-text">
                {currentProduct?.name || "Product"} will be{" "}
                {overrideType === "PRICE"
                  ? `₹${numericOverridePrice} at ${storeNamesText}`
                  : isAvailable
                  ? `available at ${storeNamesText}`
                  : `hidden at ${storeNamesText}`}{" "}
                on all channels {isPermanent ? "permanently" : `until ${endDate || "scheduled date"}`},{" "}
                then return to {overrideType === "PRICE" ? `₹${baseRupees}` : "normal menu availability"}.
              </p>
            </div>
          </div>

          {/* Footer CTAs (Figma 474:229448) */}
          <div className="px-6 pt-[17px] pb-4 border-t border-border flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => dispatch(setDrawerOpen(false))}
              className="h-12 px-[21.5px] rounded-[12px] border-[1.5px] border-border-input bg-surface text-label-button text-text hover:bg-background-subtle transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 px-5 rounded-[12px] text-label-button bg-primary text-on-primary hover:bg-primary-pressed transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Create override</span>
            </button>
          </div>
        </form>
      </div>
    </div>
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
    </>
  );
}

