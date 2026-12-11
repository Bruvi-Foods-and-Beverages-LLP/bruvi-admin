"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { DeliveryModuleHeader, DeliveryTabBar, liveOverline } from "@/components/delivery/delivery-header-and-tabs";
import { AssignRiderDrawer } from "@/components/delivery/assign-rider-drawer";
import { cn } from "@/lib/utils/cn";
import {
  CHANNEL_LABEL,
  clockIst,
  rupees,
  shortStore,
  useDeliveryOverview,
  type DeliveryChannel,
  type DeliveryItem,
  type DeliveryOverview,
} from "@/lib/delivery/fleet-api";

const CHANNEL_COLOR: Record<DeliveryChannel, string> = {
  OWN_FLEET: "bg-primary",
  SWIGGY: "bg-category-coffee",
  ZOMATO: "bg-category-matcha",
};

const TONE_DOT = { error: "bg-error", warning: "bg-warning", muted: "bg-text-muted" } as const;

function downloadCsv(filename: string, rows: Array<Array<string | number | null>>) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DeliveryDashboardView() {
  const router = useRouter();
  const overview = useDeliveryOverview();
  const data = overview.data;
  const [assigning, setAssigning] = React.useState<DeliveryItem | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const exportSummary = () => {
    if (!data) return;
    downloadCsv(`delivery-${data.generatedAt.slice(0, 10)}.csv`, [
      ["Order", "Channel", "Store", "Rider", "Stage", "Promised", "ETA", "At risk", "Fee (₹)"],
      ...data.live.map((d) => [
        d.ref,
        CHANNEL_LABEL[d.channel],
        d.store,
        d.riderName,
        d.stage,
        clockIst(d.promisedAt),
        clockIst(d.etaAt),
        d.atRisk ? d.riskReason ?? "yes" : "",
        d.feePaise / 100,
      ]),
    ]);
    showToast("Exported the live delivery summary CSV");
  };

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline={liveOverline(data?.generatedAt)}
        title="Delivery today"
        actions={
          <>
            <Button type="button" variant="workspace" size="compact" onClick={exportSummary} disabled={!data} className="px-4">
              Export
            </Button>
            <Button type="button" variant="default" size="compact" onClick={() => router.push("/delivery/live")} className="px-4">
              Open live dispatch
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="overview" />

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer text-text-inverse-muted hover:text-text-inverse">
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      {!data ? (
        <ModuleQueryBody error={overview.error} retry={() => overview.refetch()} label="Loading delivery overview…" />
      ) : (
        <DashboardBody data={data} onAssign={setAssigning} />
      )}

      <AssignRiderDrawer
        delivery={assigning}
        onClose={() => setAssigning(null)}
        onAssigned={(msg) => {
          setAssigning(null);
          showToast(msg);
        }}
      />
    </div>
  );
}

