"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { downloadAnalyticsCsv } from "@/lib/analytics/use-analytics";
import { useDeliveryOpsSummary } from "@/lib/delivery/use-delivery-ops";
import { cn } from "@/lib/utils/cn";

export function FailedDeliveriesView() {
  const router = useRouter();
  const query = useDeliveryOpsSummary();
  const items = query.data?.failedDeliveries ?? [];
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [exportNotice, setExportNotice] = React.useState(false);

  const filtered = React.useMemo(
    () => (statusFilter === "all" ? items : items.filter((f) => f.status === statusFilter)),
    [items, statusFilter],
  );

  const handleExport = () => {
    downloadAnalyticsCsv("failed-deliveries.csv", [
      ["Order", "Store", "Customer", "Rider", "Status", "Reason", "Amount (INR)", "At"],
      ...filtered.map((f) => [
        f.orderNumber,
        f.store,
        f.customerName,
        f.riderName,
        f.status,
        f.reason,
        f.amountInr,
        f.at,
      ]),
    ]);
    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 2400);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <DeliveryModuleHeader
        overline="OPERATIONS · BRUVI DELIVERY"
        title="Failed deliveries"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              disabled={!filtered.length}
              onClick={handleExport}
            >
              <BruviIcon name="download" size={16} className="mr-1.5" />
              <span>{exportNotice ? "Exported CSV" : "Export"}</span>
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => router.push("/finance/refunds")}
            >
              Open refunds
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="incidents" />

      {!query.data ? (
        <ModuleQueryBody error={query.error} retry={query.refetch} label="Loading failed deliveries" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "FAILED", "BOOKING_FAILED", "ON_HOLD", "RETURNED"] as const).map((st) => {
              const active = statusFilter === st;
              const count = st === "all" ? items.length : items.filter((i) => i.status === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    "h-9 px-3 rounded-[18px] text-[14px] font-bold transition-colors cursor-pointer",
                    active
                      ? "bg-primary text-white"
                      : "bg-white border border-border text-text hover:bg-background-subtle",
                  )}
                >
                  {st === "all" ? "All" : st.replaceAll("_", " ")} · {count}
                </button>
              );
            })}
          </div>

          <Card className="rounded-[16px] shadow-none overflow-hidden">
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse">
                <thead>
                  <tr className="h-9 bg-background-subtle border-b border-border text-left text-[11px] font-bold uppercase tracking-[0.04em] text-text-muted">
                    <th className="py-2 pl-5 pr-3">Order</th>
                    <th className="py-2 px-3">Store</th>
                    <th className="py-2 px-3">Customer · rider</th>
                    <th className="py-2 px-3">Reason</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 pl-3 pr-5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-2">
                        <ModuleEmptyState
                          compact
                          icon="parcel"
                          title="No failed deliveries"
                          description="Shipments marked failed, booking failed, on hold, or returned will appear here."
                        />
                      </td>
                    </tr>
                  ) : (
                    filtered.map((row) => (
                      <tr key={row.id} className="hover:bg-background-subtle/60 transition-colors">
                        <td className="py-3 pl-5 pr-3 font-display text-[14px] font-extrabold text-text">
                          {row.orderNumber}
                        </td>
                        <td className="py-3 px-3 text-[14px] font-semibold text-text">
                          {row.store}
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-[14px] font-bold text-text">{row.customerName}</p>
                          <p className="text-[12px] text-text-muted">Rider: {row.riderName}</p>
                        </td>
                        <td className="py-3 px-3 text-[13px] text-text-secondary">
                          {row.reason}
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center rounded-[12px] bg-error-surface px-2.5 py-0.5 text-[12px] font-bold text-error">
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right font-display text-[14px] font-extrabold text-text tnum">
                          ₹{row.amountInr.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
