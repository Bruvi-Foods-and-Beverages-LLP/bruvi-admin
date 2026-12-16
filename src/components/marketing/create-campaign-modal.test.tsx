import { configureStore } from "@reduxjs/toolkit";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MarketingApi } from "@/lib/api/marketing";
import marketingReducer, { targetSegment } from "@/store/slices/marketing-slice";
import { CreateCampaignModal } from "./create-campaign-modal";

vi.mock("@/lib/api/marketing", async (original) => ({
  ...(await original<typeof import("@/lib/api/marketing")>()),
  MarketingApi: { getOptions: vi.fn(), createCampaign: vi.fn(), getOverview: vi.fn(), getCampaigns: vi.fn() },
}));
const api = vi.mocked(MarketingApi);

beforeEach(() => {
  vi.clearAllMocks();
  api.createCampaign.mockResolvedValue({ id: "c1" } as never);
  api.getOverview.mockRejectedValue(new Error("unused"));
  api.getCampaigns.mockRejectedValue(new Error("unused"));
});

describe("targeting a segment from Audiences", () => {
  it("sends to that segment even if the segment list never loads", async () => {
    api.getOptions.mockRejectedValue(new Error("down"));
    const store = configureStore({ reducer: { marketing: marketingReducer } });
    render(<Provider store={store}><CreateCampaignModal /></Provider>);
    store.dispatch(targetSegment({ id: "seg-1", name: "Lapsed 45 days" }));

    expect(await screen.findByDisplayValue("Lapsed 45 days")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("e.g. Weekend Matcha Drop"), { target: { value: "Win back" } });
    fireEvent.click(screen.getByRole("button", { name: /Create & Launch/ }));

    await waitFor(() =>
      expect(api.createCampaign).toHaveBeenCalledWith(
        expect.objectContaining({ segmentId: "seg-1", audienceLabel: "Lapsed 45 days" }),
      ),
    );
  });
});
