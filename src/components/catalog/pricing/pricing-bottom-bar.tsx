"use client";

import * as React from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  discardChanges,
  publishPricingChanges,
} from "@/store/slices/pricing-slice";
import { Loader2 } from "lucide-react";
import { ActionStatusModal, useActionStatusModal } from "@/components/feedback";
import { deriveDynamicCityColumns, formatPricingColumnLabel } from "@/lib/utils/pricing-columns";

export function PricingBottomBar() {
  const dispatch = useAppDispatch();
  const actionStatus = useActionStatusModal();
  const { changedCells, products, cityRules, isSubmitting } = useAppSelector(
    (state) => state.pricing
  );
  const stores = useAppSelector((state) => state.stores.stores);
  const cityColumns = React.useMemo(
    () => deriveDynamicCityColumns(stores, cityRules),
    [stores, cityRules]
  );

  const [isScheduleOpen, setIsScheduleOpen] = React.useState(false);
  const [scheduleDate, setScheduleDate] = React.useState<string>(
    new Date(Date.now() + 86400000 * 5).toISOString().split("T")[0]
  );

  const changes = Object.entries(changedCells);
  const changesCount = changes.length;

  // Build summary string (e.g. "Iced Matcha base ₹270 · Bánh Mì Paneer Mumbai ₹230 · Phin Đen App ₹160")
  const summaryParts = changes.slice(0, 3).map(([key, newPrice]) => {
    const splitIdx = key.indexOf(":");
    const productId = splitIdx >= 0 ? key.slice(0, splitIdx) : key;
    const columnKey = splitIdx >= 0 ? key.slice(splitIdx + 1) : "";
    const product = products.find((p) => p.id === productId);
    const colName = formatPricingColumnLabel(columnKey, cityColumns);
    return `${product?.name || "Product"} ${colName} ₹${newPrice}`;
  });

  const summaryText =
    summaryParts.join(" · ") + (changesCount > 3 ? ` · +${changesCount - 3} more` : "");

  const handlePublish = async () => {
    try {
      await dispatch(publishPricingChanges({ isScheduled: false })).unwrap();
      actionStatus.showSuccess({
        title: "Pricing Published",
        description: `${changesCount} price ${changesCount === 1 ? "change has" : "changes have"} been published across active menus.`,
        autoDismissMs: 2200,
      });
    } catch (err) {
      actionStatus.showError(err, {
        title: "Unable to Publish Pricing",
        primaryActionLabel: "Close",
        onPrimaryAction: actionStatus.closeModal,
      });
    }
  };

  const handleScheduleSubmit = async () => {
    try {
      await dispatch(
        publishPricingChanges({
          isScheduled: true,
          scheduledDate: new Date(scheduleDate).toISOString(),
        })
      ).unwrap();
      setIsScheduleOpen(false);
      actionStatus.showSuccess({
        title: "Pricing Scheduled",
        description: `${changesCount} price ${changesCount === 1 ? "change" : "changes"} scheduled for ${scheduleDate}.`,
        autoDismissMs: 2200,
      });
    } catch (err) {
      setIsScheduleOpen(false);
      actionStatus.showError(err, {
        title: "Unable to Schedule Pricing",
        primaryActionLabel: "Close",
        onPrimaryAction: actionStatus.closeModal,
      });
    }
  };

  return (
    <>
      {changesCount > 0 && (
      <div className="sticky -bottom-5 md:-bottom-6 z-20 -mx-4 md:-mx-5 -mb-5 md:-mb-6 mt-6 bg-surface border-t border-border px-4 sm:px-8 min-h-[72px] py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-floating">
        {/* Left Info: Badge, Count, and Summary (Figma 474:229044) */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-warning-surface text-warning text-caption-bold shrink-0 tnum">
            {changesCount}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-label text-text">
              {changesCount} {changesCount === 1 ? "change" : "changes"}
            </span>
            <span className="text-caption text-text-secondary truncate">
              {summaryText}
            </span>
          </div>
        </div>

        {/* Right Actions (Figma 474:229051) */}
        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={() => dispatch(discardChanges())}
            disabled={isSubmitting}
            className="h-12 px-5 rounded-[12px] text-label-button text-text-secondary hover:text-text hover:bg-background-subtle transition-colors cursor-pointer disabled:opacity-50"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={() => setIsScheduleOpen(true)}
            disabled={isSubmitting}
            className="h-12 px-[21.5px] rounded-[12px] border-[1.5px] border-border-input bg-surface text-label-button text-text hover:bg-background-subtle transition-colors cursor-pointer disabled:opacity-50"
          >
            Schedule
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={isSubmitting}
            className="h-12 px-6 rounded-[12px] bg-primary hover:bg-primary-pressed text-label-button text-on-primary transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Publish</span>
          </button>
        </div>
      </div>
      )}

      {/* Schedule Dialog */}
      {isScheduleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-[16px] bg-surface p-6 shadow-overlay border border-border flex flex-col gap-4">
            <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-text">
              Schedule price update
            </h3>
            <p className="text-body-s text-text-secondary">
              Choose the effective date for these {changesCount} price changes to roll out across menus.
            </p>
            <input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              className="w-full h-12 px-4 rounded-[12px] border border-border-strong bg-surface text-body text-text focus:outline-none focus:border-primary"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsScheduleOpen(false)}
                className="h-10 px-4 rounded-[12px] text-label text-text-secondary hover:text-text hover:bg-background-subtle transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleScheduleSubmit}
                disabled={isSubmitting}
                className="h-10 px-5 rounded-[12px] bg-primary hover:bg-primary-pressed text-label text-on-primary transition-colors cursor-pointer disabled:opacity-50"
              >
                Confirm schedule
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
    </>
  );
}

