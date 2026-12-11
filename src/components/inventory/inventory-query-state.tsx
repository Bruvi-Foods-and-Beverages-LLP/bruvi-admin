import * as React from "react";
import Link from "next/link";
import { BruviIcon, type BruviIconName } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InventoryModuleHeader, InventoryTabBar } from "./inventory-header-and-tabs";
import type { InventorySectionTab } from "@/types/inventory";
import { cn } from "@/lib/utils/cn";

export function InventoryEmptyState({
  icon = "parcel",
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  compact = false,
  className,
}: {
  icon?: BruviIconName;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "py-7 px-4 gap-2.5" : "py-12 px-6 gap-3",
        className,
      )}
    >
      <div
        className={cn(
          "rounded-xl bg-surface-brand text-primary flex items-center justify-center shrink-0",
          compact ? "h-10 w-10" : "h-12 w-12",
        )}
      >
        <BruviIcon name={icon} size={compact ? 18 : 22} />
      </div>
      <div className="flex flex-col gap-1 max-w-[340px]">
        <p className="text-[14px] font-extrabold text-text">{title}</p>
        <p className="text-[12px] leading-relaxed text-text-muted">{description}</p>
      </div>
      {actionLabel && actionHref && (
        <Button asChild variant="workspace" size="sm" className="mt-1">
          <Link href={actionHref}>{actionLabel}</Link>
        </Button>
      )}
      {actionLabel && !actionHref && onAction && (
        <Button variant="workspace" size="sm" className="mt-1" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function InventoryQueryState({
  title,
  tab,
  error,
  retry,
}: {
  title: string;
  tab: InventorySectionTab;
  error?: Error | null;
  retry?: () => void;
}) {
  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <InventoryModuleHeader title={title} />
      <InventoryTabBar active={tab} />
      {error ? (
        <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-error/20 bg-error-surface/30">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-error-surface text-error flex items-center justify-center shrink-0">
              <BruviIcon name="alert" size={18} />
            </div>
            <div>
              <p className="text-[14px] font-extrabold text-text">Unable to load inventory</p>
              <p role="alert" className="text-[12px] text-error font-medium">
                {error.message}
              </p>
            </div>
          </div>
          {retry && (
            <Button variant="workspace" size="compact" onClick={retry} className="shrink-0">
              Retry
            </Button>
          )}
        </Card>
      ) : (
        <div className="flex flex-col gap-5" role="status" aria-label="Loading inventory">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="p-5 flex flex-col gap-3 animate-pulse">
                <div className="h-3.5 w-24 rounded bg-background-subtle" />
                <div className="h-7 w-20 rounded bg-background-subtle" />
                <div className="h-3 w-28 rounded bg-background-subtle" />
              </Card>
            ))}
          </div>
          <Card className="p-6 flex flex-col gap-4 animate-pulse">
            <div className="h-5 w-48 rounded bg-background-subtle" />
            <div className="h-32 w-full rounded-xl bg-background-subtle" />
          </Card>
        </div>
      )}
    </div>
  );
}
