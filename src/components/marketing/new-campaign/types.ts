import type { CampaignChannelTab } from "@/components/marketing/detail/campaign-message-editor";
import type { CampaignStep } from "@/components/marketing/detail/campaign-progress-stepper";

export type CampaignGoalId =
  | "launch_product"
  | "win_back"
  | "engagement"
  | "drive_orders"
  | "club_growth"
  | "announce";

export type OfferMode = "none" | "coupon" | "bonus" | "points";
export type ScheduleMode = "now" | "schedule" | "always_on";

export interface NewCampaignDraft {
  id?: string;
  code: string;
  name: string;
  goal: CampaignGoalId;
  successMetric: string;
  owner: string;
  tags: string[];
  channels: ("push" | "in_app" | "whatsapp" | "sms")[];
  holdoutPct: number;

  // Step 2: Audience
  segmentId: string;
  audienceLabel: string;
  audienceCount: number;
  excludeStaff: boolean;
  excludeRecentBuyers: boolean;
  excludeActiveCampaigns: boolean;

  // Step 3: Message
  activeMessageChannel: CampaignChannelTab;
  title: string;
  body: string;
  deepLink: string;
  imageUrl: string;

  // Step 4: Offer
  offerMode: OfferMode;
  couponId: string;
  budget: string;
  pointsMultiplier: string;

  // Step 5: Schedule
  scheduleMode: ScheduleMode;
  startDate: string;
  startTime: string;
  endDate: string;
  sendTimeOptimized: boolean;
  quietHours: boolean;
  frequencyCapHours: number;

  // Step 6: Review
  notes: string;
  idempotencyKey: string;
}

export const GOAL_OPTIONS: {
  id: CampaignGoalId;
  backendGoal: "engagement" | "drive_orders" | "launch_product" | "win_back" | "club_growth";
  title: string;
  subtitle: string;
  defaultMetric: string;
  colorTheme: "matcha" | "sky" | "coffee" | "navy" | "amber" | "purple";
}[] = [
  {
    id: "launch_product",
    backendGoal: "launch_product",
    title: "Launch something",
    subtitle: "New drink, LAB batch or store opening",
    defaultMetric: "First-week orders",
    colorTheme: "matcha",
  },
  {
    id: "win_back",
    backendGoal: "win_back",
    title: "Win back",
    subtitle: "Customers who stopped ordering",
    defaultMetric: "Reactivated customers",
    colorTheme: "coffee",
  },
  {
    id: "engagement",
    backendGoal: "engagement",
    title: "Seasonal & gifting",
    subtitle: "Festivals, gift cards, occasions",
    defaultMetric: "Attributed sales (₹)",
    colorTheme: "sky",
  },
  {
    id: "drive_orders",
    backendGoal: "drive_orders",
    title: "Drive a promotion",
    subtitle: "Coupon or limited-time price",
    defaultMetric: "Coupon redemptions",
    colorTheme: "navy",
  },
  {
    id: "club_growth",
    backendGoal: "club_growth",
    title: "Grow membership",
    subtitle: "BRUVI Club and subscriptions",
    defaultMetric: "New Club sign-ups",
    colorTheme: "purple",
  },
  {
    id: "announce",
    backendGoal: "engagement",
    title: "Announce news",
    subtitle: "No offer, just information",
    defaultMetric: "Push open rate (%)",
    colorTheme: "amber",
  },
];

export const STEP_ORDER: CampaignStep[] = [
  "goal",
  "audience",
  "message",
  "offer",
  "schedule",
  "review",
];

export function nextStepLabel(step: CampaignStep, scheduleMode: ScheduleMode): string {
  switch (step) {
    case "goal":
      return "Continue to Audience";
    case "audience":
      return "Continue to Message";
    case "message":
      return "Continue to Offer";
    case "offer":
      return "Continue to Schedule";
    case "schedule":
      return "Continue to Review";
    case "review":
      return scheduleMode === "now" ? "Launch campaign" : "Schedule campaign";
  }
}
