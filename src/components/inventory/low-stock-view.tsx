"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { ProductImage } from "@/components/catalog/product-image";
import { BruviIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { InventoryDetailHeader } from "./inventory-header-and-tabs";
import { InventoryEmptyState, InventoryQueryState } from "./inventory-query-state";
import { apiClient } from "@/lib/api/client";
import type { InventoryAlerts } from "@/lib/inventory/dashboard-types";
import { useInventory, useRefreshInventory } from "@/lib/inventory/use-inventory";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/formatters";

type AlertRow = InventoryAlerts["alerts"][number];
type MenuItem = InventoryAlerts["menu"][number];

const CARD = "rounded-[16px] shadow-none";
const HEADING = "text-[18px] leading-[26px] font-extrabold text-text";
const LABEL = "text-[14px] leading-[20px] font-bold text-text";
const CAPTION = "text-[12px] leading-[16px] font-medium text-text-secondary";
const COVER = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function LowStockView() {
  const [appliedBanner, setAppliedBanner] = React.useState<string | null>(null);
  const query = useInventory<InventoryAlerts>("alerts");
  const refresh = useRefreshInventory();
  const rulesRef = React.useRef<HTMLDivElement>(null);

  const applyMutation = useMutation({
    mutationFn: () => apiClient.post<{ created: number }>("/admin/inventory/alerts/apply"),
    onSuccess: async ({ created }) => {
      await refresh();
      setAppliedBanner(created
        ? `Created ${created} replenishment ${created === 1 ? "transfer" : "transfers"} from suggestions.`
        : "No new replenishment transfers needed.");
    },
  });
  const ruleMutation = useMutation({
    mutationFn: (payload: { rule: string; enabled: boolean }) =>
      apiClient.patch("/admin/inventory/alerts/rules", payload),
    onSuccess: () => refresh(),
  });

  const data = query.data;
  if (!data) {
    return <InventoryQueryState title="Low stock alerts" tab="low-stock" error={query.error} retry={query.refetch} />;
  }

  const out = data.alerts.filter((alert) => alert.severity === "out");
  const low = data.alerts.filter((alert) => alert.severity === "low")
    .sort((a, b) => (a.coverDays ?? Infinity) - (b.coverDays ?? Infinity) ||
      a.ingredientName.localeCompare(b.ingredientName) || a.storeName.localeCompare(b.storeName));
  const failure = applyMutation.error ?? ruleMutation.error;

  return (
    <div className="w-full @container flex flex-col gap-[24px] pb-[24px]">
      <InventoryDetailHeader
        breadcrumb="Inventory / Low stock · network-wide"
        title="Low stock alerts"
        active="low-stock"
        lowStockCount={data.total}
        actions={(
          <>
            <Button variant="workspace" size="compact" onClick={() => {
              rulesRef.current?.focus({ preventScroll: true });
              rulesRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }}>
              Reorder rules
            </Button>
            <Button
              size="compact"
              className="shadow-none"
              disabled={!data.canApply || data.actionable === 0 || applyMutation.isPending || ruleMutation.isPending}
              onClick={() => applyMutation.mutate()}
            >
              {applyMutation.isPending ? "Applying…" : `Apply all suggestions (${data.actionable})`}
            </Button>
          </>
        )}
      />

      {failure && <p role="alert" className="text-[14px] leading-[20px] font-semibold text-error">{failure.message}</p>}
      {appliedBanner && (
        <div role="status" className="flex items-center justify-between gap-[12px] rounded-[12px] bg-success-surface px-[16px] py-[12px] text-[14px] leading-[20px] font-semibold text-success">
          <span>{appliedBanner}</span>
          <Button type="button" variant="link" size="compact" onClick={() => setAppliedBanner(null)}>Dismiss</Button>
        </div>
      )}

      <div className="grid items-start gap-[24px] @5xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className={cn(CARD, "min-w-0 @5xl:min-h-[649px]")}>
          <div className="overflow-x-auto">
            <table aria-label="Stock alerts" className="w-full min-w-[700px] table-fixed border-separate border-spacing-0">
              <colgroup>
                <col className="w-[212px]" />
                <col className="w-[76px]" />
                <col />
                <col className="w-[140px]" />
              </colgroup>
              <thead className="sr-only">
                <tr><th scope="col">Ingredient and store</th><th scope="col">Days of cover</th><th scope="col">Recommendation</th><th scope="col">Action</th></tr>
              </thead>
              <AlertGroup
                alerts={out}
                severity="out"
                title="Out of stock"
                note="Immediate attention"
                emptyTitle="No out-of-stock alerts"
                emptyDescription="Confirmed stockouts for ingredients with alerts enabled will appear here."
                canCreateTransfer={data.canApply}
              />
              <AlertGroup
                alerts={low}
                severity="low"
                title="Low · at or below reorder point"
                note={low.some((alert) => alert.coverDays != null) ? "Sorted by days of cover" : "Days of cover needs usage data"}
                emptyTitle="No low-stock alerts"
                emptyDescription="Ingredients with recorded stock at or below their reorder point will appear here."
                canCreateTransfer={data.canApply}
              />
            </table>
          </div>
        </Card>

        <div className="flex min-w-0 flex-col gap-[16px]">
          <Card className={cn(CARD, "flex min-h-[224px] flex-col gap-[12px] p-[20px]")}>
            <div className="flex items-center justify-between gap-[8px]">
              <h2 className={HEADING}>Menu impact</h2>
              <span className={CAPTION}>Live recipes</span>
            </div>
            {data.menu.length ? (
              <ul className="flex flex-col gap-[12px]">
                {data.menu.map((item) => <MenuImpactRow key={item.id} item={item} />)}
              </ul>
            ) : (
              <InventoryEmptyState
                compact icon="eye-off" title="No recipe stockouts found"
                description="Active products with a low or out-of-stock recipe ingredient will appear here."
              />
            )}
          </Card>

          <Card
            id="auto-reorder-rules"
            ref={rulesRef}
            tabIndex={-1}
            className={cn(CARD, "flex min-h-[409px] flex-col gap-[12px] p-[20px] focus-visible:outline-2 focus-visible:outline-focus")}
          >
            <h2 className={HEADING}>Auto-reorder rules</h2>
            {data.rules.map((rule) => {
              const detail = `${rule.subtitle} · ${rule.enabledStores} of ${rule.storeCount} stores enabled`;
              return (
                <div key={rule.id} className="flex min-h-[36px] items-center justify-between gap-[12px]">
                  <div className="min-w-0">
                    <p className={cn(LABEL, "truncate")} title={rule.title}>{rule.title}</p>
                    <p className={cn(CAPTION, "truncate")} title={detail}>{detail}</p>
                  </div>
                  <Switch
                    checked={rule.enabled}
                    disabled={!rule.editable || ruleMutation.isPending || applyMutation.isPending}
                    onCheckedChange={(enabled) => ruleMutation.mutate({ rule: rule.id, enabled })}
                    aria-label={`${rule.title}, ${rule.enabledStores} of ${rule.storeCount} stores enabled`}
                    className="h-[24px] w-[44px] p-[2px] [&>span]:size-[20px]"
                  />
                </div>
              );
            })}
          </Card>
        </div>
      </div>
    </div>
  );
}

function AlertGroup({ alerts, severity, title, note, emptyTitle, emptyDescription, canCreateTransfer }: {
  alerts: AlertRow[];
  severity: AlertRow["severity"];
  title: string;
  note: string;
  emptyTitle: string;
  emptyDescription: string;
  canCreateTransfer: boolean;
}) {
  const out = severity === "out";

  return (
    <tbody>
      <tr className={out ? "bg-error-surface text-error" : "bg-warning-surface text-warning"}>
        <th scope="rowgroup" colSpan={4} className="h-[36px] border-b border-border px-[20px]">
          <div className="flex items-center justify-between gap-[8px] text-[12px] leading-[16px]">
            <span className="font-bold uppercase">{title} · {alerts.length}</span>
            <span className="font-medium">{note}</span>
          </div>
        </th>
      </tr>
      {alerts.length ? alerts.map((alert) => (
        <AlertLine key={alert.id} alert={alert} canCreateTransfer={canCreateTransfer} />
      )) : (
        <tr>
          <td colSpan={4} className="border-b border-border">
            <InventoryEmptyState compact title={emptyTitle} description={emptyDescription} />
          </td>
        </tr>
      )}
    </tbody>
  );
}

function AlertLine({ alert, canCreateTransfer }: { alert: AlertRow; canCreateTransfer: boolean }) {
  const out = alert.severity === "out";
  const itemHref = `/inventory/ingredients/${alert.ingredientId}?store=${alert.locationId}`;
  const kind = !canCreateTransfer && alert.actionType === "create-transfer" ? "create-po" : alert.actionType;
  const action = kind === "view-transfer" ? "View transfer" : kind === "create-transfer" ? "Create transfer" : "View item";
  const eta = alert.incomingEta ? ` · ETA ${formatDateTime(alert.incomingEta, "short")}` : "";
  const recommendation = alert.recommendation + eta;
  const stock = `${alert.storeName} · ${alert.onHandLabel}`;
  return (
    <tr className={cn("[&>td]:border-b [&>td]:border-border", out ? "[&>td]:h-[56px]" : "[&>td]:h-[48px]")}>
      <td className="pl-[20px] pr-[12px]">
        <div className="flex items-center gap-[12px]">
          <span aria-hidden="true" className={cn("h-[32px] w-[8px] shrink-0 rounded-[4px]", out ? "bg-error" : "bg-warning")} />
          <div className="min-w-0">
            <Link href={itemHref} title={alert.ingredientName} className={cn(LABEL, "block truncate hover:underline")}>{alert.ingredientName}</Link>
            <p className={cn(CAPTION, "truncate")} title={stock}>{stock}</p>
          </div>
        </div>
      </td>
      <td
        data-alert-cover
        className={cn(LABEL, "pr-[12px] tnum", out ? "text-error" : "text-warning")}
        title={alert.coverDays == null && !out ? "No recorded usage to calculate cover" : undefined}
      >
        {out ? "0 d" : alert.coverDays == null ? "—" : `${COVER.format(alert.coverDays)} d`}
      </td>
      <td className="pr-[12px]">
        <p className="truncate text-[14px] leading-[20px] font-normal text-text" title={recommendation}>{recommendation}</p>
      </td>
      <td className="pr-[20px]">
        <Button asChild size="compact" variant={kind === "create-transfer" ? "default" : "workspace"} className="w-[120px] whitespace-nowrap px-[4px] shadow-none">
          <Link href={kind === "create-po" ? itemHref : alert.actionHref}>{action}</Link>
        </Button>
      </td>
    </tr>
  );
}

function MenuImpactRow({ item }: { item: MenuItem }) {
  const out = item.severity === "out";
  const detail = `${item.storeName} · ${item.ingredients.join(", ")}`;
  return (
    <li className="flex min-h-[40px] items-center gap-[12px]">
      <div className={cn("relative grid size-[40px] shrink-0 place-items-center overflow-hidden rounded-[8px]", item.hidden || out ? "bg-error-surface text-error" : "bg-surface-brand text-primary")}>
        {item.hidden ? (
          <Image src="/images/inventory/menu-item-hidden.svg" alt="" width={20} height={20} unoptimized />
        ) : item.imageUrl ? (
          <ProductImage src={item.imageUrl} alt="" sizes="40px" iconSize={20} />
        ) : (
          <BruviIcon name={out ? "alert" : "parcel"} size={20} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn(LABEL, "truncate")} title={item.productName}>{item.productName}</p>
        <p className={cn(CAPTION, "truncate")} title={detail}>{detail}</p>
      </div>
      <Badge className={cn("h-[24px] shrink-0 px-[8px] text-[12px] leading-[16px] font-bold", item.hidden || out ? "bg-error-surface text-error" : "bg-warning-surface text-warning")}>
        {item.hidden ? "Hidden" : out ? "Stockout" : "Watch"}
      </Badge>
    </li>
  );
}
