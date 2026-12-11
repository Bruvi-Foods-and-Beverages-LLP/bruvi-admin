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
import { ApprovePayoutModal } from "@/components/delivery/approve-payout-modal";
import { FinanceApi, formatPaiseInr } from "@/lib/api/finance";
import { cn } from "@/lib/utils/cn";

type PayoutRunData = Awaited<ReturnType<typeof FinanceApi.getRiderPayouts>>;

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function RiderPayoutsView() {
  const router = useRouter();
  const [storeFilter, setStoreFilter] = React.useState("All");
  const [data, setData] = React.useState<PayoutRunData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [approving, setApproving] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await FinanceApi.getRiderPayouts(storeFilter);
      setData(res);
    } catch (err: any) {
      showToast(err?.message ?? "Failed to load rider payouts");
    } finally {
      setLoading(false);
    }
  }, [storeFilter]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const run = data?.run ?? null;
  const items = data?.items ?? [];
  const approved = run?.status === "APPROVED" || run?.status === "PAID";

  const totals = items.reduce(
    (acc, r) => {
      acc.drops += r.drops;
      acc.basePaise += r.basePaise;
      acc.surgePaise += r.surgePaise;
      acc.tipsPaise += r.tipsPaise;
      acc.deductionsPaise += r.deductionsPaise;
      acc.netPaise += r.netPaise;
      return acc;
    },
    {
      drops: 0,
      basePaise: 0,
      surgePaise: 0,
      tipsPaise: 0,
      deductionsPaise: 0,
      netPaise: 0,
    },
  );

  const totalBar = Math.max(1, totals.netPaise);
  const basePct = Math.round((totals.basePaise / totalBar) * 100);
  const surgePct = Math.round((totals.surgePaise / totalBar) * 100);
  const tipsPct = Math.max(0, 100 - basePct - surgePct);

  const stores = Array.from(new Set(items.map((i) => i.store))).sort();
  const weekLabel = run
    ? `${run.weekStart} – ${run.weekEnd}`
    : "NO ACTIVE PAYOUT RUN";

  const handleApprove = async () => {
    if (!run) return;
    setApproving(true);
    try {
      await FinanceApi.approveRiderPayoutRun(run.id);
      setModalOpen(false);
      showToast(`Approved ${formatPaiseInr(run.totalPaise)} payout run`);
      await load();
    } catch (err: any) {
      showToast(err?.message ?? "Failed to approve payout run");
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline={`BRUVI DELIVERY · PAYOUT WEEK ${weekLabel}`}
        title="Rider payouts"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              disabled={generating}
              onClick={async () => {
                setGenerating(true);
                try {
                  await FinanceApi.generateRiderPayoutRun();
                  showToast("Refreshed rider payouts from delivered orders");
                  await load();
                } catch (err: any) {
                  showToast(err?.message ?? "Failed to refresh payout run");
                } finally {
                  setGenerating(false);
                }
              }}
              className="px-4"
            >
              {generating ? "Refreshing..." : "Refresh from deliveries"}
            </Button>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={async () => {
                await FinanceApi.exportRiderPayoutsCsv(storeFilter);
                showToast("Exported weekly rider payout CSV");
              }}
              className="px-4"
            >
              Export CSV
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              disabled={!run || approved}
              onClick={() => setModalOpen(true)}
              className="px-4"
            >
              {approved ? "Payout run approved" : "Approve payout run"}
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="payouts" />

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

      {/* Dark Navy Hero Payout Card */}
      <div className="rounded-[16px] bg-surface-inverse p-6 text-text-inverse shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-caption text-text-inverse-secondary">
              Due this run
            </p>
            <p className="mt-1 text-display-s text-text-inverse tnum">
              {loading ? "—" : formatPaiseInr(run?.totalPaise ?? totals.netPaise)}
            </p>
            <p className="mt-1 text-caption text-text-inverse-muted tnum">
              {(run?.totalDrops ?? totals.drops).toLocaleString("en-IN")} drops ·{" "}
              {run?.ridersCount ?? items.length} riders
            </p>
          </div>

          <div className="flex items-center gap-4">
            <span
              className={cn(
                "inline-flex items-center rounded-[12px] border px-3 py-1 text-caption-bold",
                approved
                  ? "border-success/40 bg-success/20 text-success-on-dark"
                  : "border-warning/40 bg-warning/20 text-warning-surface",
              )}
            >
              {approved ? "Approved" : run ? "Awaiting approval" : "No run"}
            </span>
          </div>
        </div>

        {/* 3-segment payout composition bar */}
        <div className="mt-5 flex h-2.5 w-full overflow-hidden rounded-[6px] gap-0.5 bg-navy-600/40">
          <div className="h-full bg-accent" style={{ width: `${basePct}%` }} />
          <div className="h-full bg-navy-400" style={{ width: `${surgePct}%` }} />
          <div className="h-full bg-surface-warm" style={{ width: `${tipsPct}%` }} />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 text-caption sm:grid-cols-3">
          <div>
            <p className="text-label-semi text-text-inverse tnum">
              ● Base · {formatPaiseInr(totals.basePaise)}
            </p>
            <p className="text-text-inverse-muted">Per-drop base pay</p>
          </div>
          <div>
            <p className="text-label-semi text-text-inverse tnum">
              ● Surge &amp; bonuses · {formatPaiseInr(totals.surgePaise)}
            </p>
            <p className="text-text-inverse-muted">Streak &amp; peak incentives</p>
          </div>
          <div>
            <p className="text-label-semi text-text-inverse tnum">
              ● Tips · {formatPaiseInr(totals.tipsPaise)}
            </p>
            <p className="text-text-inverse-muted">BRUVI keeps ₹0</p>
          </div>
        </div>
      </div>

      {/* Per-rider payout table */}
      <Card className="overflow-hidden rounded-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <h2 className="text-title text-text">Per-rider payout</h2>
            <p className="mt-0.5 text-caption text-text-secondary">
              {items.length} riders · tips sit outside BRUVI’s books
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={storeFilter}
              onChange={(e) => setStoreFilter(e.target.value)}
              className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
            >
              <option value="All">Store: All</option>
              {stores.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr className="border-y border-border bg-background-subtle/70 text-left">
                <th className="px-5 py-2.5 text-overline uppercase text-text-muted">
                  RIDER
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  DROPS
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  BASE
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  SURGE
                </th>
                <th className="bg-surface-warm px-4 py-2.5 text-right text-overline uppercase text-category-coffee">
                  TIPS · 100% TO RIDER
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  TOTAL DUE
                </th>
                <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted">
                  STATUS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.length === 0 && !loading && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center text-caption text-text-muted"
                  >
                    No rider payout lines for this period.
                  </td>
                </tr>
              )}
              {items.map((row) => (
                <tr
                  key={row.id}
                  onClick={() =>
                    router.push(`/delivery/riders/${encodeURIComponent(row.riderId)}`)
                  }
                  className="cursor-pointer hover:bg-background-subtle/40"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-brand text-caption-bold text-primary">
                        {initials(row.riderName)}
                      </span>
                      <div>
                        <p className="text-label-semi text-text">
                          {row.riderName}
                        </p>
                        <p className="text-caption text-text-muted tnum">
                          {row.store} · {row.upiVpa}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    {row.drops}
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    {formatPaiseInr(row.basePaise)}
                  </td>
                  <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                    {row.surgePaise > 0 ? formatPaiseInr(row.surgePaise) : "–"}
                  </td>
                  <td className="bg-surface-warm/70 px-4 py-3 text-right text-label-semi text-category-coffee tnum">
                    {formatPaiseInr(row.tipsPaise)}
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    {formatPaiseInr(row.netPaise)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                        row.status === "APPROVED" || row.status === "PAID"
                          ? "bg-success-surface text-success"
                          : "bg-warning-surface text-warning",
                      )}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
              <tr className="bg-background-subtle/50 font-sans">
                <td className="px-5 py-3.5">
                  <p className="text-label-semi text-text">
                    Total · {items.length} riders
                  </p>
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  {totals.drops.toLocaleString("en-IN")}
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  {formatPaiseInr(totals.basePaise)}
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  {formatPaiseInr(totals.surgePaise)}
                </td>
                <td className="bg-surface-warm px-4 py-3.5 text-right text-label-semi text-category-coffee tnum">
                  {formatPaiseInr(totals.tipsPaise)}
                </td>
                <td className="px-3 py-3.5 text-right text-heading-s text-text tnum">
                  {formatPaiseInr(totals.netPaise)}
                </td>
                <td className="px-5 py-3.5" />
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Tip Pass-through Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-category-coffee/20 bg-surface-warm px-5 py-4">
        <div>
          <p className="text-label-semi text-text">
            Tips are pass-through. BRUVI keeps ₹0 of the{" "}
            {formatPaiseInr(totals.tipsPaise)} tipped this week.
          </p>
          <p className="mt-0.5 text-caption text-text-secondary">
            Customers tip after the drop, in the BRUVI app. Tips are not
            commissionable, not taxed as BRUVI revenue, and settle with the
            rider in full.
          </p>
        </div>
      </div>

      <ApprovePayoutModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onApprove={() => void handleApprove()}
        weekLabel={weekLabel}
        ridersCount={run?.ridersCount ?? items.length}
        totalPaise={run?.totalPaise ?? totals.netPaise}
        basePaise={totals.basePaise}
        surgePaise={totals.surgePaise}
        tipsPaise={totals.tipsPaise}
        deductionsPaise={totals.deductionsPaise}
        submitting={approving}
      />
    </div>
  );
}
