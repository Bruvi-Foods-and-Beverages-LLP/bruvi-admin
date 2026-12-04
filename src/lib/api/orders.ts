import { apiClient } from '@/lib/api/client';
import {
  Order,
  OrdersListResponse,
  OrdersQueryFilters,
  PaymentDetail,
  OrderTimelineDetail,
} from '@/types/orders';
import {
  BackendOrdersListResponse,
  BackendOrderDetail,
  CancelQuoteResponse,
  RefundQuoteResponse,
  RefundPreviewResponse,
  RefundRequestPayload,
} from '@/features/orders/types';
import { AdminOrderMapper } from '@/features/orders/mappers';

function resolveDateRange(dateFilter?: string): { from?: string; to?: string } {
  if (!dateFilter || dateFilter === 'All') return {};

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  const now = new Date();

  if (dateFilter === 'Today') {
    return { from: startOfDay(now).toISOString(), to: endOfDay(now).toISOString() };
  }
  if (dateFilter === 'Yesterday') {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    return { from: startOfDay(y).toISOString(), to: endOfDay(y).toISOString() };
  }
  if (dateFilter === 'Last 7 days') {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { from: startOfDay(start).toISOString(), to: endOfDay(now).toISOString() };
  }
  if (dateFilter === 'Last 30 days') {
    const start = new Date(now);
    start.setDate(start.getDate() - 29);
    return { from: startOfDay(start).toISOString(), to: endOfDay(now).toISOString() };
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
    const [y, m, day] = dateFilter.split('-').map(Number);
    const picked = new Date(y, m - 1, day);
    if (!Number.isNaN(picked.getTime())) {
      return { from: startOfDay(picked).toISOString(), to: endOfDay(picked).toISOString() };
    }
  }
  return {};
}

function buildOrdersParams(filters: OrdersQueryFilters = {}): Record<string, string | number | undefined> {
  const params: Record<string, string | number | undefined> = {};
  if (filters.search) params.q = filters.search;
  if (filters.tab && filters.tab !== 'ALL') params.tab = filters.tab.toLowerCase();
  if (filters.store && filters.store !== 'All' && filters.store !== 'All 12') {
    params.outletIds = filters.store;
  }
  if (filters.channel && filters.channel !== 'All') params.channel = filters.channel;
  if (filters.status && filters.status !== 'All') params.status = filters.status;
  const { from, to } = resolveDateRange(filters.date);
  if (from) params.from = from;
  if (to) params.to = to;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;
  return params;
}

