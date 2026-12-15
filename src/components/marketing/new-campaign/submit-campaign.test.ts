import { beforeEach, describe, expect, it, vi } from "vitest";
import { MarketingApi } from "@/lib/api/marketing";
import { launchCampaignDraft, saveCampaignDraft } from "./submit-campaign";
import type { NewCampaignDraft } from "./types";

vi.mock("@/lib/api/marketing", () => ({
  MarketingApi: { createCampaign: vi.fn(), updateCampaign: vi.fn() },
}));
const api = vi.mocked(MarketingApi);
const NOW = new Date("2026-12-14T06:00:00Z"); // 11:30 IST

const draft = (over: Partial<NewCampaignDraft> = {}) =>
  ({
    name: "Drop",
    goal: "launch_product",
    segmentId: "ALL",
    channels: ["push"],
    title: "T",
    body: "B",
    deepLink: "/menu",
    imageUrl: "",
    offerMode: "none",
    couponId: "",
    budget: "",
    scheduleMode: "now",
    startDate: "2026-12-20",
    startTime: "10:00",
    endDate: "",
    notes: "",
    idempotencyKey: "cmp_1",
    ...over,
  }) as NewCampaignDraft;

beforeEach(() => {
  vi.clearAllMocks();
  api.createCampaign.mockResolvedValue({ id: "c1", status: "SENT" } as never);
  api.updateCampaign.mockResolvedValue({ id: "c1", status: "SENT" } as never);
});

describe("saveCampaignDraft", () => {
  it.each([undefined, "c1"])("never schedules or sends (saved id: %s)", async (id) => {
    await saveCampaignDraft(draft({ id, scheduleMode: "schedule" }));
    const payload = id ? api.updateCampaign.mock.calls[0][1] : api.createCampaign.mock.calls[0][0];
    expect(payload).toMatchObject({ scheduledAt: null, sendNow: false });
  });
});

describe("launchCampaignDraft", () => {
  it("sends a saved draft with a single request", async () => {
    await launchCampaignDraft(draft({ id: "c1" }), NOW);
    expect(api.updateCampaign).toHaveBeenCalledExactlyOnceWith("c1", expect.objectContaining({ sendNow: true }));
    expect(api.createCampaign).not.toHaveBeenCalled();
  });

  it("schedules in India time", async () => {
    await launchCampaignDraft(draft({ scheduleMode: "schedule" }), NOW);
    expect(api.createCampaign.mock.calls[0][0]).toMatchObject({ scheduledAt: "2026-12-20T04:30:00.000Z", sendNow: false });
  });

  it("refuses a start time that has passed, which would send at once", async () => {
    await expect(launchCampaignDraft(draft({ scheduleMode: "schedule", startDate: "2026-12-14" }), NOW)).rejects.toThrow(/future/);
    expect(api.createCampaign).not.toHaveBeenCalled();
  });

  it("starts an always-on campaign now, or on its future start date", async () => {
    await launchCampaignDraft(draft({ scheduleMode: "always_on", startDate: "2026-12-14" }), NOW);
    await launchCampaignDraft(draft({ scheduleMode: "always_on" }), NOW);
    expect(api.createCampaign.mock.calls.map(([p]) => [p.isAlwaysOn, p.sendNow, p.scheduledAt])).toEqual([
      [true, true, null],
      [true, false, "2026-12-20T04:30:00.000Z"],
    ]);
  });

  it("does not report success for a campaign that failed", async () => {
    api.createCampaign.mockResolvedValue({ id: "c1", status: "FAILED" } as never);
    await expect(launchCampaignDraft(draft(), NOW)).rejects.toThrow(/could not be sent/);
  });
});
