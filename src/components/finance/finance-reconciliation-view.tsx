"use client";

import * as React from "react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  FinanceModuleHeader,
  FinanceTabBar,
} from "@/components/finance/finance-header-and-tabs";
import { FinanceApi, formatPaiseInr } from "@/lib/api/finance";
import type { FinanceReconciliationResponse } from "@/types/finance";
import { cn } from "@/lib/utils/cn";

function yesterdayYmd(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000 - 86_400_000);
  return ist.toISOString().slice(0, 10);
}

export function FinanceReconciliationView() {
  const [date, setDate] = React.useState<string>(() => yesterdayYmd());
  const [data, setData] = React.useState<FinanceReconciliationResponse | null>(
    null,
  );
  const [loading, setLoading] = React.useState(true);
  const [resolving, setResolving] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Record settlement batch modal state
  const [batchModalOpen, setBatchModalOpen] = React.useState(false);
  const [batchProvider, setBatchProvider] = React.useState<
    "RAZORPAY_UPI" | "RAZORPAY_CARD" | "PINE_LABS_CARD" | "CASH_DEPOSIT" | "BRUVI_WALLET" | "MEAL_CARD"
  >("RAZORPAY_UPI");
  const [batchUtr, setBatchUtr] = React.useState("");
  const [batchNetInr, setBatchNetInr] = React.useState("");
  const [batchFeesInr, setBatchFeesInr] = React.useState("0");
  const [batchSettledInr, setBatchSettledInr] = React.useState("");
  const [savingBatch, setSavingBatch] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await FinanceApi.getReconciliation(date);
      setData(res);
    } catch (err: any) {
      setError(err?.message ?? "Failed to load reconciliation");
    } finally {
      setLoading(false);
    }
  }, [date]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const varianceBatch = data?.providers.find(
    (p) => p.status === "VARIANCE" || p.unmatchedTxCount > 0,
  );

  const handleResolve = async () => {
    if (!varianceBatch) return;
    setResolving(true);
    setError(null);
    try {
      const res = await FinanceApi.resolveReconciliation(
        varianceBatch.id,
        "Matched and resolved by Finance",
      );
      setNotice(
        `Resolved ${res.resolvedVariances} variance(s) for ${varianceBatch.providerLabel}.`,
      );
      await load();
    } catch (err: any) {
      setError(err?.message ?? "Failed to resolve reconciliation");
    } finally {
      setResolving(false);
    }
  };

  const s = data?.summary;
  const resolved = s?.allResolved ?? false;
  const variancePaise = s?.variancePaise ?? 0;
  const totalTx = (s?.matchedTxCount ?? 0) + (s?.unmatchedTxCount ?? 0);
  const matchRate =
    totalTx > 0
      ? (((s?.matchedTxCount ?? 0) / totalTx) * 100).toFixed(2)
      : "100.00";
  const openVariances = (data?.variances ?? []).filter(
    (v) => v.status === "OPEN",
  );

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <FinanceModuleHeader
        overline={`FINANCE · BUSINESS DATE ${date}`}
        title={`Reconciliation · ${date}`}
        actions={
          <>
            <input
              type="date"
              aria-label="Reconciliation business date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 px-3 rounded-lg border border-border-input bg-white text-[12px] font-bold text-text"
            />
            <Button
              variant="workspace"
              size="compact"
              disabled={syncing}
              onClick={async () => {
                setSyncing(true);
                setError(null);
                try {
                  const res = await FinanceApi.syncRazorpay(date);
                  setNotice(
                    `Synced Razorpay (${res.settlementsFetched} settlements, ${res.reconItemsFetched} items, ${res.unmatchedCount} unmatched).`,
                  );
                  await load();
                } catch (err: any) {
                  setError(err?.message ?? "Razorpay sync failed");
                } finally {
                  setSyncing(false);
                }
              }}
            >
              {syncing ? "Syncing..." : "Sync Razorpay"}
            </Button>
            <Button
              variant="workspace"
              size="compact"
              onClick={() => setBatchModalOpen(true)}
            >
              Record batch
            </Button>
            <Button
              variant="workspace"
              size="compact"
              onClick={async () => {
                await FinanceApi.exportReconciliationCsv(date);
                setNotice(`Exported ${date} reconciliation report`);
              }}
            >
              Export
            </Button>
            <Button
              size="compact"
              disabled={!varianceBatch || resolving}
              onClick={() => void handleResolve()}
            >
              {resolving
                ? "Resolving..."
                : varianceBatch
                  ? "Mark resolved"
                  : "Resolved"}
            </Button>
          </>
        }
      />

      <FinanceTabBar active="reconciliation" />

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

      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Expected settlement
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {loading ? "—" : formatPaiseInr(s?.expectedPaise ?? 0)}
          </span>
          <span className="text-[12px] text-text-muted tnum">
            Net {formatPaiseInr(s?.netSalesPaise ?? 0)} − fees{" "}
            {formatPaiseInr(s?.feesAdjPaise ?? 0)}
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Settled
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {loading ? "—" : formatPaiseInr(s?.settledPaise ?? 0)}
          </span>
          <span className="text-[12px] text-text-muted">
            {data?.providers.length ?? 0} providers
          </span>
        </Card>

        <Card
          className={cn(
            "p-5 flex flex-col justify-between gap-2",
            variancePaise === 0 || resolved
              ? "bg-success-surface border-success/30"
              : "bg-error-surface/70 border-error/30",
          )}
        >
          <span
            className={cn(
              "text-[13px] font-bold",
              variancePaise === 0 || resolved ? "text-success" : "text-error",
            )}
          >
            Variance
          </span>
          <span
            className={cn(
              "text-price-l font-display font-extrabold tracking-[-0.96px] tnum",
              variancePaise === 0 || resolved ? "text-success" : "text-error",
            )}
          >
            {variancePaise === 0
              ? "₹0"
              : `${variancePaise < 0 ? "−" : "+"}${formatPaiseInr(Math.abs(variancePaise))}`}
          </span>
          <span
            className={cn(
              "text-[12px] font-medium",
              variancePaise === 0 || resolved ? "text-success" : "text-error",
            )}
          >
            {variancePaise === 0 || resolved
              ? "All batches matched"
              : `${s?.unmatchedTxCount ?? 0} unmatched item(s)`}
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Transactions
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
              {(s?.matchedTxCount ?? 0).toLocaleString("en-IN")}
            </span>
            <span className="text-[13px] font-medium text-text-muted">
              matched
            </span>
          </div>
          <span
            className={cn(
              "text-[12px] font-semibold tnum",
              (s?.unmatchedTxCount ?? 0) === 0 ? "text-success" : "text-error",
            )}
          >
            {s?.unmatchedTxCount ?? 0} unmatched · {matchRate}% auto-matched
          </span>
        </Card>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-5 items-start">
        <Card className="overflow-hidden">
          <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-sans text-[16px] font-extrabold text-text">
              Expected vs settled by provider
            </h2>
            <span className="text-[12px] text-text-muted">
              Sales date {date}
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse">
              <thead>
                <tr className="border-b border-border bg-background-subtle/50 text-left text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  <th className="py-3 pl-5 pr-2">Provider</th>
                  <th className="py-3 px-2 text-right">Net sales</th>
                  <th className="py-3 px-2 text-right">Fees/adj.</th>
                  <th className="py-3 px-2 text-right">Expected</th>
                  <th className="py-3 px-2 text-right">Settled</th>
                  <th className="py-3 px-2 text-right">Var.</th>
                  <th className="py-3 pl-2 pr-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(data?.providers ?? []).length === 0 && !loading && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-8 text-center text-[13px] text-text-muted"
                    >
                      No settlement batches recorded for {date}.
                    </td>
                  </tr>
                )}
                {(data?.providers ?? []).map((row) => {
                  const isUnmatched =
                    row.status === "VARIANCE" || row.unmatchedTxCount > 0;
                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        "transition-colors",
                        isUnmatched
                          ? "bg-error-surface/60"
                          : "hover:bg-background-subtle/60",
                      )}
                    >
                      <td className="py-3.5 pl-5 pr-2">
                        <p className="text-[13px] font-bold text-text">
                          {row.providerLabel}
                        </p>
                        <p className="text-[11px] text-text-muted">
                          {row.utrNumber ? `UTR ${row.utrNumber} · ` : ""}
                          {row.subtitle}
                        </p>
                      </td>
                      <td className="py-3.5 px-2 text-right text-[13px] font-semibold text-text tnum">
                        {formatPaiseInr(row.netSalesPaise)}
                      </td>
                      <td className="py-3.5 px-2 text-right text-[12px] text-text-muted tnum">
                        {formatPaiseInr(row.feesAdjPaise)}
                      </td>
                      <td className="py-3.5 px-2 text-right text-[13px] font-semibold text-text tnum">
                        {formatPaiseInr(row.expectedPaise)}
                      </td>
                      <td className="py-3.5 px-2 text-right text-[13px] font-extrabold text-text tnum">
                        {formatPaiseInr(row.settledPaise)}
                      </td>
                      <td
                        className={cn(
                          "py-3.5 px-2 text-right text-[13px] font-extrabold tnum",
                          row.variancePaise !== 0
                            ? "text-error"
                            : "text-text-muted",
                        )}
                      >
                        {row.variancePaise === 0
                          ? "₹0"
                          : `${row.variancePaise < 0 ? "−" : "+"}${formatPaiseInr(Math.abs(row.variancePaise))}`}
                      </td>
                      <td className="py-3.5 pl-2 pr-5 text-right">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap",
                            isUnmatched
                              ? "bg-error-surface text-error"
                              : "bg-success-surface text-success",
                          )}
                        >
                          {row.status === "RESOLVED"
                            ? "Resolved"
                            : isUnmatched
                              ? `${row.unmatchedTxCount} unmatched`
                              : "Matched"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Right: Variance Trace */}
        <Card className="p-5 flex flex-col gap-4">
          <div>
            <h2 className="font-sans text-[16px] font-extrabold text-text">
              Variance trace
            </h2>
            <p className="text-[12px] text-text-muted mt-1 leading-relaxed">
              Unmatched gateway deductions or pending ledger confirmations for{" "}
              {date}.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {(data?.variances ?? []).length === 0 && (
              <p className="py-4 text-[12px] text-text-muted text-center">
                No variances traced for {date}.
              </p>
            )}
            {(data?.variances ?? []).map((tr) => (
              <div
                key={tr.id}
                className="rounded-xl bg-background-subtle border border-border p-3.5 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-extrabold text-text">
                    {tr.orderNumber} · {tr.storeName}
                  </span>
                  <span className="font-extrabold text-text tnum">
                    {formatPaiseInr(Math.abs(tr.amountPaise))}
                  </span>
                </div>
                {tr.externalRef && (
                  <p className="text-[11px] text-text-muted font-mono">
                    {tr.externalRef}
                  </p>
                )}
                <span
                  className={cn(
                    "self-start inline-flex items-center rounded-md px-2 py-1 text-[11px] font-bold",
                    tr.status === "RESOLVED"
                      ? "bg-success-surface text-success"
                      : "bg-warning-surface text-warning",
                  )}
                >
                  Ledger: {tr.ledgerStatus} · Gateway: {tr.gatewayStatus}
                </span>
              </div>
            ))}
          </div>

          <Button
            size="compact"
            disabled={openVariances.length === 0 || resolving}
            onClick={() => void handleResolve()}
          >
            {openVariances.length === 0
              ? "All variances resolved"
              : `Match ${openVariances.length} & resolve`}
          </Button>
        </Card>
      </div>

      {batchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 flex flex-col gap-4 bg-white">
            <div className="flex items-center justify-between">
              <h3 className="font-sans text-[17px] font-extrabold text-text">
                Record settlement batch
              </h3>
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="text-[13px] font-bold text-text-muted hover:text-text cursor-pointer"
              >
                Close
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const netPaise = Math.round(Number(batchNetInr) * 100);
                const feesPaise = Math.round(Number(batchFeesInr || 0) * 100);
                const expectedPaise = netPaise - feesPaise;
                const settledPaise = Math.round(Number(batchSettledInr) * 100);
                setSavingBatch(true);
                setError(null);
                try {
                  const labels: Record<string, string> = {
                    RAZORPAY_UPI: "Razorpay · UPI",
                    RAZORPAY_CARD: "Razorpay · Cards",
                    PINE_LABS_CARD: "Pine Labs · Cards",
                    CASH_DEPOSIT: "Cash deposits",
                    BRUVI_WALLET: "BRUVI Wallet",
                    MEAL_CARD: "Meal cards",
                  };
                  await FinanceApi.upsertSettlementBatch({
                    businessDate: date,
                    settlementDate: date,
                    provider: batchProvider,
                    providerLabel: labels[batchProvider] ?? batchProvider,
                    utrNumber: batchUtr.trim() || undefined,
                    netSalesPaise: netPaise,
                    feesAdjPaise: feesPaise,
                    expectedPaise,
                    settledPaise,
                  });
                  setBatchModalOpen(false);
                  setNotice("Settlement batch recorded.");
                  await load();
                } catch (err: any) {
                  setError(err?.message ?? "Failed to record batch");
                } finally {
                  setSavingBatch(false);
                }
              }}
              className="flex flex-col gap-3"
            >
              <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                Provider
                <select
                  value={batchProvider}
                  onChange={(e) => setBatchProvider(e.target.value as any)}
                  className="h-9 px-3 rounded-lg border border-border-input bg-white text-[13px] font-normal"
                >
                  <option value="RAZORPAY_UPI">Razorpay · UPI</option>
                  <option value="RAZORPAY_CARD">Razorpay · Cards</option>
                  <option value="PINE_LABS_CARD">Pine Labs · Cards</option>
                  <option value="CASH_DEPOSIT">Cash deposits</option>
                  <option value="BRUVI_WALLET">BRUVI Wallet</option>
                  <option value="MEAL_CARD">Meal cards</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                UTR / Reference (optional)
                <input
                  type="text"
                  value={batchUtr}
                  onChange={(e) => setBatchUtr(e.target.value)}
                  placeholder="UTR4290..."
                  className="h-9 px-3 rounded-lg border border-border-input text-[13px] font-normal"
                />
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                  Net sales (₹)
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={batchNetInr}
                    onChange={(e) => setBatchNetInr(e.target.value)}
                    className="h-9 px-2.5 rounded-lg border border-border-input text-[13px] font-normal"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                  Fees (₹)
                  <input
                    type="number"
                    step="0.01"
                    value={batchFeesInr}
                    onChange={(e) => setBatchFeesInr(e.target.value)}
                    className="h-9 px-2.5 rounded-lg border border-border-input text-[13px] font-normal"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-bold text-text">
                  Settled (₹)
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={batchSettledInr}
                    onChange={(e) => setBatchSettledInr(e.target.value)}
                    className="h-9 px-2.5 rounded-lg border border-border-input text-[13px] font-normal"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="workspace"
                  size="compact"
                  onClick={() => setBatchModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="compact" disabled={savingBatch}>
                  {savingBatch ? "Saving..." : "Save batch"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
