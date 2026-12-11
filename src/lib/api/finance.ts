import { apiClient } from "@/lib/api/client";
import type {
  FinanceOverviewResponse,
  FinancePaymentsResponse,
  FinanceReconciliationResponse,
  FinanceRefundsResponse,
  FinanceSettlementsResponse,
  FinanceTaxReportResponse,
} from "@/types/finance";

export function formatPaiseInr(paise: number, decimals = 0): string {
  const inr = paise / 100;
  return `₹${inr.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export async function downloadFinanceFile(
  endpoint: string,
  filename: string,
  params?: Record<string, string | number | boolean | undefined>,
): Promise<void> {
  const blob = await apiClient.get<Blob>(endpoint, {
    params,
    responseType: "blob",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const FinanceApi = {
  getOverview(date?: string) {
    return apiClient.get<FinanceOverviewResponse>("/admin/finance/overview", {
      params: date ? { date } : undefined,
    });
  },

  exportOverviewCsv(date?: string) {
    return downloadFinanceFile(
      "/admin/finance/overview/export.csv",
      `finance-overview-${date ?? "today"}.csv`,
      date ? { date } : undefined,
    );
  },

  getPayments(params: {
    date?: string;
    q?: string;
    method?: string;
    status?: string;
    gateway?: string;
    page?: number;
    limit?: number;
  }) {
    return apiClient.get<FinancePaymentsResponse>("/admin/finance/payments", {
      params,
    });
  },

  exportPaymentsCsv(params: {
    date?: string;
    q?: string;
    method?: string;
    status?: string;
    gateway?: string;
  }) {
    return downloadFinanceFile(
      "/admin/finance/payments/export.csv",
      `payments-${params.date ?? "today"}.csv`,
      params,
    );
  },

  getRefunds(params: {
    date?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    return apiClient.get<FinanceRefundsResponse>("/admin/finance/refunds", {
      params,
    });
  },

  createRefund(payload: {
    orderRef: string;
    amountPaise: number;
    destination: "ORIGINAL" | "WALLET";
    reasonCode: string;
    note?: string;
    idempotencyKey: string;
  }) {
    return apiClient.post<{ queued: boolean; request?: unknown; refund?: unknown }>(
      "/admin/finance/refunds",
      payload,
    );
  },

  decideRefundRequest(
    id: string,
    payload: { approved: boolean; rejectionReason?: string },
  ) {
    return apiClient.post<{ status: string }>(
      `/admin/finance/refund-requests/${encodeURIComponent(id)}/decision`,
      payload,
    );
  },

  exportRefundsCsv(params: { date?: string; status?: string }) {
    return downloadFinanceFile(
      "/admin/finance/refunds/export.csv",
      `refunds-${params.date ?? "today"}.csv`,
      params,
    );
  },

  getReconciliation(date?: string) {
    return apiClient.get<FinanceReconciliationResponse>(
      "/admin/finance/reconciliation",
      { params: date ? { date } : undefined },
    );
  },

  resolveReconciliation(batchId: string, note?: string) {
    return apiClient.post<{ batchId: string; status: string; resolvedVariances: number }>(
      `/admin/finance/reconciliation/${encodeURIComponent(batchId)}/resolve`,
      { note },
    );
  },

  exportReconciliationCsv(date?: string) {
    return downloadFinanceFile(
      "/admin/finance/reconciliation/export.csv",
      `reconciliation-${date ?? "latest"}.csv`,
      date ? { date } : undefined,
    );
  },

  getSettlements(params: {
    date?: string;
    city?: string;
    varianceOnly?: boolean;
  }) {
    return apiClient.get<FinanceSettlementsResponse>(
      "/admin/finance/settlements",
      { params },
    );
  },

  approveDayClose(businessDate: string) {
    return apiClient.post<{ businessDate: string; approvedCount: number }>(
      "/admin/finance/settlements/approve",
      { businessDate },
    );
  },

  exportSettlementsCsv(params: {
    date?: string;
    city?: string;
    varianceOnly?: boolean;
  }) {
    return downloadFinanceFile(
      "/admin/finance/settlements/export.csv",
      `store-settlements-${params.date ?? "latest"}.csv`,
      params,
    );
  },

  getTaxReport(month?: string) {
    return apiClient.get<FinanceTaxReportResponse>("/admin/finance/tax", {
      params: month ? { month } : undefined,
    });
  },

  upsertGstFiling(payload: {
    periodMonth: string;
    returnType: "GSTR1" | "GSTR3B";
    dueDate: string;
    status: "NOT_STARTED" | "DRAFT" | "FILED";
    totalGstPaise?: number;
    arnNumber?: string;
  }) {
    return apiClient.patch<{ id: string; status: string }>(
      "/admin/finance/tax/filings",
      payload,
    );
  },

  downloadGstr1Json(month?: string) {
    return downloadFinanceFile(
      "/admin/finance/tax/gstr1.json",
      `gstr1-${month ?? "current"}.json`,
      month ? { month } : undefined,
    );
  },

  exportTaxCsv(month?: string) {
    return downloadFinanceFile(
      "/admin/finance/tax/summary.csv",
      `gst-summary-${month ?? "current"}.csv`,
      month ? { month } : undefined,
    );
  },

  getPaymentProviders() {
    return apiClient.get<
      Array<{
        id: string;
        initial: string;
        name: string;
        subtitle: string;
        settles: string;
        /** N/A: no connector for this provider in this workspace. */
        status: "Live" | "Disabled" | "Enabled" | "N/A";
        merchantId: string | null;
        keyId: string | null;
        lastRotated: string | null;
        webhookStatus: string | null;
        settlementAccount: string | null;
        testMode: boolean;
      }>
    >("/admin/finance/payment-providers");
  },

  updatePaymentProvider(
    id: string,
    payload: {
      status?: "Live" | "Disabled" | "Enabled";
      testMode?: boolean;
      settlementAccount?: string;
      merchantId?: string;
      rotateSecret?: boolean;
    },
  ) {
    return apiClient.patch<{
      id: string;
      status: "Live" | "Disabled" | "Enabled";
      testMode: boolean;
      keyId: string;
      lastRotated: string;
    }>(`/admin/finance/payment-providers/${encodeURIComponent(id)}`, payload);
  },

  getHsnMappings() {
    return apiClient.get<
      Array<{
        id: string;
        category: string;
        subtitle: string;
        code: string;
        rate: string;
        itc: string;
      }>
    >("/admin/finance/hsn-mappings");
  },

  recordShiftClose(payload: {
    outletId: string;
    businessDate: string;
    shiftName: string;
    deviceCode: string;
    closedByName?: string;
    cashExpectedPaise: number;
    cashCountedPaise: number;
    note?: string;
  }) {
    return apiClient.post<{ id: string }>("/admin/finance/settlements/shifts", payload);
  },

  upsertSettlementBatch(payload: {
    businessDate: string;
    settlementDate: string;
    provider: "RAZORPAY_UPI" | "RAZORPAY_CARD" | "PINE_LABS_CARD" | "CASH_DEPOSIT" | "BRUVI_WALLET" | "MEAL_CARD";
    providerLabel: string;
    subtitle?: string;
    utrNumber?: string;
    netSalesPaise: number;
    feesAdjPaise: number;
    expectedPaise: number;
    settledPaise: number;
  }) {
    return apiClient.post<{ id: string }>("/admin/finance/reconciliation/batches", payload);
  },

  syncRazorpay(date?: string) {
    return apiClient.post<{
      batchId: string;
      settlementsFetched: number;
      reconItemsFetched: number;
      unmatchedCount: number;
    }>("/admin/finance/reconciliation/sync-razorpay", date ? { date } : {});
  },

  syncRefundStatus(refundId: string) {
    return apiClient.post<{
      id: string;
      status: string;
      razorpayStatus: string;
    }>(`/admin/finance/refunds/${encodeURIComponent(refundId)}/sync`, {});
  },

  generateRiderPayoutRun(payload?: { weekStart?: string; weekEnd?: string }) {
    return apiClient.post<{ runId: string; status: string; totalDrops?: number }>(
      "/admin/finance/rider-payouts/generate",
      payload ?? {},
    );
  },

  getGstRegistrations() {
    return apiClient.get<
      Array<{
        id: string;
        state: string;
        subtitle: string;
        gstin: string;
        pan: string;
        sites: string;
        status: string;
      }>
    >("/admin/finance/gst-registrations");
  },

  getGstRegistrationContext() {
    return apiClient.get<{
      legalName: string | null;
      pan: string | null;
      stores: Array<{ id: string; name: string; city: string | null; state: string | null }>;
    }>("/admin/finance/gst-registrations/context");
  },

  createGstRegistration(payload: {
    stateName: string;
    subtitle?: string;
    gstin: string;
    sitesLabel?: string;
  }) {
    return apiClient.post<{
      id: string;
      state: string;
      subtitle: string;
      gstin: string;
      sites: string;
      status: string;
    }>("/admin/finance/gst-registrations", payload);
  },

  getRiderPayouts(store?: string) {
    return apiClient.get<{
      run: {
        id: string;
        weekStart: string;
        weekEnd: string;
        status: "DRAFT" | "APPROVED" | "PAID";
        totalPaise: number;
        totalDrops: number;
        ridersCount: number;
        approvedAt: string | null;
      } | null;
      items: Array<{
        id: string;
        riderId: string;
        riderName: string;
        store: string;
        drops: number;
        basePaise: number;
        surgePaise: number;
        tipsPaise: number;
        deductionsPaise: number;
        netPaise: number;
        upiVpa: string;
        status: "PENDING" | "APPROVED" | "PAID";
      }>;
    }>("/admin/finance/rider-payouts", {
      params: store && store !== "All" ? { store } : undefined,
    });
  },

  approveRiderPayoutRun(runId: string) {
    return apiClient.post<{ id: string; status: string }>(
      "/admin/finance/rider-payouts/approve",
      { runId },
    );
  },

  exportRiderPayoutsCsv(store?: string) {
    return downloadFinanceFile(
      "/admin/finance/rider-payouts/export.csv",
      `rider-payouts-${store && store !== "All" ? store : "all"}.csv`,
      store && store !== "All" ? { store } : undefined,
    );
  },
};
