"use client";

import { Pagination, usePagination } from "@/components/ui/pagination";
import * as React from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  setActiveTab,
  deleteStoreOverride,
  fetchStoreOverrides,
  OverrideFilterTab,
} from "@/store/slices/store-overrides-slice";
import { ActionStatusModal, useActionStatusModal } from "@/components/feedback";
import { AlertCircle, RefreshCw, Trash2, MoreVertical, Tag, EyeOff, PackageX } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

export function StoreOverridesTable() {
  const dispatch = useAppDispatch();
  const actionStatus = useActionStatusModal();
  const [pendingDelete, setPendingDelete] = React.useState<{ id: string; label: string } | null>(null);
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!openMenuId) return;
    const close = () => setOpenMenuId(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [openMenuId]);
  const { overrides, activeTab, isLoading, error, searchQuery, isSubmitting } =
    useAppSelector((state) => state.storeOverrides);

  // Group and count overrides for tabs
  const now = new Date();

  const counts = React.useMemo(() => {
    let price = 0;
    let availability = 0;
    let expiring = 0;
    let ended = 0;
    let active = 0;

    overrides.forEach((o) => {
      const isEnded = o.effectiveTo && new Date(o.effectiveTo) < now;
      if (isEnded) {
        ended++;
        return;
      }

      active++;
      if (o.overridePricePaise !== null && o.overridePricePaise !== undefined) {
        price++;
      }
      if (!o.isAvailable || o.autoHiddenReason) {
        availability++;
      }
      if (o.effectiveTo) {
        const diffDays =
          (new Date(o.effectiveTo).getTime() - now.getTime()) / (1000 * 3600 * 24);
        if (diffDays >= 0 && diffDays <= 7) {
          expiring++;
        }
      }
    });

    return {
      active,
      price,
      availability,
      expiring,
      ended,
    };
  }, [overrides, now]);

  // Filter overrides based on activeTab and searchQuery
  const filteredOverrides = React.useMemo(() => {
    return overrides.filter((o) => {
      const isEnded = o.effectiveTo && new Date(o.effectiveTo) < now;

      if (activeTab === "ENDED" && !isEnded) return false;
      if (activeTab !== "ENDED" && isEnded) return false;

      if (activeTab === "PRICE" && (o.overridePricePaise === null || o.overridePricePaise === undefined)) {
        return false;
      }
      if (activeTab === "AVAILABILITY" && (o.isAvailable && !o.autoHiddenReason)) {
        return false;
      }
      if (activeTab === "EXPIRING") {
        if (!o.effectiveTo) return false;
        const diffDays =
          (new Date(o.effectiveTo).getTime() - now.getTime()) / (1000 * 3600 * 24);
        if (diffDays < 0 || diffDays > 7) return false;
      }

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesProduct = o.products?.name.toLowerCase().includes(q) || o.products?.sku.toLowerCase().includes(q);
        const matchesStore = o.outlets?.name.toLowerCase().includes(q) || o.outlets?.city.toLowerCase().includes(q);
        const matchesReason = o.autoHiddenDetail?.toLowerCase().includes(q);
        if (!matchesProduct && !matchesStore && !matchesReason) return false;
      }

      return true;
    });
  }, [overrides, activeTab, searchQuery, now]);
  const pager = usePagination(filteredOverrides, 10, "overrides");
  const resetPager = pager.reset;
  React.useEffect(() => {
    resetPager();
  }, [activeTab, searchQuery, resetPager]);

  const handleDelete = (id?: string, label?: string) => {
    if (!id) return;
    setPendingDelete({ id, label: label || "this store override" });
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const { id } = pendingDelete;
    setPendingDelete(null);
    try {
      await dispatch(deleteStoreOverride(id)).unwrap();
      actionStatus.showSuccess({
        title: "Override Ended",
        description: "Store override has been removed.",
        autoDismissMs: 1800,
      });
    } catch (err) {
      actionStatus.showError(err, {
        title: "Unable to End Override",
        primaryActionLabel: "Close",
        onPrimaryAction: actionStatus.closeModal,
      });
    }
  };

  if (isLoading && overrides.length === 0) {
    return (
      <div className="w-full flex flex-col gap-4">
        <div className="flex gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-xl" />
          ))}
        </div>
        <div className="w-full rounded-2xl border border-[#dce2ea] bg-white p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error && overrides.length === 0) {
    return (
      <div className="w-full rounded-2xl border border-[#fee2e2] bg-[#fef2f2] p-8 text-center flex flex-col items-center justify-center gap-3">
        <AlertCircle className="w-8 h-8 text-[#ef4444]" />
        <h3 className="text-base font-bold text-[#991b1b]">Unable to load store overrides</h3>
        <p className="text-xs text-[#b91c1c] max-w-md">{error}</p>
        <button
          onClick={() => dispatch(fetchStoreOverrides())}
          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f2340] text-white text-xs font-bold hover:bg-[#1c3a66] transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const tabs: { label: string; count: number; tab: OverrideFilterTab }[] = [
    { label: "Active", count: counts.active, tab: "ALL" },
    { label: "Price", count: counts.price, tab: "PRICE" },
    { label: "Availability", count: counts.availability, tab: "AVAILABILITY" },
    { label: "Expiring soon", count: counts.expiring, tab: "EXPIRING" },
    { label: "Ended", count: counts.ended, tab: "ENDED" },
  ];

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 1. Filter Chips (Figma 474:229260) */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => {
          const isActive = activeTab === t.tab;
          return (
            <button
              key={t.tab}
              type="button"
              onClick={() => dispatch(setActiveTab(t.tab))}
              className={cn(
                "h-9 px-3 rounded-[18px] text-label transition-colors inline-flex items-center gap-1 cursor-pointer",
                isActive
                  ? "bg-primary text-on-primary"
                  : "bg-surface border border-border text-text hover:bg-background-subtle",
              )}
            >
              <span>{t.label}</span>
              <span
                className={cn(
                  "text-label tnum",
                  isActive ? "text-on-primary/70" : "text-text-muted",
                )}
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. Overrides Table (Figma 474:229196) */}
      <div className="w-full rounded-[16px] border border-border bg-surface overflow-hidden flex flex-col">
        <div className="w-full overflow-x-auto no-scrollbar">
          <table className="w-full min-w-[736px] text-left border-collapse">
            <thead>
              <tr className="h-9 bg-background-subtle border-b border-border text-caption-bold uppercase tracking-[0.04em] text-text-secondary">
                <th className="pl-5 pr-3 min-w-[334px]">Override · scope</th>
                <th className="px-3 w-[116px]">Type</th>
                <th className="px-3 w-[124px]">Set by</th>
                <th className="px-3 w-[136px]">Expires</th>
                <th className="pl-3 pr-5 w-12 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredOverrides.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-body-s text-text-secondary">
                    No store overrides found for this filter.
                  </td>
                </tr>
              ) : (
                pager.pageItems.map((override) => {
                  const isPriceOverride =
                    override.overridePricePaise !== null &&
                    override.overridePricePaise !== undefined;
                  const isUnavailable = !override.isAvailable || override.autoHiddenReason;

                  // Title formatting
                  let title = override.products?.name || "Product override";
                  if (isPriceOverride) {
                    const priceRupees = Math.round(override.overridePricePaise! / 100);
                    title = `${override.products?.name || "Product"} at ₹${priceRupees}`;
                  } else if (isUnavailable) {
                    title = `${override.products?.name || "Product"} unavailable`;
                  }

                  // Scope subtitle
                  const storeName = override.outlets?.name || "Store";
                  const storeCity = override.outlets?.city || override.city || "";
                  const scopeSubtitle = `${storeName}${storeCity ? ` (${storeCity})` : ""} · all channels`;

                  // Reason line
                  const reasonLine = override.autoHiddenDetail
                    ? `Reason: ${override.autoHiddenDetail}`
                    : override.autoHiddenReason
                    ? `Auto · ${override.autoHiddenReason.toLowerCase().replace(/_/g, " ")}`
                    : "Configured by HQ operations";

                  // Type badge
                  let typeBadgeText = "Price";
                  let typeBadgeClass = "bg-info-surface text-info";

                  if (override.autoHiddenReason === "STOCKOUT") {
                    typeBadgeText = "Auto · stock";
                    typeBadgeClass = "bg-warning-surface text-warning";
                  } else if (isUnavailable) {
                    typeBadgeText = "Availability";
                    typeBadgeClass = "bg-error-surface text-error";
                  } else if (isPriceOverride) {
                    typeBadgeText = "Price";
                    typeBadgeClass = "bg-info-surface text-info";
                  }

                  // Expiry (2-line stack matching Figma 474:273497)
                  let expiryTitle = "No end";
                  let expirySubtitle = "Permanent";
                  if (override.effectiveTo) {
                    const exp = new Date(override.effectiveTo);
                    const diffDays = Math.ceil(
                      (exp.getTime() - now.getTime()) / (1000 * 3600 * 24)
                    );
                    const formatted = exp.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                    });
                    expiryTitle = diffDays > 0 ? formatted : `Ended ${formatted}`;
                    expirySubtitle =
                      diffDays > 0
                        ? `in ${diffDays} ${diffDays === 1 ? "day" : "days"}`
                        : "Expired";
                  }

                  const updatedLabel = override.updatedAt
                    ? new Date(override.updatedAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                      })
                    : "Today";

                  const IconComponent =
                    override.autoHiddenReason === "STOCKOUT"
                      ? PackageX
                      : isUnavailable
                      ? EyeOff
                      : Tag;

                  const iconTileClass =
                    override.autoHiddenReason === "STOCKOUT"
                      ? "bg-warning-surface text-warning"
                      : isUnavailable
                      ? "bg-error-surface text-error"
                      : "bg-info-surface text-info";

                  return (
                    <tr
                      key={override.id || `${override.outletId}:${override.productId}`}
                      className="h-[80px] hover:bg-background-subtle/50 transition-colors"
                    >
                      {/* Override · scope (Figma 474:229283) */}
                      <td className="pl-5 pr-3 py-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "h-10 w-10 rounded-[8px] shrink-0 flex items-center justify-center",
                              iconTileClass,
                            )}
                          >
                            <IconComponent className="h-5 w-5" />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-label text-text truncate">
                              {title}
                            </span>
                            <span className="text-caption text-text truncate">
                              {scopeSubtitle}
                            </span>
                            <span className="text-caption text-text-secondary truncate">
                              {reasonLine}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Type Badge (Figma 474:229296) */}
                      <td className="px-3 py-3 w-[96px]">
                        <span
                          className={cn(
                            "inline-flex items-center h-6 px-2 rounded-[12px] text-caption-bold whitespace-nowrap",
                            typeBadgeClass,
                          )}
                        >
                          {typeBadgeText}
                        </span>
                      </td>

                      {/* Set by (Figma 474:273494) */}
                      <td className="px-3 py-3 w-[96px]">
                        <div className="flex flex-col">
                          <span className="text-body-s text-text whitespace-nowrap">HQ Operations</span>
                          <span className="text-caption text-text-secondary whitespace-nowrap">{updatedLabel}</span>
                        </div>
                      </td>

                      {/* Expires (Figma 474:273497) */}
                      <td className="px-3 py-3 w-[96px]">
                        <div className="flex flex-col">
                          <span className="text-body-s text-text whitespace-nowrap">{expiryTitle}</span>
                          <span className="text-caption text-text-secondary whitespace-nowrap">{expirySubtitle}</span>
                        </div>
                      </td>

                      {/* Actions (3-dot menu with Delete) */}
                      <td className="pl-3 pr-5 py-3 text-right relative">
                        {(() => {
                          const rowKey = override.id || `${override.outletId}:${override.productId}`;
                          const isMenuOpen = openMenuId === rowKey;
                          return (
                            <div
                              className="relative inline-block text-left"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => setOpenMenuId(isMenuOpen ? null : rowKey)}
                                disabled={isSubmitting}
                                aria-label="Override actions"
                                aria-expanded={isMenuOpen}
                                className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] text-text-muted hover:text-text hover:bg-background-subtle transition-colors cursor-pointer"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                              {isMenuOpen && (
                                <div className="absolute right-0 top-full mt-1 w-36 rounded-[12px] border border-border bg-surface py-1 shadow-floating z-30">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      handleDelete(override.id, title);
                                    }}
                                    disabled={isSubmitting}
                                    className="w-full px-3 py-2 text-left text-body-s text-error hover:bg-error-surface inline-flex items-center gap-2 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {filteredOverrides.length > 0 && <Pagination {...pager.paginationProps} />}
      </div>

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-[16px] bg-surface p-6 shadow-overlay border border-border flex flex-col gap-4">
            <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-text">
              End store override?
            </h3>
            <p className="text-body-s text-text-secondary">
              Remove &ldquo;{pendingDelete.label}&rdquo; and restore default menu settings for this store.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="h-10 px-4 rounded-[12px] text-label text-text-secondary hover:bg-background-subtle transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isSubmitting}
                className="h-10 px-4 rounded-[12px] bg-error text-label text-on-primary hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                End override
              </button>
            </div>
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
    </div>
  );
}

