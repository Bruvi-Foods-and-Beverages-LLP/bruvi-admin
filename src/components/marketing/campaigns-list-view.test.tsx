import { configureStore } from "@reduxjs/toolkit";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MarketingApi } from "@/lib/api/marketing";
import { downloadCsv } from "@/lib/utils/csv";
import marketing from "@/store/slices/marketing-slice";
import { CampaignsListView } from "./campaigns-list-view";

vi.mock("@/lib/api/marketing", async (original) => ({
  ...(await original<typeof import("@/lib/api/marketing")>()),
  MarketingApi: { getCampaigns: vi.fn(), getOptions: vi.fn() },
}));
vi.mock("@/lib/utils/csv", () => ({ downloadCsv: vi.fn() }));
const api = vi.mocked(MarketingApi);

const row = (i: number) => ({
  id: `c${i}`, code: `CMP-${i}`, name: `Campaign ${i}`, subtitle: `CMP-${i}`, type: "Push", audience: "All · 5", audienceSegment: "All",
  status: "Ended" as const, schedule: "1 Dec", sent: "5", conv: "—", revenue: "—",
});

beforeEach(() => {
  vi.clearAllMocks();
  api.getCampaigns.mockImplementation(async (q) => ({ items: [row((q?.page ?? 1) * 10)], total: 20, page: q?.page ?? 1, limit: 8 }));
  api.getOptions.mockResolvedValue({ segments: [{ id: "seg-1", name: "Regulars" }], coupons: [], channels: {} } as never);
});
const show = () => render(<Provider store={configureStore({ reducer: { marketing } })}><CampaignsListView /></Provider>);
const lastQuery = () => api.getCampaigns.mock.lastCall![0];

describe("CampaignsListView", () => {
  it("pages through all campaigns on the server", async () => {
    show();
    expect(await screen.findByText("Campaign 10")).toBeInTheDocument();
    expect(screen.getByText(/1–1 of 20/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Campaign 20")).toBeInTheDocument();
    expect(lastQuery()).toMatchObject({ page: 2, limit: 8 });
  });

  it("filters on the server, from the first page, with real audiences", async () => {
    show();
    await screen.findByText("Campaign 10");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("Campaign 20");
    fireEvent.click(screen.getByRole("button", { name: /^Status/ }));
    fireEvent.click(screen.getByRole("button", { name: "Failed" }));
    await waitFor(() => expect(lastQuery()).toMatchObject({ page: 1, status: "Failed" }));
    fireEvent.click(screen.getByRole("button", { name: /^Type/ }));
    fireEvent.click(screen.getByRole("button", { name: "Push + In-app" }));
    await waitFor(() => expect(lastQuery()).toMatchObject({ channels: "push,in_app" }));
    fireEvent.click(screen.getByRole("button", { name: /^Audience/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Regulars" }));
    await waitFor(() => expect(lastQuery()).toMatchObject({ segment: "seg-1" }));
    fireEvent.click(screen.getByRole("button", { name: /any month/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /^\w{3} \d{4}$/ })[0]);
    await waitFor(() => expect(lastQuery()?.month).toMatch(/^\d{4}-\d{2}$/));
  });

  it("exports the ticked campaigns, also from other pages", async () => {
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Select campaign Campaign 10" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(await screen.findByRole("button", { name: "Select campaign Campaign 20" }));
    fireEvent.click(screen.getByRole("button", { name: "Export 2 selected" }));
    const rows = vi.mocked(downloadCsv).mock.calls[0][1];
    expect(rows.map((r) => r[1])).toEqual(["Campaign", "Campaign 10", "Campaign 20"]);
  });

  it("says when campaigns could not be loaded, instead of showing none", async () => {
    api.getCampaigns.mockRejectedValueOnce(new Error("Campaigns could not be read"));
    show();
    expect(await screen.findByText("Campaigns could not be read")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Campaign 10")).toBeInTheDocument();
  });
});
