import {
  MarketingApi,
  type CreateMarketingCampaignPayload,
  type MarketingCampaignDetail,
} from "@/lib/api/marketing";
import { GOAL_OPTIONS, type NewCampaignDraft } from "./types";

function buildPayload(
  draft: NewCampaignDraft,
  when: { scheduledAt: string | null; sendNow: boolean },
): CreateMarketingCampaignPayload {
  const goalDef = GOAL_OPTIONS.find((g) => g.id === draft.goal);
  const endsAt = draft.scheduleMode !== "now" && draft.endDate
    ? new Date(`${draft.endDate}T23:59:59+05:30`).toISOString()
    : null;

  return {
    name: draft.name.trim() || "Untitled Campaign",
    segmentId: draft.segmentId === "ALL" ? null : draft.segmentId,
    audienceLabel: draft.audienceLabel,
    channels: draft.channels,
    title: (draft.title || draft.name || "BRUVI Update").trim(),
    body: (draft.body || draft.name || "Check out what is brewing at BRUVI.").trim(),
    imageUrl: draft.imageUrl.trim() || null,
    link: draft.deepLink.trim() || null,
    goal: goalDef?.backendGoal ?? "engagement",
    couponId: draft.offerMode !== "none" && draft.couponId ? draft.couponId : null,
    budget: draft.budget ? Number(draft.budget) : null,
    colorTheme: goalDef?.colorTheme ?? "matcha",
    scheduledAt: when.scheduledAt,
    endsAt,
    frequencyCapHours: draft.frequencyCapHours,
    isAlwaysOn: draft.scheduleMode === "always_on",
    notes: draft.notes.trim() || null,
    tags: draft.tags,
    owner: draft.owner,
    successMetric: draft.successMetric,
    holdoutPct: draft.holdoutPct,
    excludeStaff: draft.excludeStaff,
    excludeRecentBuyers: draft.excludeRecentBuyers,
    excludeActiveCampaigns: draft.excludeActiveCampaigns,
    offerMode: draft.offerMode,
    quietHours: draft.quietHours,
    idempotencyKey: draft.idempotencyKey,
    sendNow: when.sendNow,
  };
}

const submit = (draft: NewCampaignDraft, payload: CreateMarketingCampaignPayload) =>
  draft.id ? MarketingApi.updateCampaign(draft.id, payload) : MarketingApi.createCampaign(payload);

/** Saves without a send time: the backend schedules any campaign that has one. */
export function saveCampaignDraft(draft: NewCampaignDraft): Promise<MarketingCampaignDetail> {
  return submit(draft, buildPayload(draft, { scheduledAt: null, sendNow: false }));
}

/** Sends, schedules or starts the campaign in one request, so it can never go out twice. */
export async function launchCampaignDraft(
  draft: NewCampaignDraft,
  now: Date = new Date(),
): Promise<MarketingCampaignDetail> {
  const start =
    draft.scheduleMode !== "now" && draft.startDate
      ? new Date(`${draft.startDate}T${draft.startTime || "10:00"}:00+05:30`)
      : null;
  const startsLater = !!start && start > now;
  if (draft.scheduleMode === "schedule" && !startsLater) {
    throw new Error("Choose a start date and time in the future, or switch to Send now.");
  }

  const result = await submit(
    draft,
    buildPayload(draft, {
      scheduledAt: startsLater ? start.toISOString() : null,
      sendNow: !startsLater,
    }),
  );
  if (result.status === "FAILED") {
    throw new Error("The campaign was saved but could not be sent. Open it from the campaign list to try again.");
  }
  return result;
}
