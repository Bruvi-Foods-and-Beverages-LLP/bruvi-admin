import mockData from "@/lib/data/staff-announcements.mock.json";

export type AnnouncementStatus = "LIVE" | "SCHEDULED" | "DRAFT";
export type ReaderState = "NOT_READ" | "READ" | "GOT_IT";

export interface AnnouncementReader {
  id: string;
  name: string;
  meta: string;
  state: ReaderState;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  author: string;
  audienceStore: string;
  audienceRoles: string;
  storeScope: "ALL" | "CUSTOM";
  roleIds: string[];
  sentLabel: string | null;
  scheduledDay?: string;
  scheduledTime?: string;
  takeDownDay?: string;
  mustRead: boolean;
  pinToTop: boolean;
  deliveredCount: number;
  readCount: number;
  gotItCount: number;
  readPct: number | null;
  status: AnnouncementStatus;
  readers?: {
    storeName: string;
    storeReadSummary: string;
    otherStoresCount: number;
    otherNotReadCount: number;
    people: AnnouncementReader[];
  };
}

export interface AnnouncementsDashboardData {
  kpis: {
    live: number;
    liveDetail: string;
    scheduled: number;
    scheduledDetail: string;
    readRatePct: number;
    readRateDetail: string;
    mustReadNotYet: number;
    mustReadDetail: string;
  };
  stores: Array<{ id: string; name: string; staffCount: number }>;
  announcements: AnnouncementItem[];
}

/**
 * Typed adapter backed by `staff-announcements.mock.json`.
 * Replace with `apiClient` calls when backend announcement endpoints are added.
 */
export const StaffAnnouncementsApi = {
  async getDashboard(): Promise<AnnouncementsDashboardData> {
    return structuredClone(mockData) as AnnouncementsDashboardData;
  },

  async getById(id: string): Promise<AnnouncementItem | null> {
    const data = structuredClone(mockData) as AnnouncementsDashboardData;
    return data.announcements.find((a) => a.id === id) ?? null;
  },
};
