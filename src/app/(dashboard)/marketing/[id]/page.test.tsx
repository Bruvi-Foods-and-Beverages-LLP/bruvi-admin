import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Suspense } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { MarketingApi } from "@/lib/api/marketing";
import CampaignDetailPage from "./page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/api/marketing", () => ({
  MarketingApi: { getCampaign: vi.fn(), updateCampaign: vi.fn() },
}));
const api = vi.mocked(MarketingApi);

const campaign = {
  id: "c1", code: "CMP-1", name: "Drop", title: "T", body: "B", link: "/menu", imageUrl: null, channels: ["push"],
  status: "DRAFT", tableStatus: "Draft", isAlwaysOn: false, audienceLabel: "Lapsed", metrics: { targeted: 3 },
};

beforeEach(() => vi.clearAllMocks());

it("sends a campaign once, only after confirmation, then offers no further sends", async () => {
  api.getCampaign.mockResolvedValue(campaign as never);
  api.updateCampaign.mockResolvedValue({ ...campaign, status: "SENT", tableStatus: "Ended" } as never);
  await act(async () => {
    render(<Suspense><CampaignDetailPage params={Promise.resolve({ id: "c1" })} /></Suspense>);
  });

  fireEvent.click(await screen.findByRole("button", { name: "Send now" }));
  expect(api.updateCampaign).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Yes, send it" }));

  await waitFor(() => expect(screen.queryByRole("button", { name: "Send now" })).not.toBeInTheDocument());
  expect(api.updateCampaign).toHaveBeenCalledExactlyOnceWith("c1", {
    title: "T", body: "B", link: "/menu", imageUrl: null, sendNow: true,
  });
});

it("shows why a campaign failed", async () => {
  api.getCampaign.mockResolvedValue({ ...campaign, status: "FAILED", tableStatus: "Failed", failureReason: "Coupon BREW20 has ended" } as never);
  await act(async () => {
    render(<Suspense><CampaignDetailPage params={Promise.resolve({ id: "c1" })} /></Suspense>);
  });
  expect(await screen.findByRole("alert")).toHaveTextContent("Coupon BREW20 has ended");
});

it("follows a campaign that is being sent until it is done", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    const sending = { ...campaign, status: "SENDING", tableStatus: "Live", metrics: { targeted: 900, sent: 120 } };
    api.getCampaign.mockResolvedValueOnce(sending as never);
    await act(async () => {
      render(<Suspense><CampaignDetailPage params={Promise.resolve({ id: "c1" })} /></Suspense>);
    });
    expect(await screen.findByText(/Sending now · 120 reached so far/)).toBeInTheDocument();

    api.getCampaign.mockRejectedValueOnce(new Error("offline"));
    await act(() => vi.advanceTimersByTimeAsync(4000));
    expect(screen.getByText(/Sending now/)).toBeInTheDocument();

    api.getCampaign.mockResolvedValue({ ...sending, status: "SENT", tableStatus: "Ended" } as never);
    await act(() => vi.advanceTimersByTimeAsync(4000));
    expect(screen.queryByText(/Sending now/)).not.toBeInTheDocument();

    const calls = api.getCampaign.mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(20_000));
    expect(api.getCampaign).toHaveBeenCalledTimes(calls);
  } finally {
    vi.useRealTimers();
  }
});
