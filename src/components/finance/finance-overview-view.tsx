"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  FinanceModuleHeader,
  FinanceTabBar,
} from "@/components/finance/finance-header-and-tabs";
import { FinanceApi, formatPaiseInr } from "@/lib/api/finance";
import type { FinanceOverviewResponse } from "@/types/finance";
import { cn } from "@/lib/utils/cn";

const MIX_COLOR_MAP: Record<string, string> = {
  UPI: "bg-primary",
  Card: "bg-accent",
  Cash: "bg-category-coffee",
  "BRUVI Wallet": "bg-category-matcha",
};

function todayYmd(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export function FinanceOverviewView() {
  const [date, setDate] = React.useState<string>(() => todayYmd());
  const [data, setData] = React.useState<FinanceOverviewResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [exporting, setExporting] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await FinanceApi.getOverview(date);
      setData(res);
    } catch (err: any) {
      setError(err?.message ?? "Failed to load finance overview");
    } finally {
      setLoading(false);
    }
  }, [date]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const sb = data?.salesBridge;
  const discountPct =
    sb && sb.grossPaise > 0
      ? ((sb.discountsPaise / sb.grossPaise) * 100).toFixed(1)
      : "0.0";

  const mix = data?.paymentMix ?? [];
  const mtd = data?.mtd;
  const prevDay = mtd?.prevDayNetPaise ?? 0;
  const prevAvg = mtd?.prevMonthDailyAvgPaise ?? 0;
  const runRateDiff =
    prevAvg > 0 ? (((prevDay - prevAvg) / prevAvg) * 100).toFixed(1) : null;

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <FinanceModuleHeader
        overline={`FINANCE · ${data?.date ?? date} · LIVE LEDGER`}
        title="Finance overview"
        actions={
          <>
            <input
              type="date"
              aria-label="Business date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 px-3 rounded-lg border border-border-input bg-white text-[12px] font-bold text-text"
            />
            <Button
              variant="workspace"
              size="compact"
              disabled={exporting}
              onClick={async () => {
                setExporting(true);
                try {
                  await FinanceApi.exportOverviewCsv(date);
                } finally {
                  setExporting(false);
                }
              }}
            >
              {exporting ? "Exporting..." : "Export CSV"}
            </Button>
            <Button asChild size="compact">
              <Link href="/finance/settlements">Open daily close</Link>
            </Button>
          </>
        }
      />

      <FinanceTabBar active="overview" />

      {error && (
        <div className="rounded-xl border border-error/30 bg-error-surface px-4 py-3 text-[13px] font-bold text-error flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className="underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4-Card Sales Bridge KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Gross sales
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {loading ? "—" : formatPaiseInr(sb?.grossPaise ?? 0)}
          </span>
          <span className="text-[12px] text-text-muted">
            {(sb?.ordersCount ?? 0).toLocaleString("en-IN")} orders · before
            discounts
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Discounts
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {loading ? "—" : `−${formatPaiseInr(sb?.discountsPaise ?? 0)}`}
          </span>
          <span className="text-[12px] text-text-muted">
            {discountPct}% of gross · coupons, Club, loyalty
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-muted">
            Refunds
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-text">
            {loading ? "—" : `−${formatPaiseInr(sb?.refundsPaise ?? 0)}`}
          </span>
          <span
            className={cn(
              "text-[12px] font-semibold",
              (sb?.failedRefundsCount ?? 0) > 0
                ? "text-warning"
                : "text-text-muted",
            )}
          >
            {sb?.refundsCount ?? 0} refunds
            {(sb?.failedRefundsCount ?? 0) > 0
              ? ` · ${sb?.failedRefundsCount} failed, retry due`
              : " · all on track"}
          </span>
        </Card>

        <Card className="bg-surface-inverse border-surface-inverse text-text-inverse p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-text-inverse-secondary">
            Net sales
          </span>
          <span className="text-price-l font-display font-extrabold tracking-[-0.96px] tnum text-white">
            {loading ? "—" : formatPaiseInr(sb?.netPaise ?? 0)}
          </span>
          <span className="text-[12px] text-text-inverse-muted tnum">
            {formatPaiseInr(sb?.grossPaise ?? 0)} −{" "}
            {formatPaiseInr(sb?.discountsPaise ?? 0)} −{" "}
            {formatPaiseInr(sb?.refundsPaise ?? 0)}
          </span>
        </Card>
      </div>

      {/* 3-Card Analytical Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Payment Mix */}
        <Card className="p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-[16px] font-extrabold text-text">
              Payment mix
            </h2>
            <span className="text-[12px] text-text-muted">
              Share of net · {date}
            </span>
          </div>

          <div className="h-3 w-full rounded-full overflow-hidden flex gap-0.5 bg-background-subtle">
            {mix.map((m) => (
              <div
                key={m.label}
                className={MIX_COLOR_MAP[m.label] ?? "bg-border-input"}
                style={{ width: `${m.percent}%` }}
                title={`${m.label}: ${m.percent}%`}
              />
            ))}
          </div>

          <div className="flex flex-col divide-y divide-border/70">
            {mix.length === 0 && !loading && (
              <p className="py-4 text-[12px] text-text-muted text-center">
                No captured payments for {date}.
              </p>
            )}
            {mix.map((m) => {
              const colorClass = MIX_COLOR_MAP[m.label] ?? "bg-border-input";
              return (
                <div
                  key={m.label}
                  className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-2 text-[13px]"
                >
                  <span className="inline-flex items-center gap-2 font-semibold text-text">
                    <span className={cn("h-2.5 w-2.5 rounded-full", colorClass)} />
                    {m.label}
                  </span>
                  <div className="flex items-center gap-4 tnum">
                    <span className="text-text-muted font-medium">
                      {m.percent}%
                    </span>
                    <span className="font-extrabold text-text w-24 text-right">
                      {formatPaiseInr(m.amountPaise)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Settlements */}
        <Card className="p-5 flex flex-col gap-4">
          <h2 className="font-sans text-[16px] font-extrabold text-text">
            Settlements
          </h2>

          <div className="rounded-xl bg-surface-brand p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-bold text-text">Razorpay · T+1</span>
              <span className="font-bold text-info">
                Due {data?.settlements.nextSettlementDate ?? "tomorrow"}
              </span>
            </div>
            <span className="text-price-m font-display font-extrabold text-text tnum mt-0.5">
              ≈ {formatPaiseInr(data?.settlements.razorpayNextPaise ?? 0)}
            </span>
            <span className="text-[11px] text-text-muted">
              UPI + app/kiosk cards so far, net of fees
            </span>
          </div>

          <div className="flex flex-col divide-y divide-border">
            <div className="py-3 pt-1 flex items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-bold text-text">
                  Pine Labs · T+1
                </p>
                <p className="text-[11px] text-text-muted">
                  Counter cards · {data?.settlements.nextSettlementDate ?? "next day"}
                </p>
              </div>
              <span className="text-[14px] font-extrabold text-text tnum">
                ≈ {formatPaiseInr(data?.settlements.pineLabsNextPaise ?? 0)}
              </span>
            </div>

            <div className="py-3 pb-0 flex items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-bold text-text">
                  Received on {date}
                </p>
                <p className="text-[11px] text-text-muted">
                  Settled batches · Razorpay + Pine Labs
                </p>
              </div>
              <span className="text-[14px] font-extrabold text-success tnum">
                {formatPaiseInr(data?.settlements.receivedTodayPaise ?? 0)}
              </span>
            </div>
          </div>
        </Card>

        {/* MTD Comparison */}
        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                {mtd?.monthLabel ?? "Month"} MTD
              </h2>
              <span className="text-[12px] text-text-muted">
                vs {mtd?.prevMonthLabel ?? "prior month"}
              </span>
            </div>
            <span className="text-price-l font-display font-extrabold text-text tnum mt-2">
              {formatPaiseInr(mtd?.mtdNetPaise ?? 0)}
            </span>
            <span className="text-[12px] text-text-muted">
              Net · month-to-date through {date}
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[12px] tnum">
                <span className="text-text-secondary font-medium">
                  Previous day net
                </span>
                <span className="font-extrabold text-text">
                  {formatPaiseInr(prevDay)}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-background-subtle overflow-hidden">
                <div className="h-full bg-primary rounded-full w-full" />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[12px] tnum">
                <span className="text-text-secondary font-medium">
                  {mtd?.prevMonthLabel ?? "Prior"} daily average
                </span>
                <span className="font-extrabold text-text">
                  {formatPaiseInr(prevAvg)}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-background-subtle overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full"
                  style={{
                    width: `${prevDay > 0 ? Math.min(100, Math.round((prevAvg / prevDay) * 100)) : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between text-[12px]">
            <span className="text-text-muted">
              {mtd?.prevMonthLabel ?? "Prior"} net{" "}
              {formatPaiseInr(mtd?.prevMonthNetPaise ?? 0)}
            </span>
            {runRateDiff !== null && (
              <span
                className={cn(
                  "font-bold tnum",
                  Number(runRateDiff) >= 0 ? "text-success" : "text-error",
                )}
              >
                {Number(runRateDiff) >= 0 ? "▲" : "▼"} {Math.abs(Number(runRateDiff))}% daily run-rate
              </span>
            )}
          </div>
        </Card>
      </div>

      {/* Needs Attention */}
      <Card className="p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-[16px] font-extrabold text-text">
            Needs attention
          </h2>
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-error text-white px-1.5 text-[11px] font-extrabold tnum">
            {data?.needsAttention.length ?? 0}
          </span>
        </div>

        {(data?.needsAttention.length ?? 0) === 0 ? (
          <p className="text-[13px] text-text-muted py-2">
            No open finance exceptions or pending approvals.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 divide-y md:divide-y-0 divide-border">
            {(data?.needsAttention ?? []).map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex items-center justify-between gap-3 border-b border-border/70 last:border-b-0"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 rounded-full shrink-0",
                      item.dotTone === "error" && "bg-error",
                      item.dotTone === "warning" && "bg-warning",
                      item.dotTone === "primary" && "bg-primary",
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-text truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-text-muted truncate">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <Link
                  href={item.actionHref}
                  className="text-[12px] font-bold text-primary hover:text-primary-pressed shrink-0"
                >
                  {item.actionLabel}
                </Link>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
