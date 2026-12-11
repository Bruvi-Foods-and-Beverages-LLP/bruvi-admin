"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { DeliveryModuleHeader, DeliveryTabBar, liveOverline } from "@/components/delivery/delivery-header-and-tabs";
import { cn } from "@/lib/utils/cn";
import { clockIst, shortStore, useRiders, type RiderLiveStatus } from "@/lib/delivery/fleet-api";

export const RIDER_STATUS_BADGE: Record<RiderLiveStatus, string> = {
  on_drop: "bg-info-surface text-info",
  late: "bg-warning-surface text-warning",
  idle: "bg-success-surface text-success",
  break: "bg-warning-surface text-warning",
  offline: "bg-background-subtle text-text-secondary",
  onboarding: "bg-surface-brand text-primary",
  suspended: "bg-error-surface text-error",
};

const STATUS_OPTIONS: Array<{ value: RiderLiveStatus; label: string }> = [
  { value: "on_drop", label: "On a drop" },
  { value: "idle", label: "Idle" },
  { value: "late", label: "Running late" },
  { value: "break", label: "On break" },
  { value: "offline", label: "Offline" },
  { value: "onboarding", label: "Onboarding" },
  { value: "suspended", label: "Suspended" },
];

const PAGE_SIZE = 25;

export function RidersDirectoryView() {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [outletId, setOutletId] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [sort, setSort] = React.useState<"drops" | "rating" | "name">("drops");
  const [page, setPage] = React.useState(0);

  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);
  React.useEffect(() => setPage(0), [debounced, outletId, status, sort]);

  const riders = useRiders({ outletId, status, search: debounced, sort });
  const data = riders.data;
  const items = data?.items ?? [];
  const pageItems = items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const filtered = !!outletId || !!status || !!debounced.trim();
  const clear = () => {
    setSearch("");
    setOutletId("");
    setStatus("");
  };

  const exportRoster = () => {
    const csv = [
      ["Code", "Name", "Phone", "Store", "Fleet", "Status", "Drops today", "Rating", "Vehicle"],
      ...items.map((r) => [r.code, r.name, r.phoneMasked ?? "", r.store, r.fleetProvider, r.statusLabel, r.dropsToday, r.rating ?? "", r.vehicleLabel]),
    ]
      .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "rider-roster.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const s = data?.summary;
  const kpis = [
    { label: "On the roster", value: s?.roster },
    { label: "Online now", value: s?.online },
    { label: "On a drop", value: s?.onDrop },
    { label: "Off shift", value: s?.offShift },
    { label: "Avg rating", value: s ? (s.avgRating === null ? "–" : s.avgRating.toFixed(1)) : undefined },
  ];

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline={liveOverline(data?.generatedAt)}
        title="Riders"
        actions={
          <>
            <Button type="button" variant="workspace" size="compact" onClick={exportRoster} disabled={items.length === 0} className="px-4">
              Export roster
            </Button>
            <Button type="button" variant="default" size="compact" onClick={() => router.push("/delivery/riders/new")} className="px-4">
              Add rider
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="riders" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
            <p className="text-caption text-text-secondary">{k.label}</p>
            {k.value === undefined ? (
              <div className="mt-2 h-7 w-12 animate-pulse rounded-[4px] bg-background-subtle" />
            ) : (
              <p className="mt-1.5 text-display-s text-text tnum">{k.value}</p>
            )}
          </div>
        ))}
      </div>

      <Card className="overflow-hidden rounded-[16px]">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border px-5 py-3.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rider name, code or vehicle number"
              aria-label="Search riders"
              className="h-9 w-full rounded-[12px] border border-border-input bg-surface pr-3 pl-9 text-body-s text-text placeholder:text-text-muted outline-none focus:border-primary"
            />
          </div>

          <select
            value={outletId}
            onChange={(e) => setOutletId(e.target.value)}
            aria-label="Store"
            className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
          >
            <option value="">Store: All {data?.stores.length ?? ""}</option>
            {data?.stores.map((st) => (
              <option key={st.id} value={st.id}>
                {shortStore(st.name)}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Status"
            className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
          >
            <option value="">Status: All</option>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as "drops" | "rating" | "name")}
            aria-label="Sort"
            className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
          >
            <option value="drops">Sort: Drops today</option>
            <option value="rating">Sort: Rating</option>
            <option value="name">Sort: Name</option>
          </select>

          <button type="button" onClick={clear} className="cursor-pointer px-2 text-caption-bold text-text-secondary hover:text-text">
            Clear
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-background-subtle/70 text-left">
                <th className="px-5 py-2.5 text-overline uppercase text-text-muted">RIDER</th>
                <th className="px-3 py-2.5 text-overline uppercase text-text-muted">STORE</th>
                <th className="px-3 py-2.5 text-overline uppercase text-text-muted">STATUS</th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">DROPS</th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">RATING</th>
                <th className="px-4 py-2.5 text-overline uppercase text-text-muted">VEHICLE</th>
                <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pageItems.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => router.push(`/delivery/riders/${r.id}`)}
                  className="cursor-pointer transition-colors hover:bg-background-subtle/50"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-brand text-caption-bold text-primary">
                        {r.initials}
                      </span>
                      <div>
                        <p className="text-label-semi text-text">{r.name}</p>
                        <p className="text-caption text-text-muted tnum">
                          {[r.code, r.phoneMasked, r.fleetProvider === "SHADOWFAX" ? "Shadowfax" : null].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-body-s text-text-secondary">{shortStore(r.store)}</td>
                  <td className="px-3 py-3">
                    <span className={cn("inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold tnum", RIDER_STATUS_BADGE[r.status])}>
                      {r.statusLabel}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">{r.dropsToday}</td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">{r.rating === null ? "—" : `${r.rating.toFixed(1)} ★`}</td>
                  <td className="px-4 py-3 text-body-s text-text-secondary tnum">{r.vehicleLabel}</td>
                  <td className="px-5 py-3 text-right">
                    <span className="text-label-semi text-primary hover:underline">View</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data ? (
            <div className="p-5">
              <ModuleQueryBody error={riders.error} retry={() => riders.refetch()} label="Loading riders…" />
            </div>
          ) : items.length === 0 ? (
            <ModuleEmptyState
              icon="users"
              title={filtered ? "No riders match these filters" : "No riders yet"}
              description={
                filtered
                  ? "Try another store or status, or clear the filters."
                  : "Add your first rider to start dispatching own-fleet deliveries."
              }
              actionLabel={filtered ? "Clear filters" : "Add rider"}
              actionHref={filtered ? undefined : "/delivery/riders/new"}
              onAction={filtered ? clear : undefined}
            />
          ) : null}
        </div>

        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-caption text-text-muted">
          <span className="tnum">
            {items.length === 0
              ? "0 riders"
              : `${page * PAGE_SIZE + 1}–${page * PAGE_SIZE + pageItems.length} of ${data?.total ?? items.length} riders`}{" "}
            · sorted by {sort === "drops" ? "drops today" : sort}
            {data ? ` · updated ${clockIst(data.generatedAt)}` : ""}
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
              className="cursor-pointer text-label-semi text-text disabled:cursor-not-allowed disabled:text-text-muted"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={(page + 1) * PAGE_SIZE >= items.length}
              onClick={() => setPage((p) => p + 1)}
              className="cursor-pointer text-label-semi text-text disabled:cursor-not-allowed disabled:text-text-muted"
            >
              Next
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
