"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import { useDeliveryRidersVM } from "@/hooks/use-delivery-viewmodel";
import { cn } from "@/lib/utils/cn";
import type { RiderStatus } from "@/types/delivery";

const STATUS_BADGE: Record<RiderStatus, string> = {
  on_drop: "bg-info-surface text-info",
  late: "bg-warning-surface text-warning",
  idle: "bg-success-surface text-success",
  break: "bg-warning-surface text-warning",
  offline: "bg-background-subtle text-text-secondary",
};

export function RidersDirectoryView() {
  const router = useRouter();
  const { riders } = useDeliveryRidersVM();
  const [search, setSearch] = React.useState("");
  const [storeFilter, setStoreFilter] = React.useState("All");
  const [statusFilter, setStatusFilter] = React.useState("All");
  const [sortBy, setSortBy] = React.useState<"drops" | "rating">("drops");
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const filtered = React.useMemo(() => {
    const list = riders.filter((r) => {
      if (storeFilter !== "All" && r.store !== storeFilter) return false;
      if (statusFilter !== "All" && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !`${r.name} ${r.phoneMasked} ${r.vehicleLabel}`.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
    return [...list].sort((a, b) =>
      sortBy === "drops" ? b.dropsToday - a.dropsToday : b.rating - a.rating,
    );
  }, [riders, storeFilter, statusFilter, search, sortBy]);

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="BRUVI DELIVERY · OWN FLEET · LIVE 9:41 AM"
        title="Riders"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => showToast("Exported 34 riders roster CSV")}
              className="px-4"
            >
              Export roster
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => router.push("/delivery/riders/new")}
              className="px-4"
            >
              Add rider
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="riders" />

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="cursor-pointer text-text-inverse-muted hover:text-text-inverse"
          >
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">On the roster</p>
          <p className="mt-1.5 text-display-s text-text tnum">34</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Online now</p>
          <p className="mt-1.5 text-display-s text-text tnum">18</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">On a drop</p>
          <p className="mt-1.5 text-display-s text-text tnum">6</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Off shift</p>
          <p className="mt-1.5 text-display-s text-text tnum">16</p>
        </div>
        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Avg rating</p>
          <p className="mt-1.5 text-display-s text-text tnum">4.7</p>
        </div>
      </div>

      {/* Table Card */}
      <Card className="overflow-hidden rounded-[16px]">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border px-5 py-3.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rider name, phone or vehicle number"
              className="h-9 w-full rounded-[12px] border border-border-input bg-surface pr-3 pl-9 text-body-s text-text placeholder:text-text-muted outline-none focus:border-primary"
            />
          </div>

          <select
            value={storeFilter}
            onChange={(e) => setStoreFilter(e.target.value)}
            className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
          >
            <option value="All">Store: All 12</option>
            <option value="Indiranagar">Indiranagar</option>
            <option value="HSR Layout">HSR Layout</option>
            <option value="Whitefield">Whitefield</option>
            <option value="Jayanagar">Jayanagar</option>
            <option value="MG Road">MG Road</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
          >
            <option value="All">Status: All</option>
            <option value="on_drop">On a drop</option>
            <option value="idle">Idle</option>
            <option value="late">Running late</option>
            <option value="break">On break</option>
            <option value="offline">Offline</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "drops" | "rating")}
            className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
          >
            <option value="drops">Sort: Drops today</option>
            <option value="rating">Sort: Rating</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStoreFilter("All");
              setStatusFilter("All");
            }}
            className="cursor-pointer px-2 text-caption-bold text-text-secondary hover:text-text"
          >
            Clear
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-background-subtle/70 text-left">
                <th className="px-5 py-2.5 text-overline uppercase text-text-muted">
                  RIDER
                </th>
                <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                  STORE
                </th>
                <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                  STATUS
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  DROPS
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  RATING
                </th>
                <th className="px-4 py-2.5 text-overline uppercase text-text-muted">
                  VEHICLE
                </th>
                <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((rider) => (
                <tr
                  key={rider.id}
                  onClick={() => router.push(`/delivery/riders/${rider.id}`)}
                  className="cursor-pointer transition-colors hover:bg-background-subtle/50"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-brand text-caption-bold text-primary">
                        {rider.initials}
                      </span>
                      <div>
                        <p className="text-label-semi text-text">{rider.name}</p>
                        <p className="text-caption text-text-muted tnum">
                          {rider.phoneMasked}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-body-s text-text-secondary">
                    {rider.store}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold tnum",
                        STATUS_BADGE[rider.status],
                      )}
                    >
                      {rider.statusLabel}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    {rider.dropsToday}
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    {rider.rating.toFixed(1)} ★
                  </td>
                  <td className="px-4 py-3 text-body-s text-text-secondary tnum">
                    {rider.vehicleLabel}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="text-label-semi text-primary hover:underline">
                      View
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-caption text-text-muted">
          <span className="tnum">
            1–{filtered.length} of 34 riders · sorted by drops today · updated
            9:41 am
          </span>
          <div className="flex items-center gap-4">
            <span className="text-text-muted">Previous</span>
            <span className="text-label-semi text-text">Next</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
