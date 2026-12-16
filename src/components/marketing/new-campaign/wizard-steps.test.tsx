import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { MarketingOptionsResponse } from "@/lib/api/marketing";
import { StepAudience } from "./step-audience";
import { StepGoal } from "./step-goal";
import { StepOffer } from "./step-offer";
import type { NewCampaignDraft } from "./types";

vi.mock("@/components/customers/segments/segment-builder-modal", () => ({ SegmentBuilderModal: () => null }));

const options = {
  channels: { push: true, in_app: true, sms: false, whatsapp: false, email: false }, segments: [], coupons: [],
} as MarketingOptionsResponse;
const draft = {
  name: "", goal: "launch_product", successMetric: "", owner: "", tags: [], channels: ["push"], holdoutPct: 0, segmentId: "ALL",
  audienceLabel: "All", audienceCount: 0, excludeStaff: true, excludeRecentBuyers: false, excludeActiveCampaigns: false,
  offerMode: "none", couponId: "", budget: "", frequencyCapHours: 24,
} as unknown as NewCampaignDraft;

describe("wizard steps", () => {
  it("does not offer channels that cannot send", () => {
    const onChange = vi.fn();
    render(<StepGoal draft={draft} onChange={onChange} options={options} reachableDevices={1} />);
    for (const name of [/WhatsApp/, /SMS/]) expect(screen.getByRole("button", { name })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /^In-app/ }));
    expect(onChange).toHaveBeenCalledWith({ channels: ["push", "in_app"] });
  });

  it("names the exclusions after what they do", () => {
    const onChange = vi.fn();
    render(<StepAudience draft={draft} onChange={onChange} options={options} reachableDevices={1} onRefreshOptions={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /bought in the last 7 days/i }));
    expect(onChange).toHaveBeenCalledWith({ excludeRecentBuyers: true });
    fireEvent.click(screen.getByRole("button", { name: /another running campaign/i }));
    expect(onChange).toHaveBeenCalledWith({ excludeActiveCampaigns: true });
  });

  it("offers only what the backend can give", () => {
    render(<StepOffer draft={draft} onChange={vi.fn()} options={options} />);
    expect(screen.getByRole("button", { name: /Coupon code/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Bonus value|Points boost/ })).not.toBeInTheDocument();
  });
});
