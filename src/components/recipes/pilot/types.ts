export interface PilotKpiMetric {
  id: string;
  label: string;
  value: string;
  comparison: string;
  targetText: string;
  targetMet: boolean;
}

export interface PilotStoreComparisonRow {
  id: string;
  storeName: string;
  version: string;
  isPilot: boolean;
  rating: string;
  makeTime: string;
  remakes: string;
  cupsPerDay: number;
}

export interface PilotCustomerComment {
  id: string;
  quote: string;
  storeName: string;
  ratingLabel: string;
  dayLabel: string;
}

export interface PilotBaristaConfirmation {
  id: string;
  initials: string;
  name: string;
  storeName: string;
  confirmedAt: string;
}

export interface PilotResultsState {
  recipeId: string;
  recipeName: string;
  pilotVersion: number;
  baseVersion: number;
  dayNumber: number;
  totalDays: number;
  pilotStoresCount: number;
  totalStoresCount: number;
  endsLabel: string;
  planSummary: string;
  kpis: PilotKpiMetric[];
  storeRows: PilotStoreComparisonRow[];
  commentsSummary: string;
  comments: PilotCustomerComment[];
  baristasConfirmedCount: number;
  baristasTotalPilotCount: number;
  changedStepNote: string;
  baristas: PilotBaristaConfirmation[];
  remainingBaristasNote: string;
  rolloutStoresCount: number;
  rolloutDateLabel: string;
  baristasToConfirm: number;
  marginBefore: string;
  marginAfter: string;
  rolloutChanges: Array<{ id: string; label: string; value: string; highlight?: boolean }>;
  status: "active" | "rolled_out" | "rolled_back";
}

export function createInitialPilotState(
  recipeId: string,
  recipeName = "Salted Cream Cold Brew"
): PilotResultsState {
  return {
    recipeId,
    recipeName,
    pilotVersion: 5,
    baseVersion: 4,
    dayNumber: 7,
    totalDays: 7,
    pilotStoresCount: 2,
    totalStoresCount: 12,
    endsLabel: "Ends Mon 12 Oct",
    planSummary:
      "Set in the rollout plan on 1 Oct: sweetness 3.4 or less, no slower to make, remakes under 2%.",
    kpis: [
      {
        id: "sweetness",
        label: "Sweetness rating",
        value: "3.2",
        comparison: "was 3.9",
        targetText: "Target 3.4 or less",
        targetMet: true,
      },
      {
        id: "make-time",
        label: "Make time · Large",
        value: "1:27",
        comparison: "was 1:29",
        targetText: "Target 1:30",
        targetMet: true,
      },
      {
        id: "remakes",
        label: "Remakes",
        value: "0.7%",
        comparison: "3 of 412",
        targetText: "Target under 2%",
        targetMet: true,
      },
      {
        id: "cups-sold",
        label: "Cups sold",
        value: "412",
        comparison: "v4 week 398",
        targetText: "+3.5% on last week",
        targetMet: true,
      },
    ],
    storeRows: [
      {
        id: "st-ind",
        storeName: "Indiranagar",
        version: "v5",
        isPilot: true,
        rating: "3.1",
        makeTime: "1:26",
        remakes: "0.5%",
        cupsPerDay: 31,
      },
      {
        id: "st-kor",
        storeName: "Koramangala",
        version: "v5",
        isPilot: true,
        rating: "3.3",
        makeTime: "1:28",
        remakes: "0.9%",
        cupsPerDay: 28,
      },
      {
        id: "st-rest",
        storeName: "Other 10 stores · average",
        version: "v4",
        isPilot: false,
        rating: "3.9",
        makeTime: "1:29",
        remakes: "1.1%",
        cupsPerDay: 24,
      },
    ],
    commentsSummary: "From pilot-store ratings with a comment, 23 of 214",
    comments: [
      {
        id: "c-1",
        quote: "Finally not a sugar bomb. Cream still salty, love it.",
        storeName: "Indiranagar",
        ratingLabel: "4 of 5",
        dayLabel: "Tue",
      },
      {
        id: "c-2",
        quote: "Could be a little sweeter for me, I picked Extra.",
        storeName: "Koramangala",
        ratingLabel: "3 of 5",
        dayLabel: "Thu",
      },
      {
        id: "c-3",
        quote: "Same great drink, less syrupy.",
        storeName: "Indiranagar",
        ratingLabel: "5 of 5",
        dayLabel: "Sat",
      },
    ],
    baristasConfirmedCount: 9,
    baristasTotalPilotCount: 9,
    changedStepNote: 'Step 2 changed to "Pour 25 ml"',
    baristas: [
      {
        id: "b-1",
        initials: "AK",
        name: "Arun K.",
        storeName: "Indiranagar",
        confirmedAt: "Mon 6:52 am",
      },
      {
        id: "b-2",
        initials: "PS",
        name: "Priya S.",
        storeName: "Indiranagar",
        confirmedAt: "Mon 7:05 am",
      },
      {
        id: "b-3",
        initials: "MJ",
        name: "Meera J.",
        storeName: "Koramangala",
        confirmedAt: "Mon 6:58 am",
      },
      {
        id: "b-4",
        initials: "ST",
        name: "Sameer T.",
        storeName: "Koramangala",
        confirmedAt: "Mon 2:10 pm",
      },
    ],
    remainingBaristasNote: "and 5 more, all before their first make",
    rolloutStoresCount: 10,
    rolloutDateLabel: "Tue 13 Oct",
    baristasToConfirm: 34,
    marginBefore: "80.6%",
    marginAfter: "81.1%",
    rolloutChanges: [
      { id: "rc-1", label: "Condensed milk · Large", value: "30 → 25 ml" },
      { id: "rc-2", label: "Sea salt flakes · Large", value: "0.6 → 0.5 g" },
      {
        id: "rc-3",
        label: "Cost · margin (Large)",
        value: "₹54.20 → ₹52.90 · 81.1%",
        highlight: true,
      },
    ],
    status: "active",
  };
}
