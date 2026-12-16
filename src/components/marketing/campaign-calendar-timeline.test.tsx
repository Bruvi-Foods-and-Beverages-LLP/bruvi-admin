import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { expect, it } from "vitest";
import marketing, { fetchMarketingOverview } from "@/store/slices/marketing-slice";
import { CampaignCalendarTimeline } from "./campaign-calendar-timeline";

const show = (month: object) => {
  const store = configureStore({ reducer: { marketing } });
  store.dispatch({ type: fetchMarketingOverview.fulfilled.type, payload: { kpis: {}, timelineEvents: [], liveCampaigns: [], channelPerformance: [], ...month } });
  render(<Provider store={store}><CampaignCalendarTimeline /></Provider>);
};

it("draws the month the server sent, without a made-up campaign", () => {
  show({ selectedMonth: "February 2027", currentDay: null, totalDaysInMonth: 28 });
  expect(screen.getByText("28")).toBeInTheDocument();
  expect(screen.queryByText("29")).not.toBeInTheDocument();
  expect(screen.queryByTitle(/^Today/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Phin runs/)).not.toBeInTheDocument();
});

it("marks today in the current month", () => {
  show({ selectedMonth: "December 2026", currentDay: 14, totalDaysInMonth: 31 });
  expect(screen.getByTitle(/^Today/)).toBeInTheDocument();
});
