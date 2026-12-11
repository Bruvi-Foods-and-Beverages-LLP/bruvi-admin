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
import type {
  FinancePaymentItem,
  FinancePaymentsResponse,
  PaymentAttemptStatus,
} from "@/types/finance";
import { cn } from "@/lib/utils/cn";

function todayYmd(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function displayStatus(status: PaymentAttemptStatus): string {
  if (status === "CAPTURED") return "Captured";
  if (status === "FAILED") return "Failed";
  if (status === "REFUNDED") return "Refunded";
  return status;
}

function PaymentStatusPill({ status }: { status: PaymentAttemptStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap",
        status === "CAPTURED" && "bg-success-surface text-success",
        status === "FAILED" && "bg-error-surface text-error",
        status === "REFUNDED" && "bg-info-surface text-info",
        !["CAPTURED", "FAILED", "REFUNDED"].includes(status) &&
          "bg-background-subtle text-text-muted",
      )}
    >
      {displayStatus(status)}
    </span>
  );
}

function methodDetailText(row: FinancePaymentItem): string {
  if (row.status === "FAILED") {
    return row.failureReason || row.failureCode || "Gateway declined";
  }
  if (row.upiRrn) return `Ref ${row.upiRrn}`;
  if (row.cardLast4) return `${row.cardNetwork ?? "Card"} ···· ${row.cardLast4}`;
  if (row.provider === "WALLET") return "Internal ledger";
  return row.provider;
}

