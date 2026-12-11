import { apiClient } from "@/lib/api/client";
import type {
  MarketingKpi,
  TimelineEvent,
  LiveCampaign,
  ChannelPerformance,
  CampaignListItem,
  CampaignTableItem,
} from "@/types/marketing";

export interface MarketingOverviewResponse {
  kpis: MarketingKpi;
  selectedMonth: string;
  currentDay: number;
  totalDaysInMonth: number;
  timelineEvents: TimelineEvent[];
  liveCampaigns: LiveCampaign[];
  channelPerformance: ChannelPerformance[];
}

export interface MarketingOptionsResponse {
  channels: {
    push: boolean;
    in_app: boolean;
    sms: boolean;
    whatsapp: boolean;
    email: boolean;
  };
  segments: {
    id: string;
    name: string;
    description: string | null;
    memberCount: number;
    isBuiltIn: boolean;
  }[];
  coupons: {
    id: string;
    code: string;
    title: string;
  }[];
}

export interface MarketingCampaignDetail {
  id: string;
  code: string;
  name: string;
  segmentId: string;
  audienceLabel: string;
  channels: string[];
  title: string;
  body: string;
  imageUrl: string | null;
  link: string | null;
  status: "DRAFT" | "SCHEDULED" | "SENDING" | "SENT" | "CANCELLED" | "FAILED";
  tableStatus: "Live" | "Scheduled" | "Always-on" | "Draft" | "Ended";
  goal: string;
  couponId: string | null;
  budget: number | null;
  colorTheme: string;
  scheduledAt: string | null;
  endsAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  frequencyCapHours: number;
  isAlwaysOn: boolean;
  notes: string | null;
  tags?: string[];
  owner?: string;
  successMetric?: string;
  holdoutPct?: number;
  offerMode?: "none" | "coupon" | "bonus" | "points";
  metrics: {
    targeted: number;
    sent: number;
    opened: number;
    converted: number;
    revenuePaise: number;
    skipped: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateMarketingCampaignPayload {
  name: string;
  segmentId?: string | null;
  audienceLabel?: string | null;
  channels: ("push" | "in_app" | "sms" | "whatsapp" | "email")[];
  title?: string;
  body?: string;
  imageUrl?: string | null;
  link?: string | null;
  goal?: "engagement" | "drive_orders" | "launch_product" | "win_back" | "club_growth";
  couponId?: string | null;
  budget?: number | null;
  colorTheme?: "matcha" | "sky" | "coffee" | "navy" | "amber" | "purple";
  scheduledAt?: string | null;
  endsAt?: string | null;
  frequencyCapHours?: number;
  isAlwaysOn?: boolean;
  notes?: string | null;
  tags?: string[];
  owner?: string | null;
  successMetric?: string | null;
  holdoutPct?: number;
  excludeStaff?: boolean;
  excludeRecentBuyers?: boolean;
  excludeActiveCampaigns?: boolean;
  offerMode?: "none" | "coupon" | "bonus" | "points";
  quietHours?: boolean;
  sendTimeOptimized?: boolean;
  idempotencyKey?: string | null;
  sendNow?: boolean;
}

export interface PushDashboardResponse {
  pushConfigured: boolean;
  reachableDevices: number;
  dispatches: {
    id: string;
    code: string;
    name: string;
    title: string;
    body: string;
    audience: string;
    status: string;
    scheduledAt: string | null;
    sentAt: string | null;
    targeted: number;
    sent: number;
    opened: number;
    openRate: string;
    createdAt: string;
  }[];
}

export interface PushDispatchPayload {
  name?: string;
  title: string;
  body: string;
  segmentId?: string | null;
  channels?: ("push" | "in_app" | "sms" | "whatsapp" | "email")[];
  imageUrl?: string | null;
  link?: string | null;
  couponId?: string | null;
  scheduledAt?: string | null;
  frequencyCapHours?: number;
  idempotencyKey?: string | null;
}

export function getDynamicDateContext() {
  const now = new Date();
  const currentDay = now.getDate();
  const currentYear = now.getFullYear();
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const monthShortNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const currentMonthIndex = now.getMonth();
  const currentMonthLong = monthNames[currentMonthIndex];
  const currentMonthShort = monthShortNames[currentMonthIndex];
  const currentWeekday = weekdayNames[now.getDay()];
  const selectedMonth = `${currentMonthLong} ${currentYear}`;
  const totalDaysInMonth = new Date(currentYear, currentMonthIndex + 1, 0).getDate();

  return {
    now,
    currentDay,
    currentYear,
    currentMonthIndex,
    currentMonthLong,
    currentMonthShort,
    currentWeekday,
    selectedMonth,
    totalDaysInMonth,
  };
}

export const MarketingApi = {
  getOverview: (month?: string) =>
    apiClient.get<MarketingOverviewResponse>("/admin/marketing/overview", {
      params: month ? { month } : undefined,
    }),

  getOptions: () => apiClient.get<MarketingOptionsResponse>("/admin/marketing/options"),

  getCampaigns: (params?: { q?: string; status?: string; page?: number; limit?: number }) =>
    apiClient.get<{ items: CampaignListItem[]; total: number; page: number; limit: number; totalPages: number }>(
      "/admin/marketing/campaigns",
      { params },
    ),

  getTableCampaigns: (params?: { q?: string; status?: string; page?: number; limit?: number }) =>
    apiClient.get<CampaignTableItem[]>("/admin/marketing/table-campaigns", { params }),

  getCampaign: (id: string) =>
    apiClient.get<MarketingCampaignDetail>(`/admin/marketing/campaigns/${encodeURIComponent(id)}`),

  createCampaign: (payload: CreateMarketingCampaignPayload) =>
    apiClient.post<MarketingCampaignDetail>("/admin/marketing/campaigns", payload),

  updateCampaign: (id: string, payload: Partial<CreateMarketingCampaignPayload>) =>
    apiClient.patch<MarketingCampaignDetail>(`/admin/marketing/campaigns/${encodeURIComponent(id)}`, payload),

  launchCampaign: (id: string) =>
    apiClient.post<MarketingCampaignDetail>(`/admin/marketing/campaigns/${encodeURIComponent(id)}/launch`, {}),

  cancelCampaign: (id: string) =>
    apiClient.post<MarketingCampaignDetail>(`/admin/marketing/campaigns/${encodeURIComponent(id)}/cancel`, {}),

  deleteCampaign: (id: string) =>
    apiClient.delete<{ success: boolean }>(`/admin/marketing/campaigns/${encodeURIComponent(id)}`),

  getPushDashboard: () => apiClient.get<PushDashboardResponse>("/admin/marketing/push"),

  dispatchPush: (payload: PushDispatchPayload) =>
    apiClient.post<MarketingCampaignDetail>("/admin/marketing/push/dispatch", payload),
};
