"use client";

import * as React from "react";
import { BruviIcon } from "@/components/icons";
import { TableEmptyRow } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  FinanceModuleHeader,
  FinanceTabBar,
} from "@/components/finance/finance-header-and-tabs";
import { FinanceApi, formatPaiseInr } from "@/lib/api/finance";
import type { FinanceRefundsResponse, RefundStatus } from "@/types/finance";
import { cn } from "@/lib/utils/cn";

function todayYmd(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function RefundStatusPill({ status }: { status: RefundStatus }) {
  const label =
    status === "SUCCEEDED"
      ? "Processed"
      : status === "FAILED"
        ? "Failed"
        : "Initiated";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold",
        status === "SUCCEEDED" && "bg-success-surface text-success",
        status === "FAILED" && "bg-error-surface text-error",
        (status === "PENDING" || status === "PROCESSING") &&
          "bg-info-surface text-info",
      )}
    >
      {label}
    </span>
  );
}

export function FinanceRefundsView() {
  const [date, setDate] = React.useState<string>(() => todayYmd());
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<FinanceRefundsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  // New refund modal state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [orderRef, setOrderRef] = React.useState("");
  const [amountInr, setAmountInr] = React.useState("");
  const [destination, setDestination] = React.useState<"ORIGINAL" | "WALLET">(
    "ORIGINAL",
  );
  const [reasonCode, setReasonCode] = React.useState("CUSTOMER_REQUEST");
  const [note, setNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await FinanceApi.getRefunds({
        date,
        status: statusFilter,
        page,
        limit: 25,
      });
      setData(res);
    } catch (err: any) {
      setError(err?.message ?? "Failed to load refunds");
    } finally {
      setLoading(false);
    }
  }, [date, page, statusFilter]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleDecision = async (
    id: string,
    requestNumber: string,
    approved: boolean,
    amountPaise: number,
  ) => {
    setBusyId(id);
    try {
      await FinanceApi.decideRefundRequest(id, {
        approved,
        rejectionReason: approved ? undefined : "Rejected by Finance",
      });
      setNotice(
        approved
          ? `Approved ${requestNumber} (${formatPaiseInr(amountPaise)}) — refund executed.`
          : `Rejected ${requestNumber}.`,
      );
      await load();
    } catch (err: any) {
      setError(err?.message ?? "Failed to update refund request");
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    const paise = Math.round(Number(amountInr) * 100);
    if (!orderRef.trim() || !Number.isFinite(paise) || paise <= 0) {
      setError("Enter a valid order number/ID and positive amount.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await FinanceApi.createRefund({
        orderRef: orderRef.trim(),
        amountPaise: paise,
        destination,
        reasonCode,
        note: note.trim() || undefined,
        idempotencyKey: `fin-ui-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      setModalOpen(false);
      setOrderRef("");
      setAmountInr("");
      setNote("");
      setNotice(
        res.queued
          ? "High-value refund queued in the Approval queue."
          : "Refund initiated successfully.",
      );
      await load();
    } catch (err: any) {
      setError(err?.message ?? "Failed to initiate refund");
    } finally {
      setSubmitting(false);
    }
  };

  const summary = data?.summary;
  const totalAmount = Math.max(1, summary?.totalPaise ?? 0);
  const procPct = Math.round(((summary?.processedPaise ?? 0) / totalAmount) * 100);
  const initPct = Math.round(((summary?.initiatedPaise ?? 0) / totalAmount) * 100);
  const failPct = Math.max(0, 100 - procPct - initPct);
  const items = data?.items ?? [];
  const approvals = data?.approvalQueue ?? [];
  const totalCount = data?.pagination.total ?? 0;

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <FinanceModuleHeader
        overline={`FINANCE · ${date} · ${summary?.totalCount ?? 0} REFUNDS`}
        title="Refunds"
        actions={
          <>
            <input
              type="date"
              aria-label="Refunds date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 rounded-lg border border-border-input bg-white text-[12px] font-bold text-text"
            />
            <Button
              variant="workspace"
              size="compact"
              onClick={async () => {
                await FinanceApi.exportRefundsCsv({
                  date,
                  status: statusFilter,
                });
                setNotice("Exported refunds to CSV");
              }}
            >
              Export CSV
            </Button>
            <Button size="compact" onClick={() => setModalOpen(true)}>
              New refund
            </Button>
          </>
        }
      />

      <FinanceTabBar active="refunds" />

      {notice && (
        <div className="rounded-xl border border-success/30 bg-success-surface px-4 py-2.5 text-[13px] font-bold text-success flex items-center justify-between">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-error/30 bg-error-surface px-4 py-2.5 text-[13px] font-bold text-error flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-5 items-start">
        {/* Left: Refunds Table */}
        <Card className="overflow-hidden">
          <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Refunds · {date}
              </h2>
              <p className="text-[12px] text-text-muted">
                {summary?.totalCount ?? 0} refunds ·{" "}
                {formatPaiseInr(summary?.totalPaise ?? 0)} · refunds over ₹2,000
                require Finance approval
              </p>
            </div>
            <select
              aria-label="Filter refunds by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 rounded-lg border border-border-input bg-white text-[12px] font-bold text-text cursor-pointer"
            >
              <option value="ALL">Status: All</option>
              <option value="SUCCEEDED">Processed</option>
              <option value="PROCESSING">Initiated</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse">
              <thead>
                <tr className="border-b border-border bg-background-subtle/50 text-left text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  <th className="py-3 pl-5 pr-2">Refund · order</th>
                  <th className="py-3 px-2 text-right">Amount</th>
                  <th className="py-3 px-2">To</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 pl-2 pr-5 text-right">SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((rf) => (
                  <tr
                    key={rf.id}
                    className="hover:bg-background-subtle/60 transition-colors"
                  >
                    <td className="py-3 pl-5 pr-2">
                      <p className="text-[13px] font-extrabold text-text tnum">
                        {rf.refundNumber}
                      </p>
                      <p
                        className={cn(
                          "text-[11px]",
                          rf.status === "FAILED"
                            ? "text-error font-semibold"
                            : "text-text-muted",
                        )}
                      >
                        {rf.orderNumber} · {rf.storeName} · {rf.reason}
                      </p>
                    </td>
                    <td className="py-3 px-2 text-right text-[13px] font-extrabold text-text tnum whitespace-nowrap">
                      {formatPaiseInr(rf.amountPaise, 2)}
                    </td>
                    <td className="py-3 px-2 text-[12px] font-semibold text-text-secondary">
                      {rf.destination === "WALLET" ? "Wallet" : "Original"}
                    </td>
                    <td className="py-3 px-2">
                      <RefundStatusPill status={rf.status} />
                    </td>
                    <td className="py-3 pl-2 pr-5 text-right whitespace-nowrap">
                      <p
                        className={cn(
                          "text-[12px] font-bold",
                          rf.status === "FAILED" ? "text-error" : "text-text",
                        )}
                      >
                        {rf.destination === "WALLET" ? "Instant" : "Gateway"}
                      </p>
                      {(rf.status === "PENDING" || rf.status === "PROCESSING") &&
                      rf.destination === "ORIGINAL" ? (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await FinanceApi.syncRefundStatus(rf.id);
                              setNotice(
                                `Synced ${rf.refundNumber}: Razorpay status is ${res.razorpayStatus}`,
                              );
                              await load();
                            } catch (err: any) {
                              setError(err?.message ?? "Failed to sync refund status");
                            }
                          }}
                          className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                        >
                          Sync status
                        </button>
                      ) : (
                        <p className="text-[11px] text-text-muted">
                          within {rf.slaTargetMinutes} min
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
                {!loading && items.length === 0 && (
                  <TableEmptyRow
                    colSpan={5}
                    title="No refunds for this date"
                    description="No refunds match your selected date and status filter."
                    actionLabel="Clear filters"
                    onAction={() => setStatusFilter("ALL")}
                  />
                )}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3.5 border-t border-border flex items-center justify-between text-[12px] text-text-muted">
            <span className="tnum">
              {totalCount === 0
                ? "0 refunds"
                : `${(page - 1) * 25 + 1}–${Math.min(page * 25, totalCount)} of ${totalCount}`}
            </span>
            <div className="flex items-center gap-3 font-bold">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="disabled:text-text-muted/50 text-text hover:text-primary cursor-pointer"
              >
                ← Prev
              </button>
              <button
                type="button"
                disabled={page * 25 >= totalCount}
                onClick={() => setPage((p) => p + 1)}
                className="disabled:text-text-muted/50 text-text hover:text-primary cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>
        </Card>

        {/* Right: Status Summary + Approval Queue */}
        <div className="flex flex-col gap-5">
          <Card className="p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                Status summary
              </h2>
              <span className="text-[15px] font-display font-extrabold text-text tnum">
                {formatPaiseInr(summary?.totalPaise ?? 0)}
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-background-subtle">
              <div className="bg-success" style={{ width: `${procPct}%` }} />
              <div className="bg-info" style={{ width: `${initPct}%` }} />
              <div className="bg-error" style={{ width: `${failPct}%` }} />
            </div>

            <div className="flex flex-col gap-2 text-[13px] tnum">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-text font-medium">
                  <span className="h-2 w-2 rounded-full bg-success" />
                  Processed · {summary?.processedCount ?? 0}
                </span>
                <span className="font-extrabold text-text">
                  {formatPaiseInr(summary?.processedPaise ?? 0, 2)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-text font-medium">
                  <span className="h-2 w-2 rounded-full bg-info" />
                  Initiated · {summary?.initiatedCount ?? 0}
                </span>
                <span className="font-extrabold text-text">
                  {formatPaiseInr(summary?.initiatedPaise ?? 0, 2)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-text font-medium">
                  <span className="h-2 w-2 rounded-full bg-error" />
                  Failed · {summary?.failedCount ?? 0}
                </span>
                <span className="font-extrabold text-text">
                  {formatPaiseInr(summary?.failedPaise ?? 0, 2)}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-sans text-[16px] font-extrabold text-text">
                  Approval queue
                </h2>
                <p className="text-[11px] text-text-muted">
                  Over ₹2,000 · Finance approves
                </p>
              </div>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-warning-surface text-warning px-1.5 text-[11px] font-extrabold tnum">
                {approvals.length}
              </span>
            </div>

            <div className="flex flex-col divide-y divide-border">
              {approvals.map((item) => (
                <div
                  key={item.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-extrabold text-text">
                        {item.requestNumber} · {item.storeName}
                      </p>
                      <p className="text-[12px] text-text-secondary">
                        Order {item.orderNumber} · {item.reason}
                      </p>
                      {item.note && (
                        <p className="text-[11px] text-text-muted mt-0.5">
                          {item.note}
                        </p>
                      )}
                    </div>
                    <span className="text-[15px] font-display font-extrabold text-text tnum shrink-0">
                      {formatPaiseInr(item.amountPaise)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      variant="workspace"
                      size="compact"
                      disabled={busyId === item.id}
                      onClick={() =>
                        void handleDecision(
                          item.id,
                          item.requestNumber,
                          false,
                          item.amountPaise,
                        )
                      }
                    >
                      Reject
                    </Button>
                    <Button
                      size="compact"
                      disabled={busyId === item.id}
                      onClick={() =>
                        void handleDecision(
                          item.id,
                          item.requestNumber,
                          true,
                          item.amountPaise,
                        )
                      }
                    >
                      Approve {formatPaiseInr(item.amountPaise)}
                    </Button>
                  </div>
                </div>
              ))}

              {approvals.length === 0 && (
                <div className="py-6 text-center text-[12px] text-text-muted flex flex-col items-center gap-1.5">
                  <BruviIcon name="check" size={18} className="text-success" />
                  <span>All high-value refunds reviewed.</span>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* New Refund Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 flex flex-col gap-4 bg-white">
            <div className="flex items-center justify-between">
              <h3 className="font-sans text-[17px] font-extrabold text-text">
                Initiate refund
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[13px] font-bold text-text-muted hover:text-text cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreateRefund} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                Order number or ID
                <input
                  type="text"
                  required
                  value={orderRef}
                  onChange={(e) => setOrderRef(e.target.value)}
                  placeholder="e.g. A-047 or order UUID"
                  className="h-9 px-3 rounded-lg border border-border-input text-[13px] font-normal"
                />
              </label>

              <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                Refund amount (INR)
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amountInr}
                  onChange={(e) => setAmountInr(e.target.value)}
                  placeholder="250.00"
                  className="h-9 px-3 rounded-lg border border-border-input text-[13px] font-normal"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                  Destination
                  <select
                    value={destination}
                    onChange={(e) =>
                      setDestination(e.target.value as "ORIGINAL" | "WALLET")
                    }
                    className="h-9 px-3 rounded-lg border border-border-input bg-white text-[13px] font-normal"
                  >
                    <option value="ORIGINAL">Original method</option>
                    <option value="WALLET">BRUVI Wallet</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                  Reason
                  <select
                    value={reasonCode}
                    onChange={(e) => setReasonCode(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-border-input bg-white text-[13px] font-normal"
                  >
                    <option value="CUSTOMER_REQUEST">Customer request</option>
                    <option value="WRONG_ITEM">Wrong item</option>
                    <option value="QUALITY_ISSUE">Quality issue</option>
                    <option value="DUPLICATE_CHARGE">Duplicate charge</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                Note (optional)
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Internal reason note"
                  className="h-9 px-3 rounded-lg border border-border-input text-[13px] font-normal"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="workspace"
                  size="compact"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="compact" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit refund"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
