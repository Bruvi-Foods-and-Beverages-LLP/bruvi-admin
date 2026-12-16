import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { istToday } from "@/lib/utils/ist-today";
import { MarketingState, MarketingTab } from "@/types/marketing";
import {
  MarketingApi,
  type CreateMarketingCampaignPayload,
} from "@/lib/api/marketing";

const today = istToday();

const initialState: MarketingState = {
  activeTab: "overview",
  kpis: {
    activeCampaigns: 0,
    activeCampaignsLive: 0,
    activeCampaignsScheduled: 0,
    revenueMtd: "₹0",
    revenueMtdDelta: "Loading campaign metrics...",
    openRate: "0.0%",
    openRateDelta: "—",
    couponRedemption: "0.0%",
    couponRedemptionDelta: "—",
  },
  timelineEvents: [],
  liveCampaigns: [],
  channelPerformance: [],
  campaignsVersion: 0,
  selectedMonth: today.monthYear,
  currentDay: today.day,
  totalDaysInMonth: today.daysInMonth,
  isCreateCampaignOpen: false,
  createCampaignSegment: null,
  isLoading: false,
  error: null,
};

export const fetchMarketingOverview = createAsyncThunk(
  "marketing/fetchOverview",
  () => MarketingApi.getOverview(),
);

export const createMarketingCampaign = createAsyncThunk(
  "marketing/createCampaign",
  async (payload: CreateMarketingCampaignPayload, { dispatch }) => {
    const created = await MarketingApi.createCampaign(payload);
    void dispatch(fetchMarketingOverview());
    return created;
  },
);

export const marketingSlice = createSlice({
  name: "marketing",
  initialState,
  reducers: {
    setActiveTab: (state, action: PayloadAction<MarketingTab>) => {
      state.activeTab = action.payload;
    },
    setIsCreateCampaignOpen: (state, action: PayloadAction<boolean>) => {
      state.isCreateCampaignOpen = action.payload;
      state.createCampaignSegment = null;
    },
    targetSegment: (state, action: PayloadAction<{ id: string; name: string }>) => {
      state.isCreateCampaignOpen = true;
      state.createCampaignSegment = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMarketingOverview.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchMarketingOverview.fulfilled, (state, action) => {
        state.isLoading = false;
        state.kpis = action.payload.kpis;
        state.timelineEvents = action.payload.timelineEvents;
        state.liveCampaigns = action.payload.liveCampaigns;
        state.channelPerformance = action.payload.channelPerformance;
        state.selectedMonth = action.payload.selectedMonth;
        state.currentDay = action.payload.currentDay;
        state.totalDaysInMonth = action.payload.totalDaysInMonth;
      })
      .addCase(fetchMarketingOverview.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || "Failed to load marketing overview";
      })
      .addCase(createMarketingCampaign.fulfilled, (state) => {
        state.isCreateCampaignOpen = false;
        state.campaignsVersion += 1;
      });
  },
});

export const {
  setActiveTab,
  setIsCreateCampaignOpen,
  targetSegment,
} = marketingSlice.actions;

export default marketingSlice.reducer;