export function FinancePaymentsView() {
  const [date, setDate] = React.useState<string>(() => todayYmd());
  const [search, setSearch] = React.useState("");
  const [method, setMethod] = React.useState("ALL");
  const [status, setStatus] = React.useState("ALL");
  const [gateway, setGateway] = React.useState("ALL");
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<FinancePaymentsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await FinanceApi.getPayments({
        date,
        q: search.trim() || undefined,
        method,
        status,
        gateway,
        page,
        limit: 25,
      });
      setData(res);
    } catch (err: any) {
      setError(err?.message ?? "Failed to load payments");
    } finally {
      setLoading(false);
    }
  }, [date, gateway, method, page, search, status]);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 180);
    return () => clearTimeout(t);
  }, [load]);

  const kpis = data?.kpis;
  const items = data?.items ?? [];
  const total = data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / 25));

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <FinanceModuleHeader
        overline={`FINANCE · ${date} · ${(kpis?.totalAttempts ?? 0).toLocaleString("en-IN")} ATTEMPTS`}
        title="Payments"
        actions={
          <>
            <input
              type="date"
              aria-label="Payments date"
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
                await FinanceApi.exportPaymentsCsv({
                  date,
                  q: search.trim() || undefined,
                  method,
                  status,
                  gateway,
                });
                setNotice("Exported payment attempts to CSV");
                setTimeout(() => setNotice(null), 2400);
              }}
            >
              Export CSV
            </Button>
            <Button asChild size="compact">
              <a
                href="https://dashboard.razorpay.com"
                target="_blank"
                rel="noreferrer"
              >
                Open Razorpay dashboard
              </a>
            </Button>
          </>
        }
      />

      <FinanceTabBar active="payments" />

      {notice && (
        <div className="rounded-xl border border-info/30 bg-info-surface px-4 py-2.5 text-[13px] font-bold text-info">
          {notice}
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

      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Collected
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {loading ? "—" : formatPaiseInr(kpis?.collectedPaise ?? 0)}
          </span>
          <span className="text-[12px] text-text-muted">
            {(kpis?.capturedCount ?? 0).toLocaleString("en-IN")} payments · all
            methods
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Refunded
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {loading ? "—" : formatPaiseInr(kpis?.refundedPaise ?? 0)}
          </span>
          <span className="text-[12px] text-text-muted tnum">
            {kpis?.refundsCount ?? 0} refunds · net{" "}
            {formatPaiseInr(kpis?.netPaise ?? 0)}
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Gateway fees
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {loading ? "—" : `≈ ${formatPaiseInr(kpis?.feesPaise ?? 0)}`}
          </span>
          <span className="text-[12px] text-text-muted tnum">
            Razorpay {formatPaiseInr(kpis?.razorpayFeesPaise ?? 0)} · Wallet{" "}
            {formatPaiseInr(kpis?.walletFeesPaise ?? 0)}
          </span>
        </Card>

        <Card className="p-5 flex items-center justify-between gap-4">
          <div className="flex flex-col justify-between gap-2">
            <span className="text-[13px] font-medium text-text-muted">
              Failed-payment rate
            </span>
            <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
              {loading ? "—" : `${kpis?.failedRatePercent ?? 0}%`}
            </span>
            <span className="text-[12px] font-semibold text-text-muted tnum">
              {kpis?.failedCount ?? 0} of {kpis?.totalAttempts ?? 0}
            </span>
          </div>

          <div className="flex flex-col gap-1.5 min-w-[105px] text-[11px] tnum">
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-muted">UPI</span>
              <span className="font-bold text-text">
                {kpis?.failedByMethod.upiPercent ?? 0}%
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-muted">Card</span>
              <span className="font-bold text-text">
                {kpis?.failedByMethod.cardPercent ?? 0}%
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-muted">Wallet</span>
              <span className="font-bold text-text">
                {kpis?.failedByMethod.walletPercent ?? 0}%
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Filter + Transactions Table */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-border flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center flex-1 min-w-[230px]">
            <BruviIcon
              name="search"
              size={15}
              className="pointer-events-none absolute left-3 text-text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Payment ID, UPI ref or last 4"
              className="h-9 w-full pl-9 pr-3 rounded-lg border border-border-input bg-white text-[13px] text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-focus"
            />
          </div>

          <select
            aria-label="Filter by method"
            value={method}
            onChange={(e) => {
              setMethod(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-border-input bg-white text-[12px] font-bold text-text cursor-pointer"
          >
            <option value="ALL">Method: All</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="WALLET">Wallet</option>
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border-2 border-primary bg-white text-[12px] font-bold text-text cursor-pointer"
          >
            <option value="ALL">Status: All</option>
            <option value="CAPTURED">Captured</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
            <option value="PENDING">Pending</option>
          </select>

          <select
            aria-label="Filter by gateway"
            value={gateway}
            onChange={(e) => {
              setGateway(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-border-input bg-white text-[12px] font-bold text-text cursor-pointer"
          >
            <option value="ALL">Gateway: All</option>
            <option value="RAZORPAY">Razorpay</option>
            <option value="WALLET">BRUVI Wallet</option>
            <option value="MOCK">Mock</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setMethod("ALL");
              setStatus("ALL");
              setGateway("ALL");
              setPage(1);
            }}
            className="h-9 px-2 text-[12px] font-bold text-primary hover:underline cursor-pointer"
          >
            Clear
          </button>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-background-subtle/50 text-left text-[11px] font-bold uppercase tracking-wider text-text-muted">
                <th className="py-3 pl-5 pr-2">Time</th>
                <th className="py-3 px-2">Payment ID</th>
                <th className="py-3 px-2">Order</th>
                <th className="py-3 px-2">Store</th>
                <th className="py-3 px-2">Method</th>
                <th className="py-3 px-2 text-right">Amount</th>
                <th className="py-3 px-2 text-right">Fee</th>
                <th className="py-3 px-2">Status</th>
                <th className="py-3 pl-2 pr-5">Gateway</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-background-subtle/60 transition-colors"
                >
                  <td className="py-3.5 pl-5 pr-2 text-[12px] text-text-muted tnum whitespace-nowrap">
                    {new Date(row.createdAt).toLocaleTimeString("en-IN", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="py-3.5 px-2 text-[13px] font-bold text-text tnum whitespace-nowrap">
                    {row.paymentId}
                  </td>
                  <td className="py-3.5 px-2 text-[13px] font-extrabold text-primary whitespace-nowrap">
                    <Link href="/orders" className="hover:underline">
                      {row.orderNumber}
                    </Link>
                  </td>
                  <td className="py-3.5 px-2 text-[13px] font-medium text-text-secondary whitespace-nowrap">
                    {row.storeName}
                  </td>
                  <td className="py-3.5 px-2">
                    <p className="text-[13px] font-bold text-text">
                      {row.method}
                    </p>
                    <p
                      className={cn(
                        "text-[11px]",
                        row.status === "FAILED"
                          ? "text-error font-semibold"
                          : "text-text-muted",
                      )}
                    >
                      {methodDetailText(row)}
                    </p>
                  </td>
                  <td className="py-3.5 px-2 text-right text-[13px] font-extrabold text-text tnum whitespace-nowrap">
                    {formatPaiseInr(row.amountPaise, 2)}
                  </td>
                  <td className="py-3.5 px-2 text-right text-[12px] text-text-muted tnum whitespace-nowrap">
                    {row.feePaise === null
                      ? "—"
                      : formatPaiseInr(row.feePaise, 2)}
                  </td>
                  <td className="py-3.5 px-2">
                    <PaymentStatusPill status={row.status} />
                  </td>
                  <td className="py-3.5 pl-2 pr-5 text-[12px] font-medium text-text-secondary whitespace-nowrap">
                    {row.provider}
                  </td>
                </tr>
              ))}
              {!loading && items.length === 0 && (
                <TableEmptyRow
                  colSpan={9}
                  title="No payment attempts match these filters"
                  description="No transactions match your selected date, method, status, gateway, or search query."
                  actionLabel="Clear all filters"
                  onAction={() => {
                    setSearch("");
                    setMethod("ALL");
                    setStatus("ALL");
                    setGateway("ALL");
                    setPage(1);
                  }}
                />
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 border-t border-border flex items-center justify-between text-[12px] text-text-muted">
          <span>
            {total === 0
              ? "0 attempts"
              : `${(page - 1) * 25 + 1}–${Math.min(page * 25, total)} of ${total.toLocaleString("en-IN")} attempts · newest first`}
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
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="disabled:text-text-muted/50 text-text hover:text-primary cursor-pointer"
            >
              Next →
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
