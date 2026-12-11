import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { MarketingState, MarketingTab } from "@/types/marketing";
import {
  MarketingApi,
  getDynamicDateContext,
  type CreateMarketingCampaignPayload,
} from "@/lib/api/marketing";

const dateCtx = getDynamicDateContext();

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
  campaignsList: [],
  selectedMonth: dateCtx.selectedMonth,
  currentDay: dateCtx.currentDay,
  totalDaysInMonth: dateCtx.totalDaysInMonth,
  isCreateCampaignOpen: false,
  isLoading: false,
  error: null,
};

export const fetchMarketingOverview = createAsyncThunk(
  "marketing/fetchOverview",
  async (month?: string) => {
    return await MarketingApi.getOverview(month);
  },
);

export const fetchMarketingCampaigns = createAsyncThunk(
  "marketing/fetchCampaigns",
  async () => {
    const res = await MarketingApi.getCampaigns({ page: 1, limit: 50 });
    return res.items;
  },
);

export const createMarketingCampaign = createAsyncThunk(
  "marketing/createCampaign",
  async (payload: CreateMarketingCampaignPayload, { dispatch }) => {
    const created = await MarketingApi.createCampaign(payload);
    void dispatch(fetchMarketingOverview());
    void dispatch(fetchMarketingCampaigns());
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
    },
    setSelectedMonth: (state, action: PayloadAction<string>) => {
      state.selectedMonth = action.payload;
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
      .addCase(fetchMarketingCampaigns.fulfilled, (state, action) => {
        state.campaignsList = action.payload;
      })
      .addCase(createMarketingCampaign.fulfilled, (state) => {
        state.isCreateCampaignOpen = false;
      });
  },
});

export const {
  setActiveTab,
  setIsCreateCampaignOpen,
  setSelectedMonth,
} = marketingSlice.actions;

export default marketingSlice.reducer;
