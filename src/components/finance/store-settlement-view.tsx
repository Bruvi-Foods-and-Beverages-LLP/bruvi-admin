"use client";

import * as React from "react";
import Link from "next/link";
import { BruviIcon } from "@/components/icons";
import { TableEmptyRow } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  FinanceModuleHeader,
  FinanceTabBar,
} from "@/components/finance/finance-header-and-tabs";
import { FinanceApi, formatPaiseInr } from "@/lib/api/finance";
import type { FinanceSettlementsResponse } from "@/types/finance";
import { cn } from "@/lib/utils/cn";

function yesterdayYmd(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000 - 86_400_000);
  return ist.toISOString().slice(0, 10);
}

function statusDisplay(status: string): string {
  if (status === "APPROVED") return "Approved";
  if (status === "CASH_SHORT") return "Cash short";
  if (status === "UPI_REFUND") return "UPI refund";
  if (status === "BALANCED") return "Balanced";
  return status;
}

export function StoreSettlementView() {
  const [date, setDate] = React.useState<string>(() => yesterdayYmd());
  const [cityFilter, setCityFilter] = React.useState("ALL");
  const [varianceOnly, setVarianceOnly] = React.useState(false);
  const [expandedIds, setExpandedIds] = React.useState<string[]>([]);
  const [data, setData] = React.useState<FinanceSettlementsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [approving, setApproving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Record shift close modal state
  const [shiftModalOpen, setShiftModalOpen] = React.useState(false);
  const [shiftOutletId, setShiftOutletId] = React.useState("");
  const [shiftName, setShiftName] = React.useState("Morning · 6:30 am–3 pm");
  const [shiftDevice, setShiftDevice] = React.useState("POS-01");
  const [shiftClosedBy, setShiftClosedBy] = React.useState("");
  const [shiftExpectedInr, setShiftExpectedInr] = React.useState("");
  const [shiftCountedInr, setShiftCountedInr] = React.useState("");
  const [shiftNote, setShiftNote] = React.useState("");
  const [savingShift, setSavingShift] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await FinanceApi.getSettlements({
        date,
        city: cityFilter === "ALL" ? undefined : cityFilter,
        varianceOnly,
      });
      setData(res);
    } catch (err: any) {
      setError(err?.message ?? "Failed to load store settlements");
    } finally {
      setLoading(false);
    }
  }, [cityFilter, date, varianceOnly]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleApproveDayClose = async () => {
    setApproving(true);
    setError(null);
    try {
      const res = await FinanceApi.approveDayClose(date);
      setNotice(
        `Approved ${date} day close (${res.approvedCount} stores locked).`,
      );
      await load();
    } catch (err: any) {
      setError(err?.message ?? "Failed to approve day close");
    } finally {
      setApproving(false);
    }
  };

  const items = data?.items ?? [];
  const totals = data?.totals;
  const liveAlert = data?.liveShiftAlert;

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <FinanceModuleHeader
        overline={`FINANCE · ${items.length} STORES · ${date}`}
        title={`Store settlement · ${date}`}
        actions={
          <>
            <input
              type="date"
              aria-label="Settlement business date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 px-3 rounded-lg border border-border-input bg-white text-[12px] font-bold text-text"
            />
            <Button
              variant="workspace"
              size="compact"
              onClick={() => {
                if (!shiftOutletId && items[0]?.outletId) {
                  setShiftOutletId(items[0].outletId);
                }
                setShiftModalOpen(true);
              }}
            >
              Record shift
            </Button>
            <Button
              variant="workspace"
              size="compact"
              onClick={async () => {
                await FinanceApi.exportSettlementsCsv({
                  date,
                  city: cityFilter === "ALL" ? undefined : cityFilter,
                  varianceOnly,
                });
                setNotice(`Exported ${date} store settlements`);
              }}
            >
              Export
            </Button>
            <Button
              size="compact"
              disabled={Boolean(data?.allApproved) || approving || items.length === 0}
              onClick={() => void handleApproveDayClose()}
            >
              {approving
                ? "Approving..."
                : data?.allApproved
                  ? "Day close approved"
                  : "Approve day close"}
            </Button>
          </>
        }
      />

      <FinanceTabBar active="settlements" />

      {notice && (
        <div className="rounded-xl border border-success/30 bg-success-surface px-4 py-2.5 text-[13px] font-bold text-success flex items-center gap-2">
          <BruviIcon name="check" size={16} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-error/30 bg-error-surface px-4 py-2.5 text-[13px] font-bold text-error flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => void load()} className="underline">
            Retry
          </button>
        </div>
      )}

      {/* Live Shift Variance Banner */}
      {liveAlert && (
        <div className="rounded-2xl bg-surface-brand border border-info/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <BruviIcon
              name="time"
              size={18}
              className="text-info shrink-0 mt-0.5"
            />
            <div>
              <p className="text-[13px] font-extrabold text-text">
                Today (in progress) · {liveAlert.storeName} ·{" "}
                {liveAlert.closedBy} {liveAlert.shiftName}{" "}
                {liveAlert.variancePaise < 0 ? "−" : "+"}
                {formatPaiseInr(Math.abs(liveAlert.variancePaise))}
              </p>
              <p className="text-[12px] text-text-secondary">
                Drawer count: expected {formatPaiseInr(liveAlert.expectedPaise)} ·
                counted {formatPaiseInr(liveAlert.countedPaise)}
                {liveAlert.note ? ` · “${liveAlert.note}”` : ""}
              </p>
            </div>
          </div>
          <Link
            href="/staff/shifts"
            className="text-[13px] font-bold text-primary hover:underline shrink-0"
          >
            View shift
          </Link>
        </div>
      )}

      {/* Per-Store Settlement Table */}
      <Card className="overflow-hidden">
        <div className="p-5 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-sans text-[16px] font-extrabold text-text">
              Per-store settlement · {date}
            </h2>
            <p className="text-[12px] text-text-muted">
              Card/UPI settled = Razorpay + Pine Labs, net of fees · wallet
              &amp; meal cards ({formatPaiseInr(totals?.walletMealPaise ?? 0)})
              settle to the central ledger
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-border-input bg-white text-[12px] font-bold text-text cursor-pointer"
            >
              <option value="ALL">City: All</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Delhi NCR">Delhi NCR</option>
            </select>

            <button
              type="button"
              onClick={() => setVarianceOnly((v) => !v)}
              className={cn(
                "h-9 px-3.5 rounded-lg text-[12px] font-bold transition-colors cursor-pointer",
                varianceOnly
                  ? "bg-primary text-white"
                  : "bg-white border border-border-input text-text hover:bg-background-subtle",
              )}
            >
              Variance only
            </button>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-background-subtle/50 text-left text-[11px] font-bold uppercase tracking-wider text-text-muted">
                <th className="py-3 pl-5 pr-2">Store</th>
                <th className="py-3 px-2 text-right">Gross</th>
                <th className="py-3 px-2 text-right">Discounts</th>
                <th className="py-3 px-2 text-right">Refunds</th>
                <th className="py-3 px-2 text-right">Net</th>
                <th className="py-3 px-2 text-right">Cash exp.</th>
                <th className="py-3 px-2 text-right">Counted</th>
                <th className="py-3 px-2 text-right">Card/UPI</th>
                <th className="py-3 px-2 text-right">Variance</th>
                <th className="py-3 pl-2 pr-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((s) => {
                const isExpanded =
                  expandedIds.includes(s.id) && s.shifts.length > 0;
                return (
                  <React.Fragment key={s.id}>
                    <tr
                      onClick={() => s.shifts.length > 0 && toggleExpand(s.id)}
                      className={cn(
                        "transition-colors",
                        s.shifts.length > 0 && "cursor-pointer",
                        isExpanded
                          ? "bg-surface-brand/40"
                          : "hover:bg-background-subtle/60",
                      )}
                    >
                      <td className="py-3.5 pl-5 pr-2">
                        <div className="flex items-center gap-2.5">
                          <BruviIcon
                            name={isExpanded ? "chevron-down" : "chevron"}
                            size={14}
                            className="text-text-muted shrink-0"
                          />
                          <div>
                            <p className="text-[13px] font-bold text-text">
                              {s.storeName}
                            </p>
                            <p className="text-[11px] text-text-muted">
                              {s.storeCode}
                              {s.shifts.length > 0
                                ? ` · ${s.shifts.length} shifts`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-2 text-right text-[13px] font-semibold text-text tnum">
                        {formatPaiseInr(s.grossPaise)}
                      </td>
                      <td className="py-3.5 px-2 text-right text-[12px] text-text-muted tnum">
                        −{formatPaiseInr(s.discountsPaise)}
                      </td>
                      <td className="py-3.5 px-2 text-right text-[12px] text-text-muted tnum">
                        −{formatPaiseInr(s.refundsPaise)}
                      </td>
                      <td className="py-3.5 px-2 text-right text-[13px] font-extrabold text-text tnum">
                        {formatPaiseInr(s.netPaise)}
                      </td>
                      <td className="py-3.5 px-2 text-right text-[12px] text-text-secondary tnum">
                        {formatPaiseInr(s.cashExpectedPaise)}
                      </td>
                      <td
                        className={cn(
                          "py-3.5 px-2 text-right text-[12px] font-bold tnum",
                          s.cashCountedPaise < s.cashExpectedPaise
                            ? "text-error"
                            : "text-text",
                        )}
                      >
                        {formatPaiseInr(s.cashCountedPaise)}
                      </td>
                      <td className="py-3.5 px-2 text-right text-[13px] font-semibold text-text tnum">
                        {formatPaiseInr(s.cardUpiPaise)}
                      </td>
                      <td
                        className={cn(
                          "py-3.5 px-2 text-right text-[13px] font-extrabold tnum",
                          s.variancePaise < 0 ? "text-error" : "text-text-muted",
                        )}
                      >
                        {s.variancePaise === 0
                          ? "₹0"
                          : `${s.variancePaise < 0 ? "−" : "+"}${formatPaiseInr(Math.abs(s.variancePaise))}`}
                      </td>
                      <td className="py-3.5 pl-2 pr-5 text-right">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap",
                            (s.status === "BALANCED" ||
                              s.status === "APPROVED") &&
                              "bg-success-surface text-success",
                            s.status === "UPI_REFUND" &&
                              "bg-warning-surface text-warning",
                            s.status === "CASH_SHORT" &&
                              "bg-error-surface text-error",
                          )}
                        >
                          {statusDisplay(s.status)}
                        </span>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-surface-brand/25">
                        <td colSpan={10} className="px-6 py-3">
                          <div className="rounded-xl border border-border bg-white overflow-hidden">
                            <table className="w-full text-[12px]">
                              <thead>
                                <tr className="border-b border-border bg-background-subtle/50 text-left text-[10px] font-bold uppercase tracking-wider text-text-muted">
                                  <th className="py-2 pl-4 pr-2">
                                    Shift · {date}
                                  </th>
                                  <th className="py-2 px-2">Closed by</th>
                                  <th className="py-2 px-2">Device</th>
                                  <th className="py-2 px-2 text-right">
                                    Expected
                                  </th>
                                  <th className="py-2 px-2 text-right">
                                    Counted
                                  </th>
                                  <th className="py-2 px-2 text-right">
                                    Variance
                                  </th>
                                  <th className="py-2 pl-2 pr-4">Note</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border/70">
                                {s.shifts.map((sh) => (
                                  <tr key={sh.id}>
                                    <td className="py-2.5 pl-4 pr-2 font-bold text-text">
                                      {sh.shiftName}
                                    </td>
                                    <td className="py-2.5 px-2 text-text-secondary">
                                      {sh.closedBy}
                                    </td>
                                    <td className="py-2.5 px-2 font-mono text-[11px] text-text-muted">
                                      {sh.device}
                                    </td>
                                    <td className="py-2.5 px-2 text-right font-semibold text-text tnum">
                                      {formatPaiseInr(sh.expectedPaise)}
                                    </td>
                                    <td className="py-2.5 px-2 text-right font-semibold text-text tnum">
                                      {formatPaiseInr(sh.countedPaise)}
                                    </td>
                                    <td className="py-2.5 px-2 text-right text-text-muted tnum">
                                      {formatPaiseInr(sh.variancePaise)}
                                    </td>
                                    <td className="py-2.5 pl-2 pr-4 text-text-muted">
                                      {sh.note || "—"}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {!loading && items.length === 0 && (
                <TableEmptyRow
                  colSpan={10}
                  title="No store settlements match these filters"
                  description="No stores match the selected city and variance filter."
                  actionLabel="Clear all filters"
                  onAction={() => {
                    setCityFilter("ALL");
                    setVarianceOnly(false);
                  }}
                />
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-border bg-background-subtle/50 text-[13px] font-extrabold text-text tnum">
                <td className="py-3.5 pl-5 pr-2">
                  <p>Network · {items.length} stores</p>
                </td>
                <td className="py-3.5 px-2 text-right">
                  {formatPaiseInr(totals?.grossPaise ?? 0)}
                </td>
                <td className="py-3.5 px-2 text-right font-semibold text-text-muted">
                  −{formatPaiseInr(totals?.discountsPaise ?? 0)}
                </td>
                <td className="py-3.5 px-2 text-right font-semibold text-text-muted">
                  −{formatPaiseInr(totals?.refundsPaise ?? 0)}
                </td>
                <td className="py-3.5 px-2 text-right">
                  {formatPaiseInr(totals?.netPaise ?? 0)}
                </td>
                <td className="py-3.5 px-2 text-right">
                  {formatPaiseInr(totals?.cashExpectedPaise ?? 0)}
                </td>
                <td className="py-3.5 px-2 text-right">
                  {formatPaiseInr(totals?.cashCountedPaise ?? 0)}
                </td>
                <td className="py-3.5 px-2 text-right">
                  {formatPaiseInr(totals?.cardUpiPaise ?? 0)}
                </td>
                <td
                  className={cn(
                    "py-3.5 px-2 text-right",
                    (totals?.variancePaise ?? 0) < 0
                      ? "text-error"
                      : "text-text-muted",
                  )}
                >
                  {(totals?.variancePaise ?? 0) === 0
                    ? "₹0"
                    : `−${formatPaiseInr(Math.abs(totals?.variancePaise ?? 0))}`}
                </td>
                <td className="py-3.5 pl-2 pr-5" />
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      {shiftModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 flex flex-col gap-4 bg-white">
            <div className="flex items-center justify-between">
              <h3 className="font-sans text-[17px] font-extrabold text-text">
                Record shift cash close
              </h3>
              <button
                type="button"
                onClick={() => setShiftModalOpen(false)}
                className="text-[13px] font-bold text-text-muted hover:text-text cursor-pointer"
              >
                Close
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!shiftOutletId) {
                  setError("Select a store.");
                  return;
                }
                setSavingShift(true);
                setError(null);
                try {
                  await FinanceApi.recordShiftClose({
                    outletId: shiftOutletId,
                    businessDate: date,
                    shiftName,
                    deviceCode: shiftDevice,
                    closedByName: shiftClosedBy.trim() || undefined,
                    cashExpectedPaise: Math.round(Number(shiftExpectedInr) * 100),
                    cashCountedPaise: Math.round(Number(shiftCountedInr) * 100),
                    note: shiftNote.trim() || undefined,
                  });
                  setShiftModalOpen(false);
                  setNotice("Shift cash close recorded.");
                  await load();
                } catch (err: any) {
                  setError(err?.message ?? "Failed to record shift close");
                } finally {
                  setSavingShift(false);
                }
              }}
              className="flex flex-col gap-3"
            >
              <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                Store
                <select
                  value={shiftOutletId}
                  onChange={(e) => setShiftOutletId(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-border-input bg-white text-[13px] font-normal"
                >
                  {items.map((it) => (
                    <option key={it.outletId} value={it.outletId}>
                      {it.storeName} ({it.storeCode})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                  Shift
                  <input
                    type="text"
                    required
                    value={shiftName}
                    onChange={(e) => setShiftName(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-border-input text-[13px] font-normal"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                  Device code
                  <input
                    type="text"
                    required
                    value={shiftDevice}
                    onChange={(e) => setShiftDevice(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-border-input text-[13px] font-normal"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                  Expected cash (₹)
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={shiftExpectedInr}
                    onChange={(e) => setShiftExpectedInr(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-border-input text-[13px] font-normal"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                  Counted cash (₹)
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={shiftCountedInr}
                    onChange={(e) => setShiftCountedInr(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-border-input text-[13px] font-normal"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                Closed by (optional)
                <input
                  type="text"
                  value={shiftClosedBy}
                  onChange={(e) => setShiftClosedBy(e.target.value)}
                  placeholder="Staff name"
                  className="h-9 px-3 rounded-lg border border-border-input text-[13px] font-normal"
                />
              </label>
              <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                Note (optional)
                <input
                  type="text"
                  value={shiftNote}
                  onChange={(e) => setShiftNote(e.target.value)}
                  placeholder="Variance reason or deposit bank"
                  className="h-9 px-3 rounded-lg border border-border-input text-[13px] font-normal"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="workspace"
                  size="compact"
                  onClick={() => setShiftModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="compact" disabled={savingShift}>
                  {savingShift ? "Saving..." : "Save shift"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
