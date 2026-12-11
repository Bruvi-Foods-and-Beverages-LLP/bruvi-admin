export type FinanceSectionTab =
  | "overview"
  | "payments"
  | "refunds"
  | "reconciliation"
  | "settlements"
  | "tax";

export interface FinanceAttentionItem {
  id: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  actionHref: string;
  dotTone: "error" | "warning" | "primary";
}

export interface FinanceOverviewResponse {
  date: string;
  salesBridge: {
    grossPaise: number;
    discountsPaise: number;
    refundsPaise: number;
    netPaise: number;
    ordersCount: number;
    refundsCount: number;
    failedRefundsCount: number;
  };
  paymentMix: Array<{
    label: string;
    amountPaise: number;
    percent: number;
  }>;
  settlements: {
    razorpayNextPaise: number;
    pineLabsNextPaise: number;
    receivedTodayPaise: number;
    nextSettlementDate: string;
  };
  mtd: {
    monthLabel: string;
    prevMonthLabel: string;
    mtdNetPaise: number;
    prevDayNetPaise: number;
    prevMonthNetPaise: number;
    prevMonthDailyAvgPaise: number;
  };
  needsAttention: FinanceAttentionItem[];
}

export type PaymentAttemptStatus =
  | "CREATED"
  | "PENDING"
  | "CAPTURED"
  | "FAILED"
  | "EXPIRED"
  | "CANCELLED"
  | "REFUNDED";

export interface FinancePaymentItem {
  id: string;
  createdAt: string;
  paymentId: string;
  orderId: string;
  orderNumber: string;
  storeName: string;
  method: "UPI" | "CARD" | "WALLET" | "NETBANKING";
  provider: "RAZORPAY" | "PINE_LABS" | "WALLET" | "MOCK";
  upiRrn: string | null;
  cardLast4: string | null;
  cardNetwork: string | null;
  failureCode: string | null;
  failureReason: string | null;
  amountPaise: number;
  feePaise: number | null;
  status: PaymentAttemptStatus;
}

export interface FinancePaymentsResponse {
  date: string;
  kpis: {
    collectedPaise: number;
    capturedCount: number;
    refundedPaise: number;
    refundsCount: number;
    netPaise: number;
    feesPaise: number;
    razorpayFeesPaise: number;
    walletFeesPaise: number;
    totalAttempts: number;
    failedCount: number;
    failedRatePercent: number;
    failedByMethod: {
      upiPercent: number;
      cardPercent: number;
      walletPercent: number;
    };
  };
  items: FinancePaymentItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

export type RefundStatus = "PENDING" | "PROCESSING" | "SUCCEEDED" | "FAILED";

export interface FinanceRefundItem {
  id: string;
  refundNumber: string;
  orderId: string;
  orderNumber: string;
  storeName: string;
  reason: string;
  note: string | null;
  amountPaise: number;
  destination: "ORIGINAL" | "WALLET";
  status: RefundStatus;
  createdAt: string;
  slaTargetMinutes: number;
}

export interface FinanceRefundApprovalItem {
  id: string;
  requestNumber: string;
  orderId: string;
  orderNumber: string;
  storeName: string;
  reason: string;
  note: string | null;
  amountPaise: number;
  destination: "ORIGINAL" | "WALLET";
  slaDueAt: string;
  createdAt: string;
}

export interface FinanceRefundsResponse {
  date: string;
  summary: {
    totalPaise: number;
    totalCount: number;
    processedPaise: number;
    processedCount: number;
    initiatedPaise: number;
    initiatedCount: number;
    failedPaise: number;
    failedCount: number;
  };
  items: FinanceRefundItem[];
  approvalQueue: FinanceRefundApprovalItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface FinanceReconciliationResponse {
  businessDate: string;
  summary: {
    netSalesPaise: number;
    feesAdjPaise: number;
    expectedPaise: number;
    settledPaise: number;
    variancePaise: number;
    matchedTxCount: number;
    unmatchedTxCount: number;
    allResolved: boolean;
  };
  providers: Array<{
    id: string;
    provider: string;
    providerLabel: string;
    subtitle: string;
    utrNumber: string | null;
    netSalesPaise: number;
    feesAdjPaise: number;
    expectedPaise: number;
    settledPaise: number;
    variancePaise: number;
    matchedTxCount: number;
    unmatchedTxCount: number;
    status: "PENDING" | "MATCHED" | "VARIANCE" | "RESOLVED";
  }>;
  variances: Array<{
    id: string;
    batchId: string;
    storeName: string;
    orderNumber: string;
    externalRef: string | null;
    amountPaise: number;
    ledgerStatus: string;
    gatewayStatus: string;
    status: "OPEN" | "RESOLVED";
    createdAt: string;
  }>;
}

export interface FinanceStoreShiftDetail {
  id: string;
  shiftName: string;
  closedBy: string;
  verifiedBy: string | null;
  device: string;
  expectedPaise: number;
  countedPaise: number;
  variancePaise: number;
  note: string;
  status: string;
}

export interface FinanceStoreSettlementItem {
  id: string;
  outletId: string;
  storeName: string;
  storeCode: string;
  city: string;
  grossPaise: number;
  discountsPaise: number;
  refundsPaise: number;
  netPaise: number;
  cashExpectedPaise: number;
  cashCountedPaise: number;
  cardUpiPaise: number;
  walletMealPaise: number;
  variancePaise: number;
  status: "OPEN" | "BALANCED" | "UPI_REFUND" | "CASH_SHORT" | "APPROVED";
  shifts: FinanceStoreShiftDetail[];
}

export interface FinanceSettlementsResponse {
  businessDate: string;
  allApproved: boolean;
  totals: {
    grossPaise: number;
    discountsPaise: number;
    refundsPaise: number;
    netPaise: number;
    cashExpectedPaise: number;
    cashCountedPaise: number;
    cardUpiPaise: number;
    walletMealPaise: number;
    variancePaise: number;
  };
  liveShiftAlert: {
    storeName: string;
    shiftName: string;
    closedBy: string;
    expectedPaise: number;
    countedPaise: number;
    variancePaise: number;
    note: string;
  } | null;
  items: FinanceStoreSettlementItem[];
}

export interface FinanceTaxReportResponse {
  month: string;
  periodMonth: string;
  totals: {
    taxablePaise: number;
    cgstPaise: number;
    sgstPaise: number;
    igstPaise: number;
    totalGstPaise: number;
    ordersCount: number;
  };
  byState: Array<{
    state: string;
    storesCount: number;
    gstin: string;
    taxablePaise: number;
    cgstPaise: number;
    sgstPaise: number;
    totalGstPaise: number;
  }>;
  bySac: Array<{
    sac: string;
    description: string;
    type: "B2C" | "B2B";
    qty: number;
    taxablePaise: number;
    gstPaise: number;
  }>;
  filings: Array<{
    id: string;
    periodMonth: string;
    returnType: "GSTR1" | "GSTR3B";
    dueDate: string;
    status: "NOT_STARTED" | "DRAFT" | "FILED";
    totalGstPaise: number;
    filedAt: string | null;
    arnNumber: string | null;
  }>;
  einvoices: {
    selectedMonthTotal: number;
    selectedMonthGenerated: number;
    currentMonthTotal: number;
    currentMonthGenerated: number;
  };
}
