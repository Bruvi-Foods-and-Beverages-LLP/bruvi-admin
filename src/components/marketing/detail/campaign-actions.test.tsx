import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MarketingApi, type MarketingCampaignDetail } from "@/lib/api/marketing";
import { CampaignActions } from "./campaign-actions";

vi.mock("@/lib/api/marketing", () => ({ MarketingApi: { cancelCampaign: vi.fn(), deleteCampaign: vi.fn() } }));
const api = vi.mocked(MarketingApi);

beforeEach(() => vi.clearAllMocks());

const campaign = (over: Partial<MarketingCampaignDetail>) =>
  ({ id: "c1", name: "Drop", status: "SCHEDULED", isAlwaysOn: false, audienceLabel: "Lapsed", metrics: { targeted: 12 }, ...over }) as MarketingCampaignDetail;

const setup = (over: Partial<MarketingCampaignDetail> = {}) => {
  const props = { onSave: vi.fn(), onSend: vi.fn().mockResolvedValue(undefined), onChanged: vi.fn(), onDeleted: vi.fn() };
  render(<CampaignActions campaign={campaign(over)} saving={false} {...props} />);
  return props;
};
const button = (name: string) => screen.getByRole("button", { name });

describe("CampaignActions", () => {
  it("cancels a scheduled campaign after confirmation", async () => {
    const cancelled = campaign({ status: "CANCELLED" });
    api.cancelCampaign.mockResolvedValue(cancelled);
    const { onChanged } = setup();
    fireEvent.click(button("Cancel campaign"));
    expect(api.cancelCampaign).not.toHaveBeenCalled();
    fireEvent.click(button("Yes, cancel it"));
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith(cancelled));
  });

  it("deletes a draft after confirmation", async () => {
    api.deleteCampaign.mockResolvedValue({ success: true });
    const { onDeleted } = setup({ status: "DRAFT" });
    fireEvent.click(button("Delete"));
    fireEvent.click(button("Yes, delete it"));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
  });

  it("asks before sending", async () => {
    const { onSend } = setup({ status: "DRAFT" });
    fireEvent.click(button("Send now"));
    expect(onSend).not.toHaveBeenCalled();
    expect(screen.getByText(/Lapsed/)).toBeInTheDocument();
    fireEvent.click(button("Yes, send it"));
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(1));
  });

  it("keeps the dialog open with the reason when the server refuses", async () => {
    api.cancelCampaign.mockRejectedValue(new Error("Already sending"));
    const { onChanged } = setup();
    fireEvent.click(button("Cancel campaign"));
    fireEvent.click(button("Yes, cancel it"));
    expect(await screen.findByText("Already sending")).toBeInTheDocument();
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("offers to stop an always-on campaign even during a run", () => {
    setup({ status: "SENDING", isAlwaysOn: true });
    expect(button("Stop campaign")).toBeInTheDocument();
  });

  it("offers to stop a one-off campaign while it is going out", () => {
    setup({ status: "SENDING" });
    fireEvent.click(button("Stop sending"));
    expect(screen.getByText(/already sent stay/)).toBeInTheDocument();
  });

  it("offers nothing once a campaign has been sent", () => {
    setup({ status: "SENT" });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
