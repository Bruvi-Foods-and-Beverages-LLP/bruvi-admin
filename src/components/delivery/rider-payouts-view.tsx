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
import { useDeliveryPayoutsVM } from "@/hooks/use-delivery-viewmodel";
import { cn } from "@/lib/utils/cn";

export function RiderPayoutsView() {
  const router = useRouter();
  const { rows, approved, approvePayoutRun } = useDeliveryPayoutsVM();
  const [storeFilter, setStoreFilter] = React.useState("All");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const filtered = rows.filter(
    (r) => storeFilter === "All" || r.store === storeFilter,
  );

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="BRUVI DELIVERY · PAYOUT WEEK MON 28 SEP – SUN 4 OCT"
        title="Rider payouts"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => showToast("Exported weekly rider payout CSV")}
              className="px-4"
            >
              Export CSV
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              disabled={approved}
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
              ₹76,400
            </p>
            <p className="mt-1 text-caption text-text-inverse-muted tnum">
              1,842 drops · 34 riders · week to date, Mon 28 Sep – Fri 2 Oct
              9:41 am
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-caption text-text-inverse-muted">Next run</p>
              <p className="text-heading-s text-text-inverse tnum">Mon 5 Oct</p>
              <p className="text-caption text-text-inverse-muted tnum">
                Transfers at 11:00 am IST
              </p>
            </div>
            <span
              className={cn(
                "inline-flex items-center rounded-[12px] border px-3 py-1 text-caption-bold",
                approved
                  ? "border-success/40 bg-success/20 text-success-on-dark"
                  : "border-warning/40 bg-warning/20 text-warning-surface",
              )}
            >
              {approved ? "Approved" : "Awaiting approval"}
            </span>
          </div>
        </div>

        {/* 4-segment payout composition bar */}
        <div className="mt-5 flex h-2.5 w-full overflow-hidden rounded-[6px] gap-0.5">
          <div className="h-full w-[58%] bg-accent" />
          <div className="h-full w-[14%] bg-navy-400" />
          <div className="h-full w-[14%] bg-navy-600" />
          <div className="h-full w-[14%] bg-surface-warm" />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 text-caption sm:grid-cols-4">
          <div>
            <p className="text-label-semi text-text-inverse tnum">
              ● Base · ₹44,120
            </p>
            <p className="text-text-inverse-muted">₹22 a drop, ×1.5 in rain</p>
          </div>
          <div>
            <p className="text-label-semi text-text-inverse tnum">
              ● Distance · ₹10,480
            </p>
            <p className="text-text-inverse-muted">₹6/km beyond 2 km</p>
          </div>
          <div>
            <p className="text-label-semi text-text-inverse tnum">
              ● Incentives · ₹10,560
            </p>
            <p className="text-text-inverse-muted">Streak & peak bonuses</p>
          </div>
          <div>
            <p className="text-label-semi text-text-inverse tnum">
              ● Tips · ₹11,240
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
              Top 10 of 34 riders by total due · tips sit outside BRUVI’s books
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={storeFilter}
              onChange={(e) => setStoreFilter(e.target.value)}
              className="h-9 cursor-pointer rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text outline-none"
            >
              <option value="All">Store: All</option>
              <option value="Indiranagar">Indiranagar</option>
              <option value="MG Road">MG Road</option>
              <option value="HSR Layout">HSR Layout</option>
              <option value="Whitefield">Whitefield</option>
              <option value="Jayanagar">Jayanagar</option>
            </select>

            <span className="inline-flex h-9 items-center rounded-[12px] border border-border-input bg-surface px-3 text-caption-bold text-text">
              Sort: Total due
            </span>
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
                  DISTANCE
                </th>
                <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">
                  INCENTIVES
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
              {filtered.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => router.push("/delivery/riders/rdr-imran")}
                  className="cursor-pointer hover:bg-background-subtle/40"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-brand text-caption-bold text-primary">
                        {row.initials}
                      </span>
                      <div>
                        <p className="text-label-semi text-text">{row.name}</p>
                        <p className="text-caption text-text-muted tnum">
                          {row.store} · {row.rating} ★
                          {row.note ? ` · ${row.note}` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    {row.drops}
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    ₹{row.base.toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                    ₹{row.distance.toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                    {row.incentives > 0
                      ? `₹${row.incentives.toLocaleString("en-IN")}`
                      : "–"}
                  </td>
                  <td className="bg-surface-warm/70 px-4 py-3 text-right text-label-semi text-category-coffee tnum">
                    ₹{row.tips.toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-3 text-right text-label-semi text-text tnum">
                    ₹{row.totalDue.toLocaleString("en-IN")}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                        row.status === "Ready"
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
                  <p className="text-label-semi text-text">All 34 riders</p>
                  <p className="text-caption text-text-muted tnum">
                    24 more riders below ₹1,498 · 1 payout on hold
                  </p>
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  1,842
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  ₹44,120
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  ₹10,480
                </td>
                <td className="px-3 py-3.5 text-right text-label-semi text-text tnum">
                  ₹10,560
                </td>
                <td className="bg-surface-warm px-4 py-3.5 text-right text-label-semi text-category-coffee tnum">
                  ₹11,240
                </td>
                <td className="px-3 py-3.5 text-right text-heading-s text-text tnum">
                  ₹76,400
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
            Tips are pass-through. BRUVI keeps ₹0 of the ₹11,240 tipped this
            week.
          </p>
          <p className="mt-0.5 text-caption text-text-secondary">
            Customers tip after the drop, in the BRUVI app. Tips are not
            commissionable, not taxed as BRUVI revenue, and settle with the
            rider in the same Monday run — they are never withheld, even when a
            payout is on hold.
          </p>
        </div>
        <button
          type="button"
          onClick={() => showToast("Tip policy: 100% pass-through")}
          className="shrink-0 cursor-pointer text-label-semi text-primary hover:underline"
        >
          Tip policy →
        </button>
      </div>

      {/* A170.1 Approve Payout Run Modal */}
      <ApprovePayoutModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onApprove={() => {
          approvePayoutRun();
          setModalOpen(false);
          showToast("Approved ₹76,400 payout run for Mon 5 Oct");
        }}
      />
    </div>
  );
}