export const OrdersApi = {
  /**
   * Search, filter, and paginate omnichannel orders
   */
  async getOrders(filters: OrdersQueryFilters = {}, ifNoneMatch?: string): Promise<OrdersListResponse> {
    const params = buildOrdersParams(filters);

    const headers: Record<string, string> = {};
    if (ifNoneMatch) {
      headers['If-None-Match'] = ifNoneMatch;
    }

    const res = await apiClient.get<BackendOrdersListResponse>('/admin/orders', {
      params,
      headers,
    });

    const orders = (res.items || []).map((it) => AdminOrderMapper.toUIOrder(it));

    const countsData = (res.counts || {}) as any;
    const allCount = countsData.all ?? countsData.total ?? res.total ?? 0;

    return {
      orders,
      total: res.total || 0,
      page: res.page || 1,
      limit: res.limit || 10,
      totalPages: res.totalPages || 1,
      counts: {
        all: allCount,
        live: countsData.live ?? 0,
        delayed: countsData.delayed ?? 0,
        completed: countsData.completed ?? 0,
        refunded: countsData.refunded ?? 0,
        cancelled: countsData.cancelled ?? 0,
      },
      updatedAt: res.updatedAt ? new Date(res.updatedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : 'Just now',
    };
  },

  /**
   * Retrieve a single order by ID or orderNumber
   */
  async getOrderById(id: string): Promise<Order> {
    const detail = await apiClient.get<BackendOrderDetail>(`/admin/orders/${id}`);
    const mapped = AdminOrderMapper.toUIOrderDetail(detail);
    return mapped.order;
  },

  /**
   * Retrieve full backend order detail with next actions, timeline, and payments
   */
  async getOrderDetailRaw(id: string): Promise<BackendOrderDetail> {
    return apiClient.get<BackendOrderDetail>(`/admin/orders/${id}`);
  },

  /**
   * Retrieve payment details for an order
   */
  async getPaymentDetail(id: string): Promise<PaymentDetail> {
    const detail = await apiClient.get<BackendOrderDetail>(`/admin/orders/${id}`);
    const mapped = AdminOrderMapper.toUIOrderDetail(detail);
    return mapped.payment;
  },

  /**
   * Retrieve full audit timeline for an order
   */
  async getTimeline(id: string): Promise<OrderTimelineDetail> {
    const detail = await apiClient.get<BackendOrderDetail>(`/admin/orders/${id}`);
    const mapped = AdminOrderMapper.toUIOrderDetail(detail);
    return mapped.timeline;
  },

  async getOrderTimeline(id: string): Promise<OrderTimelineDetail> {
    return this.getTimeline(id);
  },

  /**
   * Transition order status via server-enforced state machine
   */
  async transitionStatus(
    id: string,
    toStatus: string,
    expectedVersion?: number,
    note?: string,
  ): Promise<any> {
    return apiClient.post(
      `/admin/orders/${id}/transition`,
      {
        to: toStatus,
        expectedVersion,
        note,
      },
      {
        headers: {
          'x-idempotency-key': crypto.randomUUID(),
        },
      },
    );
  },

  /**
   * Fetch cancellation quote
   */
  async getCancelQuote(id: string): Promise<CancelQuoteResponse> {
    return apiClient.get<CancelQuoteResponse>(`/admin/orders/${id}/cancel-quote`);
  },

  /**
   * Cancel an order
   */
  async cancelOrder(
    id: string,
    reasonCode?: string,
    note?: string,
    expectedVersion?: number,
  ): Promise<any> {
    return apiClient.post(
      `/admin/orders/${id}/cancel`,
      {
        reasonCode: reasonCode || 'STAFF_CANCELLED',
        note,
        expectedVersion,
      },
      {
        headers: {
          'x-idempotency-key': crypto.randomUUID(),
        },
      },
    );
  },

  /**
   * Fetch refund quote
   */
  async getRefundQuote(id: string): Promise<RefundQuoteResponse> {
    return apiClient.get<RefundQuoteResponse>(`/admin/orders/${id}/refund-quote`);
  },

  /**
   * Exact refund amounts and GST reversal (credit note) computed by the server; moves no money.
   */
  async previewRefund(id: string, payload: RefundRequestPayload): Promise<RefundPreviewResponse> {
    return apiClient.post<RefundPreviewResponse>(`/admin/orders/${id}/refund-preview`, payload);
  },

  /**
   * Submit a refund. `idempotencyKey` must stay the same for every retry of the same refund
   * (create it once per refund form), so a double click or a network retry never refunds twice.
   */
  async createRefund(id: string, payload: RefundRequestPayload, idempotencyKey: string): Promise<any> {
    return apiClient.post(`/admin/orders/${id}/refunds`, payload, {
      headers: {
        'x-idempotency-key': idempotencyKey,
      },
    });
  },

  /**
   * Resend receipt to customer
   */
  async resendReceipt(id: string): Promise<any> {
    return apiClient.post(`/admin/orders/${id}/receipt`, {});
  },

  /**
   * Trigger CSV download for current filters
   */
  getExportUrl(filters: OrdersQueryFilters = {}): string {
    const params = new URLSearchParams();
    const built = buildOrdersParams({ ...filters, page: undefined, limit: undefined });
    for (const [k, v] of Object.entries(built)) {
      if (v !== undefined && v !== '') params.set(k, String(v));
    }
    return `/api/proxy/admin/orders/export.csv?${params.toString()}`;
  },
};
