"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  FinanceModuleHeader,
  FinanceTabBar,
} from "@/components/finance/finance-header-and-tabs";
import { FinanceApi, formatPaiseInr } from "@/lib/api/finance";
import type { FinanceTaxReportResponse } from "@/types/finance";

function currentMonthYm(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 7);
}

export function TaxReportsView() {
  const [month, setMonth] = React.useState<string>(() => currentMonthYm());
  const [data, setData] = React.useState<FinanceTaxReportResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await FinanceApi.getTaxReport(month);
      setData(res);
    } catch (err: any) {
      setError(err?.message ?? "Failed to load GST report");
    } finally {
      setLoading(false);
    }
  }, [month]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleMarkFiled = async (
    periodMonth: string,
    returnType: "GSTR1" | "GSTR3B",
    dueDate: string,
    totalGstPaise: number,
  ) => {
    const arn = window.prompt(
      `Enter ARN (Acknowledgement Reference Number) for ${returnType} (${periodMonth.slice(0, 7)}) — optional:`,
      "",
    );
    if (arn === null) return;
    try {
      await FinanceApi.upsertGstFiling({
        periodMonth: periodMonth.slice(0, 7),
        returnType,
        dueDate,
        status: "FILED",
        totalGstPaise,
        arnNumber: arn.trim() || undefined,
      });
      setNotice(`Marked ${returnType} (${periodMonth.slice(0, 7)}) as Filed`);
      await load();
    } catch (err: any) {
      setError(err?.message ?? "Failed to update filing status");
    }
  };

  const totals = data?.totals;
  const byState = data?.byState ?? [];
  const bySac = data?.bySac ?? [];
  const filings = data?.filings ?? [];
  const einvoices = data?.einvoices;

  const sacTotalQty = bySac.reduce((s, r) => s + r.qty, 0);
  const sacTotalTaxable = bySac.reduce((s, r) => s + r.taxablePaise, 0);
  const sacTotalGst = bySac.reduce((s, r) => s + r.gstPaise, 0);

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <FinanceModuleHeader
        overline="FINANCE · GST · BRUVI COFFEE PVT LTD"
        title={`Tax reports · ${month}`}
        actions={
          <>
            <input
              type="month"
              aria-label="Tax period month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-9 px-3 rounded-lg border border-border-input bg-white text-[12px] font-bold text-text"
            />
            <Button
              variant="workspace"
              size="compact"
              onClick={async () => {
                await FinanceApi.downloadGstr1Json(month);
                setNotice(`Downloaded GSTR-1 JSON for ${month}`);
              }}
            >
              Download GSTR-1 JSON
            </Button>
            <Button
              size="compact"
              onClick={async () => {
                await FinanceApi.exportTaxCsv(month);
                setNotice(`Downloaded GST summary CSV for ${month}`);
              }}
            >
              Download GST summary
            </Button>
          </>
        }
      />

      <FinanceTabBar active="tax" />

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

      {/* 5-Card Tax KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-medium text-text-muted">
            Taxable value · {month}
          </span>
          <span className="text-price-m font-display font-extrabold tracking-[-0.72px] tnum text-text">
            {loading ? "—" : formatPaiseInr(totals?.taxablePaise ?? 0)}
          </span>
          <span className="text-[11px] text-text-muted">
            {(totals?.ordersCount ?? 0).toLocaleString("en-IN")} orders · F&amp;B
            at 5%
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-medium text-text-muted">
            CGST 2.5%
          </span>
          <span className="text-price-m font-display font-extrabold tracking-[-0.72px] tnum text-text">
            {loading ? "—" : formatPaiseInr(totals?.cgstPaise ?? 0)}
          </span>
          <span className="text-[11px] text-text-muted">
            No ITC (restaurant)
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-medium text-text-muted">
            SGST 2.5%
          </span>
          <span className="text-price-m font-display font-extrabold tracking-[-0.72px] tnum text-text">
            {loading ? "—" : formatPaiseInr(totals?.sgstPaise ?? 0)}
          </span>
          <span className="text-[11px] text-text-muted">
            Across {byState.length} states
          </span>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-medium text-text-muted">IGST</span>
          <span className="text-price-m font-display font-extrabold tracking-[-0.72px] text-text">
            {(totals?.igstPaise ?? 0) === 0
              ? "Nil"
              : formatPaiseInr(totals?.igstPaise ?? 0)}
          </span>
          <span className="text-[11px] text-text-muted">All intra-state</span>
        </Card>

        <Card className="bg-surface-inverse border-surface-inverse text-text-inverse p-5 flex flex-col justify-between gap-2">
          <span className="text-[12px] font-medium text-text-inverse-secondary">
            Total GST collected
          </span>
          <span className="text-price-m font-display font-extrabold tracking-[-0.72px] tnum text-white">
            {loading ? "—" : formatPaiseInr(totals?.totalGstPaise ?? 0)}
          </span>
          <span className="text-[11px] text-text-inverse-muted tnum">
            GSTR-3B payable by 20th
          </span>
        </Card>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-5 items-start">
        <div className="flex flex-col gap-5">
          <Card className="p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                By state GSTIN
              </h2>
              <button
                type="button"
                onClick={() => void FinanceApi.exportTaxCsv(month)}
                className="text-[12px] font-bold text-primary hover:underline cursor-pointer"
              >
                Download CSV
              </button>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse">
                <thead>
                  <tr className="border-b border-border text-left text-[11px] font-bold uppercase tracking-wider text-text-muted">
                    <th className="py-2.5 pr-2">State · GSTIN</th>
                    <th className="py-2.5 px-2 text-right">Taxable value</th>
                    <th className="py-2.5 px-2 text-right">CGST</th>
                    <th className="py-2.5 px-2 text-right">SGST</th>
                    <th className="py-2.5 pl-2 text-right">Total GST</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {byState.map((row) => (
                    <tr key={`${row.state}-${row.gstin}`}>
                      <td className="py-3 pr-2 text-[13px]">
                        <span className="font-bold text-text">
                          {row.state} · {row.storesCount}{" "}
                          {row.storesCount === 1 ? "store" : "stores"}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-text-muted">
                          {row.gstin}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right text-[13px] font-semibold text-text tnum">
                        {formatPaiseInr(row.taxablePaise)}
                      </td>
                      <td className="py-3 px-2 text-right text-[12px] text-text-secondary tnum">
                        {formatPaiseInr(row.cgstPaise)}
                      </td>
                      <td className="py-3 px-2 text-right text-[12px] text-text-secondary tnum">
                        {formatPaiseInr(row.sgstPaise)}
                      </td>
                      <td className="py-3 pl-2 text-right text-[13px] font-extrabold text-text tnum">
                        {formatPaiseInr(row.totalGstPaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-sans text-[16px] font-extrabold text-text">
                  HSN/SAC summary
                </h2>
                <span className="text-[12px] text-text-muted">
                  GSTR-1 Table 12 · B2B and B2C
                </span>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse">
                <thead>
                  <tr className="border-b border-border text-left text-[11px] font-bold uppercase tracking-wider text-text-muted">
                    <th className="py-2.5 pr-2">SAC · description</th>
                    <th className="py-2.5 px-2">Type</th>
                    <th className="py-2.5 px-2 text-right">Qty (NOS)</th>
                    <th className="py-2.5 px-2 text-right">Taxable value</th>
                    <th className="py-2.5 pl-2 text-right">GST 5%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {bySac.length === 0 && !loading && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-6 text-center text-[12px] text-text-muted"
                      >
                        No taxable supplies recorded for {month}.
                      </td>
                    </tr>
                  )}
                  {bySac.map((row) => (
                    <tr key={`${row.sac}-${row.type}`}>
                      <td className="py-3 pr-2 text-[13px]">
                        <span className="font-extrabold text-text tnum mr-2">
                          {row.sac}
                        </span>
                        <span className="text-text-secondary">
                          {row.description}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-[12px] font-semibold text-text-muted">
                        {row.type}
                      </td>
                      <td className="py-3 px-2 text-right text-[13px] font-semibold text-text tnum">
                        {row.qty.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-2 text-right text-[13px] font-semibold text-text tnum">
                        {formatPaiseInr(row.taxablePaise)}
                      </td>
                      <td className="py-3 pl-2 text-right text-[13px] font-extrabold text-text tnum">
                        {formatPaiseInr(row.gstPaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border font-extrabold text-[13px] text-text tnum">
                    <td className="py-3 pr-2">Total</td>
                    <td className="py-3 px-2" />
                    <td className="py-3 px-2 text-right">
                      {sacTotalQty.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-2 text-right">
                      {formatPaiseInr(sacTotalTaxable)}
                    </td>
                    <td className="py-3 pl-2 text-right">
                      {formatPaiseInr(sacTotalGst)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        </div>

        {/* Right: Filing Tracker + E-invoicing */}
        <div className="flex flex-col gap-5">
          <Card className="p-5 flex flex-col gap-3.5">
            <h2 className="font-sans text-[16px] font-extrabold text-text">
              Filing tracker
            </h2>

            <div className="flex flex-col divide-y divide-border">
              {filings.length === 0 && (
                <p className="py-3 text-[12px] text-text-muted">
                  No return filings scheduled for this period.
                </p>
              )}
              {filings.map((f) => (
                <div
                  key={f.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-[13px] font-bold text-text">
                      {f.returnType} · {f.periodMonth.slice(0, 7)}
                    </p>
                    <p className="text-[11px] text-text-muted tnum">
                      {f.status === "FILED" && f.filedAt
                        ? `Filed ${f.filedAt.slice(0, 10)}`
                        : `Due ${f.dueDate}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        f.status === "FILED"
                          ? "success"
                          : f.status === "DRAFT"
                            ? "warning"
                            : "outline"
                      }
                    >
                      {f.status === "FILED"
                        ? "Filed"
                        : f.status === "DRAFT"
                          ? "Draft"
                          : "Not started"}
                    </Badge>
                    {f.status !== "FILED" && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleMarkFiled(
                            f.periodMonth,
                            f.returnType,
                            f.dueDate,
                            f.totalGstPaise,
                          )
                        }
                        className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                      >
                        Mark filed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 flex flex-col gap-3.5">
            <div>
              <h2 className="font-sans text-[16px] font-extrabold text-text">
                E-invoicing
              </h2>
              <p className="text-[12px] text-text-muted">
                B2B catering invoices · IRN via NIC IRP
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-background-subtle p-3.5">
                <span className="block text-[11px] text-text-muted">
                  {month}
                </span>
                <span className="block text-price-m font-display font-extrabold text-text tnum mt-0.5">
                  {einvoices?.selectedMonthGenerated ?? 0} /{" "}
                  {einvoices?.selectedMonthTotal ?? 0}
                </span>
                <span className="text-[11px] font-bold text-success">
                  IRN generated
                </span>
              </div>

              <div className="rounded-xl bg-background-subtle p-3.5">
                <span className="block text-[11px] text-text-muted">
                  Current month
                </span>
                <span className="block text-price-m font-display font-extrabold text-text tnum mt-0.5">
                  {einvoices?.currentMonthGenerated ?? 0} /{" "}
                  {einvoices?.currentMonthTotal ?? 0}
                </span>
                <span className="text-[11px] font-bold text-warning">
                  {(einvoices?.currentMonthTotal ?? 0) -
                    (einvoices?.currentMonthGenerated ?? 0)}{" "}
                  IRN pending
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
