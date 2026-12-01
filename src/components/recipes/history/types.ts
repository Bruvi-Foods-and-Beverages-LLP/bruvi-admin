export type RecipeVersionStatus = "draft" | "live" | "retired";

export interface RecipeVersionRecord {
  id: string;
  versionNumber: number;
  label: string;
  status: RecipeVersionStatus;
  statusBadge: string;
  authorDateMeta: string;
  summary: string;
  largeCostInr: number;
  marginPercent: number;
  liveRangeLabel?: string;
  retiredOnLabel?: string;
  hadJumbo: boolean;
  ratingWhileLive?: string;
  makeTimeWhileLive?: string;
  cupsPerDayWhileLive?: number;
  changesFromPrevious?: Array<{ title: string; subtitle?: string }>;
  retiredReason?: string;
}

export interface VersionSnapshotIngredient {
  id: string;
  name: string;
  subtitle: string;
  scalesWith: string;
  qty: number;
  unit: string;
  costTodayInr: number;
  differsFromLive?: boolean;
}

export interface VersionSnapshotStep {
  id: string;
  title: string;
  summary: string;
}

export const INITIAL_VERSION_HISTORY: RecipeVersionRecord[] = [
  {
    id: "v5",
    versionNumber: 5,
    label: "v5",
    status: "draft",
    statusBadge: "Draft · awaiting approval",
    authorDateMeta: "Tran L. · started 1 Oct",
    summary: "Less sweet: condensed milk 30 → 25 ml, salt 0.6 → 0.5 g",
    largeCostInr: 52.9,
    marginPercent: 81.1,
    hadJumbo: true,
  },
  {
    id: "v4",
    versionNumber: 4,
    label: "v4",
    status: "live",
    statusBadge: "Live in 12 stores",
    authorDateMeta: "Tran L. · live since 14 Aug 2026",
    summary: "Fresh cream 25% replaces 35%, salt 0.8 → 0.6 g, Jumbo size added",
    largeCostInr: 54.2,
    marginPercent: 80.6,
    liveRangeLabel: "Since 14 Aug 2026 · 12 stores",
    hadJumbo: true,
    ratingWhileLive: "3.9",
    makeTimeWhileLive: "1:29",
    cupsPerDayWhileLive: 24,
  },
  {
    id: "v3",
    versionNumber: 3,
    label: "v3",
    status: "retired",
    statusBadge: "Retired 14 Aug",
    authorDateMeta: "Neha P. · live 2 May – 14 Aug",
    summary: "Cream cap follows the customer's cream choice, salt 1.0 → 0.8 g",
    largeCostInr: 57.1,
    marginPercent: 79.6,
    liveRangeLabel: "2 May – 14 Aug · 12 stores",
    retiredOnLabel: "Retired 14 Aug 2026",
    hadJumbo: false,
    ratingWhileLive: "3.7",
    makeTimeWhileLive: "1:31",
    cupsPerDayWhileLive: 23,
    changesFromPrevious: [
      {
        title: "Cream cap follows the customer's cream choice",
        subtitle: "×0 / 0.6 / 1 / 1.4 of 40 ml",
      },
      { title: "Sea salt 1.0 → 0.8 g" },
    ],
    retiredReason:
      "Replaced by v4 on 14 Aug: lighter 25% cream to cut cost, and a Jumbo size.",
  },
  {
    id: "v2",
    versionNumber: 2,
    label: "v2",
    status: "retired",
    statusBadge: "Retired 2 May",
    authorDateMeta: "Tran L. · live 11 Jan – 2 May",
    summary: "Amul condensed milk replaces Nestlé",
    largeCostInr: 57.2,
    marginPercent: 79.6,
    liveRangeLabel: "11 Jan – 2 May · 12 stores",
    retiredOnLabel: "Retired 2 May 2026",
    hadJumbo: false,
    ratingWhileLive: "3.6",
    makeTimeWhileLive: "1:32",
    cupsPerDayWhileLive: 21,
    changesFromPrevious: [{ title: "Switched condensed milk supplier to Amul" }],
    retiredReason: "Replaced by v3 on 2 May to support cream cap modifier scaling.",
  },
  {
    id: "v1",
    versionNumber: 1,
    label: "v1",
    status: "retired",
    statusBadge: "Retired 11 Jan",
    authorDateMeta: "Tran L. · live 2 Nov 2025 – 11 Jan",
    summary: "Launch recipe",
    largeCostInr: 58.8,
    marginPercent: 79.0,
    liveRangeLabel: "2 Nov 2025 – 11 Jan · 12 stores",
    retiredOnLabel: "Retired 11 Jan 2026",
    hadJumbo: false,
    ratingWhileLive: "3.8",
    makeTimeWhileLive: "1:35",
    cupsPerDayWhileLive: 19,
    changesFromPrevious: [{ title: "Initial launch formulation" }],
    retiredReason: "Replaced by v2 on 11 Jan after supplier consolidation.",
  },
];

export const V3_SNAPSHOT_INGREDIENTS: VersionSnapshotIngredient[] = [
  {
    id: "v3-1",
    name: "Cold brew concentrate",
    subtitle: "Prep recipe · 18 h steep",
    scalesWith: "Strength",
    qty: 120,
    unit: "ml",
    costTodayInr: 21.6,
  },
  {
    id: "v3-2",
    name: "Condensed milk (Amul)",
    subtitle: "INV-CNDM-400",
    scalesWith: "Sweetness",
    qty: 30,
    unit: "ml",
    costTodayInr: 7.5,
  },
  {
    id: "v3-3",
    name: "Ice",
    subtitle: "Made in store",
    scalesWith: "Ice level",
    qty: 150,
    unit: "g",
    costTodayInr: 1.5,
  },
  {
    id: "v3-4",
    name: "Fresh cream 35%",
    subtitle: "INV-CRM-35 · v4 uses 25%",
    scalesWith: "Cream cap",
    qty: 40,
    unit: "ml",
    costTodayInr: 12.4,
    differsFromLive: true,
  },
  {
    id: "v3-5",
    name: "Whole milk",
    subtitle: "INV-MLK-1L",
    scalesWith: "Cream cap",
    qty: 20,
    unit: "ml",
    costTodayInr: 1.2,
  },
  {
    id: "v3-6",
    name: "Sea salt flakes",
    subtitle: "v4 uses 0.6 g",
    scalesWith: "Cream cap",
    qty: 0.8,
    unit: "g",
    costTodayInr: 0.4,
    differsFromLive: true,
  },
  {
    id: "v3-7",
    name: "Cup, lid and straw",
    subtitle: "INV-PKG-16D · 16 oz",
    scalesWith: "Fixed",
    qty: 1,
    unit: "set",
    costTodayInr: 12.5,
  },
];

export const V3_SNAPSHOT_STEPS: VersionSnapshotStep[] = [
  { id: "v3s-1", title: "Fill cup with ice", summary: "150 g · by Ice level" },
  { id: "v3s-2", title: "Condensed milk", summary: "30 ml · by Sweetness" },
  { id: "v3s-3", title: "Cold brew", summary: "120 ml + espresso/shot" },
  { id: "v3s-4", title: "Salted cream", summary: "Whip 10 s, float on top" },
];
