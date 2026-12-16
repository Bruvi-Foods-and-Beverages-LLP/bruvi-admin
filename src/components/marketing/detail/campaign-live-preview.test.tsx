import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MarketingApi } from "@/lib/api/marketing";
import { CampaignLivePreview } from "./campaign-live-preview";

vi.mock("@/lib/api/marketing", () => ({ MarketingApi: { sendTest: vi.fn() } }));
const api = vi.mocked(MarketingApi);
beforeEach(() => vi.clearAllMocks());

const button = () => screen.getByRole("button", { name: /send test to my phone/i });

describe("CampaignLivePreview", () => {
  it("really sends the message being edited, and says where it went", async () => {
    api.sendTest.mockResolvedValue({ devices: 1 });
    render(<CampaignLivePreview title="Hi {first_name}" body="Yo" link="/menu" imageUrl="https://cdn.example/a.png" />);
    fireEvent.click(button());
    expect(await screen.findByRole("status")).toHaveTextContent(/sent to 1 phone/i);
    expect(api.sendTest).toHaveBeenCalledExactlyOnceWith({
      title: "Hi {first_name}", body: "Yo", link: "/menu", imageUrl: "https://cdn.example/a.png",
    });
  });

  it("shows why a test could not be sent", async () => {
    api.sendTest.mockRejectedValue(new Error("No phone found for your account."));
    render(<CampaignLivePreview title="T" body="B" />);
    fireEvent.click(button());
    expect(await screen.findByRole("status")).toHaveTextContent("No phone found for your account.");
  });

  it("shows only what was typed, never sample campaign text", () => {
    render(<CampaignLivePreview title="" body="" />);
    expect(screen.queryByText(/diwali|gift/i)).not.toBeInTheDocument();
    expect(button()).toBeDisabled();
  });
});