function DashboardBody({ data, onAssign }: { data: DeliveryOverview; onAssign: (d: DeliveryItem) => void }) {
  const router = useRouter();
  const { kpis, unitEconomics: econ } = data;
  const onTimeOk = kpis.onTimePct !== null && kpis.onTimePct >= kpis.onTimeTargetPct;
  const ridersOnRoad = new Set(data.live.filter((d) => d.riderId).map((d) => d.riderId)).size;
  const paused = data.pausedStores.map((s) => `${shortStore(s.name)} ${s.reason ? s.reason.toLowerCase() : "paused"}`);
  const maxEcon = Math.max(econ.feeAvgPaise ?? 0, econ.costAvgPaise ?? 0, 1);
  const marginNegative = (econ.marginPaise ?? 0) < 0;

  return (
    <>
      {/* 5 KPI summary cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-[16px] bg-surface-inverse p-4 text-text-inverse shadow-card">
          <p className="text-caption text-text-inverse-secondary">BRUVI deliveries completed</p>
          <p className="mt-1.5 text-display-s text-text-inverse tnum">{kpis.completedToday}</p>
          <span
            className={cn(
              "mt-2 inline-flex items-center rounded-[12px] bg-surface-inverse-raised px-2 py-0.5 text-caption-bold tnum",
              onTimeOk ? "text-success-on-dark" : "text-warning",
            )}
          >
            {kpis.onTimePct === null
              ? `No drops yet · target ${kpis.onTimeTargetPct}%`
              : `${onTimeOk ? "▲" : "▼"} ${kpis.onTimePct}% on time · target ${kpis.onTimeTargetPct}%`}
          </span>
          <p className="mt-2 text-caption text-text-inverse-muted tnum">
            Own fleet{kpis.firstPlacedAt ? ` · ${clockIst(kpis.firstPlacedAt)} – ${clockIst(data.generatedAt)}` : " · today"}
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Out for delivery</p>
          <p className="mt-1.5 text-display-s text-text tnum">{kpis.outForDelivery}</p>
          <p className={cn("mt-2 text-caption tnum", kpis.atRisk > 0 ? "text-warning" : "text-text-muted")}>
            {kpis.atRisk > 0 ? `${kpis.atRisk} at risk · needs a decision` : "None at risk"}
          </p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Avg delivery time</p>
          <p className="mt-1.5 text-display-s text-text tnum">
            {kpis.avgDeliveryMinutes === null ? "–" : `${kpis.avgDeliveryMinutes} min`}
          </p>
          <p className="mt-2 text-caption text-text-muted">Order placed to handover</p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Riders online</p>
          <p className="mt-1.5 text-display-s text-text tnum">
            {kpis.ridersOnline} of {kpis.ridersRoster}
          </p>
          <p className="mt-2 text-caption text-text-muted tnum">{kpis.ridersOffShift} off shift</p>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
          <p className="text-caption text-text-secondary">Delivery revenue</p>
          <p className="mt-1.5 text-display-s text-text tnum">{rupees(kpis.revenuePaise)}</p>
          <p className="mt-2 text-caption text-text-muted tnum">
            All channels · {kpis.revenueDeliveries} delivered orders
          </p>
        </div>
      </div>

      {/* Unit economics */}
      <Card className="rounded-[16px] p-5">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[260px_minmax(0,1fr)_220px]">
          <div>
            <p className="text-caption text-text-secondary">Unit economics · BRUVI own fleet</p>
            {econ.drops === 0 ? (
              <>
                <p className="mt-1 text-display-s text-text tnum">–</p>
                <p className="mt-1.5 text-caption text-text-secondary">
                  No own-fleet drops in the last {econ.windowDays} days yet.
                </p>
              </>
            ) : (
              <>
                <p className={cn("mt-1 text-display-s tnum", marginNegative ? "text-error" : "text-success")}>
                  {marginNegative ? "" : "+"}
                  {rupees(econ.marginPaise)}
                </p>
                <p className="mt-1.5 text-caption text-text-secondary">
                  per delivery over the last {econ.windowDays} days. We collect {rupees(econ.feeAvgPaise)} in fees and spend{" "}
                  {rupees(econ.costAvgPaise)} to get the order to the door. Partner delivery is billed separately by Swiggy and
                  Zomato.
                </p>
              </>
            )}
          </div>

          <div className="space-y-3">
            {[
              { label: "Fee collected · avg", value: econ.feeAvgPaise, color: "bg-accent" },
              { label: "Cost to deliver · avg", value: econ.costAvgPaise, color: "bg-error" },
            ].map((row) => (
              <div key={row.label} className="grid grid-cols-[140px_minmax(0,1fr)_48px] items-center gap-3">
                <span className="text-caption text-text-secondary">{row.label}</span>
                <div className="h-4 w-full overflow-hidden rounded-[6px] bg-background-subtle">
                  <div
                    className={cn("h-full rounded-[6px]", row.color)}
                    style={{ width: `${Math.round(((row.value ?? 0) / maxEcon) * 100)}%` }}
                  />
                </div>
                <span className="text-right text-label-semi text-text tnum">{rupees(row.value)}</span>
              </div>
            ))}

            <p className="text-caption text-text-muted">
              Cost = rider base {rupees(econ.riderBasePaise)} + distance {rupees(econ.riderPerKmPaise)}/km beyond{" "}
              {econ.riderFreeKm} km + incentives. Tips are passed through whole and are not counted either side.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2.5 lg:items-end">
            <Link href="/delivery/zones" className="text-label-semi text-primary hover:underline">
              Review fee bands →
            </Link>
            <Link href="/delivery/analytics" className="text-label-semi text-primary hover:underline">
              Open delivery analytics →
            </Link>
            <Link href="/delivery/analytics" className="text-label-semi text-primary hover:underline">
              Compare partner channels →
            </Link>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Out for delivery now */}
        <Card className="overflow-hidden rounded-[16px]">
          <div className="flex items-start justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="text-title text-text">Out for delivery now</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                {[`${ridersOnRoad} BRUVI ${ridersOnRoad === 1 ? "rider" : "riders"} on the road`, ...paused].join(" · ")}
              </p>
            </div>
            <Link href="/delivery/live" className="shrink-0 text-label-semi text-primary hover:underline">
              Open live dispatch →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse">
              <thead>
                <tr className="border-y border-border bg-background-subtle/70 text-left">
                  <th className="px-5 py-2.5 text-overline uppercase text-text-muted">ORDER</th>
                  <th className="px-3 py-2.5 text-overline uppercase text-text-muted">STORE</th>
                  <th className="px-3 py-2.5 text-overline uppercase text-text-muted">RIDER</th>
                  <th className="px-3 py-2.5 text-overline uppercase text-text-muted">STAGE</th>
                  <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted">ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.live.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => router.push(`/delivery/orders/${d.id}`)}
                    className={cn(
                      "cursor-pointer transition-colors",
                      d.atRisk ? "bg-warning-surface/65 hover:bg-warning-surface" : "hover:bg-background-subtle/50",
                    )}
                  >
                    <td className="px-5 py-3 text-label-semi text-text tnum">{d.ref}</td>
                    <td className="px-3 py-3 text-body-s text-text-secondary">{shortStore(d.store)}</td>
                    <td className="px-3 py-3 text-body-s text-text-secondary">{d.riderName ?? "—"}</td>
                    <td className="px-3 py-3">
                      {d.atRisk ? (
                        <div>
                          <p className="text-label-semi text-text">{d.stage}</p>
                          {d.riskReason && <p className="text-caption text-warning">{d.riskReason}</p>}
                        </div>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                            d.stage === "At the door" ? "bg-success-surface text-success" : "bg-info-surface text-info",
                          )}
                        >
                          {d.stageMeta ?? d.stage}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right text-label-semi text-text tnum">
                      {d.status === "SEARCHING" ? "—" : clockIst(d.etaAt ?? d.promisedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.live.length === 0 && (
              <ModuleEmptyState
                compact
                icon="delivery"
                title="No deliveries on the road"
                description="Own-fleet orders appear here the moment a store hands one to dispatch."
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
            <span className="text-caption text-text-muted tnum">
              All {data.live.length} BRUVI {data.live.length === 1 ? "delivery" : "deliveries"} · at-risk first · auto-refresh
              every 10 s
            </span>
            <Link href="/delivery/analytics" className="text-caption-bold text-primary hover:underline tnum">
              See today’s {kpis.completedToday} completed →
            </Link>
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          {/* Who delivered today */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Who delivered today</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Share of delivered orders · BRUVI fleet vs partner channels
              </p>
            </div>

            {data.channelMix.every((c) => c.delivered === 0) ? (
              <ModuleEmptyState
                compact
                icon="chart"
                title="Nothing delivered yet today"
                description="The split between our fleet, Swiggy and Zomato fills in as orders are delivered."
              />
            ) : (
              <>
                <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-[6px]">
                  {data.channelMix
                    .filter((c) => c.sharePct > 0)
                    .map((c) => (
                      <div key={c.channel} className={cn("h-full", CHANNEL_COLOR[c.channel])} style={{ width: `${c.sharePct}%` }} />
                    ))}
                </div>
                <div className="space-y-2.5 text-body-s">
                  {data.channelMix.map((c) => (
                    <div key={c.channel} className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-text">
                        <span className={cn("h-2.5 w-2.5 rounded-full", CHANNEL_COLOR[c.channel])} />
                        {CHANNEL_LABEL[c.channel]}
                      </span>
                      <span className="text-label-semi text-text tnum">{c.sharePct}%</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <p className="text-caption text-text-muted">Partner channels are configured in Settings → Integrations, not here.</p>
          </Card>

          {/* Needs attention */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-title text-text">Needs attention</h2>
              <span
                className={cn(
                  "inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-caption-bold tnum",
                  data.attention.length ? "bg-error-surface text-error" : "bg-background-subtle text-text-muted",
                )}
              >
                {data.attention.length}
              </span>
            </div>

            {data.attention.length === 0 ? (
              <ModuleEmptyState
                compact
                icon="success"
                title="All clear"
                description="No orders without a rider, late drops, failures or open incidents right now."
              />
            ) : (
              <div className="divide-y divide-border">
                {data.attention.map((item) => (
                  <div key={item.key} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", TONE_DOT[item.tone])} />
                      <div className="min-w-0">
                        <p className="text-label-semi text-text">{item.title}</p>
                        <p className="text-caption text-text-secondary">{item.detail}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const target = item.deliveryId ? data.live.find((d) => d.id === item.deliveryId) : undefined;
                        if (target) onAssign(target);
                        else if (item.href) router.push(item.href);
                      }}
                      className="shrink-0 cursor-pointer text-caption-bold text-primary hover:underline"
                    >
                      {item.cta}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
