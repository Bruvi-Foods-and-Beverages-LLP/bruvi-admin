/**
 * Enterprise Recipe Management & BOM Types
 * Aligned with Figma Node 474:229593 (Recipes Overview) and Master ERP BOM Specification
 */

/** Version lifecycle (backend migration 109): DRAFT → IN_REVIEW → APPROVED → PILOT → LIVE → RETIRED. */
export type RecipeStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "CHANGES_REQUESTED"
  | "APPROVED"
  | "PILOT"
  | "LIVE"
  | "RETIRED";

/** Not published yet: can still be edited, withdrawn or discarded. */
export const OPEN_DRAFT_STATUSES: readonly RecipeStatus[] = ["DRAFT", "IN_REVIEW", "CHANGES_REQUESTED", "APPROVED"];

export function isOpenDraftStatus(status: string | null | undefined): boolean {
  return OPEN_DRAFT_STATUSES.includes(status as RecipeStatus);
}
export type RecipeStation = "Bar" | "Kitchen";

export interface RecipeIngredient {
  id: string;
  ingredientId?: string | null;
  sku?: string | null;
  name: string;
  quantity: number;
  unit: "ml" | "g" | "mg" | "shots" | "pumps" | "set" | "pcs" | string;
  /** Cost of this line (quantity × waste × unit cost). */
  costPaise: number;
  /** Cost of one base unit of the ingredient. */
  unitCostPaise?: number;
  allergenType?: string | null;
  scalesWith?: string;
  wastePercentage?: number;
  isAllergen?: boolean;
}

export interface RecipeSizeFormulation {
  id?: string;
  sellingPricePaise?: number;
  displayOrder?: number;
  code: "regular" | "large" | "jumbo" | string;
  label: string; // e.g., "Regular · 250 ml"
  shortLabel: string; // e.g., "Regular"
  volumeMl: number;
  menuPrice: number; // e.g. 280
  costPerServe: number; // e.g. 54.20
  marginPercentage: number; // e.g. 80.6
  yield: string; // e.g. "1 × 350 ml"
  subtitle: string;
  ingredients: RecipeIngredient[];
}

export interface RecipeStep {
  id?: string;
  stepNumber: string; // "01", "02", ...
  title: string;
  detail: string;
  timerSeconds?: number | null;
  station?: string | null;
  usesIngredientIds?: string[];
  usesLabel?: string | null;
  commonMistake?: string | null;
  mistakePhotoUrl?: string | null;
}

export interface RecipeLaunchPlan {
  mode: "PILOT" | "ALL";
  outletIds: string[];
  pilotDays: number;
  startAt: string | null;
}

/** Fields the new-recipe wizard collects (A030.1–A030.6). */
export interface RecipeWizardInfo {
  startedFrom: "BLANK" | "COPY" | "LAB";
  startedFromLabel: string | null;
  launch: RecipeLaunchPlan;
  approverNote: string | null;
  baristasConfirmMethod: boolean;
  trainingVideoUrl: string | null;
  submittedAt: string | null;
  createdAt: string;
  createdBy: string;
}

export interface RecipeSignOff {
  id?: string;
  initials: string;
  name: string;
  role: string;
  status: "APPROVED" | "PENDING" | "REJECTED" | "SKIPPED";
  purpose: string | null;
  comments: string | null;
  approvedAt: string | null;
  dateText: string;
}

export interface RecipeAllergen {
  label: string;
  type: "warning" | "default" | "veg";
}

export interface RecipeVersionRef {
  id: string;
  versionNumber: number;
  versionTag: string;
  status: RecipeStatus;
}

export interface RecipeDetailItem extends RecipeItem {
  productId: string | null;
  versionId: string;
  versionNumber: number;
  ownerRole: string | null;
  isArchived: boolean;
  activeSize: string;
  sizesFormulations: RecipeSizeFormulation[];
  method: {
    stepsCount: number;
    targetMakeTime: string; // e.g. "1:30"
    targetMakeTimeSeconds: number | null;
    prepNotes: string | null;
    steps: RecipeStep[];
  };
  allergensList: RecipeAllergen[];
  flags: {
    isVegetarian: boolean;
    isVegan: boolean;
    containsDairy: boolean;
    containsNuts: boolean;
    containsGluten: boolean;
    caffeineMg: number;
  };
  stationDetail: string;
  ownerDetail: string;
  liveVersionId: string | null;
  liveVersionNumber: number | null;
  liveSinceText: string | null;
  liveStoresCount: number;
  draftVersionId: string | null;
  draftVersionNumber: number | null;
  draftVersionLabel: string | null;
  pilotVersionId: string | null;
  versions: RecipeVersionRef[];
  mediaPreview: {
    imageUrl: string | null;
    videoDuration: string | null;
    photosCount: number;
  };
  regularComparisonText: string | null;
  description?: string | null;
  servedHot?: boolean;
  servedIced?: boolean;
  wizard?: RecipeWizardInfo;
  approvals?: RecipeSignOff[];
}

export interface RecipeVersionDiffItem {
  id: string;
  name: string;
  v4LiveQty: string;
  v5DraftQty: string;
  deltaCostPaise: number;
  deltaCostFormatted: string; // e.g. "−₹1.25", "—"
  isChanged: boolean;
  changeType?: "added" | "removed" | "changed" | "same";
  ladderDetails?: {
    label: string;
    v4Levels: string;
    v5Levels: string;
    note: string;
  };
}

export interface RecipeRolloutStep {
  stepNumber: number;
  title: string;
  subtitle: string;
  isCurrent: boolean;
  isCompleted: boolean;
}

export interface RecipeApprovalItem {
  id: string;
  initials: string;
  name: string;
  role?: string;
  status: "APPROVED" | "PENDING" | "REJECTED" | "SKIPPED";
  purpose?: string | null;
  comments?: string | null;
  approvedAt?: string | null;
  dateText: string;
  isCurrentUser?: boolean;
}

export interface RecipeVersionComparison {
  recipeId: string;
  recipeName: string;
  draftVersionId: string;
  draftVersionNumber: number;
  draftStatus: RecipeStatus;
  liveVersionId: string | null;
  liveVersionNumber: number | null;
  canApprove: boolean;
  canPublish: boolean;
  /** Draft or sent back: can be (re)submitted for approval. */
  canSubmit?: boolean;
  /** In review, sent back or approved: can be withdrawn to draft. */
  canWithdraw?: boolean;
  /** Launch plan picked at submit (pilot stores or all stores); null for versions made before it existed. */
  launch?: RecipeLaunchPlan | null;
  comparisonTitle: string; // "v5 draft vs v4 live"
  statusBadge: string; // "Awaiting 1 approval"
  reasonForChange: {
    title: string;
    description: string;
    avgSweetness: number | null;
    maxSweetness: number;
  };
  sideBySide: {
    sizeTitle: string; // "Side-by-side · Large 350 ml"
    subtitle: string; // "2 ingredients changed · sweetness ladder rescaled · all sizes scale"
    diffItems: RecipeVersionDiffItem[];
    v4CostPerServe: number;
    v5CostPerServe: number;
    deltaCostPerServe: number;
    v4Margin: number;
    v5Margin: number;
    deltaMarginPt: number;
    menuPrice: number;
  };
  rolloutPlan: {
    title: string;
    subtitle: string;
    steps: RecipeRolloutStep[];
  };
  approvals: {
    title: string;
    items: RecipeApprovalItem[];
    methodNotice: string;
  };
}

export interface RecipeSize {
  code: "R" | "L" | "J" | "Single" | "Regular";
  name: string;
  sellingPricePaise: number;
  costPaise: number;
  marginPercentage: number;
}

export interface RecipeItem {
  id: string;
  kind?: "PRODUCT" | "PREP";
  name: string;
  sku: string;
  category: "Vietnamese" | "Specialty" | "Matcha" | "Bites" | "LAB" | string;
  station: RecipeStation;
  version: string;
  sizes: string;
  sizesList?: RecipeSize[];
  costPerServe: number;
  sellingPrice: number;
  margin: number;
  targetMargin: number;
  changed: string;
  changedDate: string;
  owner: string;
  status: RecipeStatus;
  statusLabel: string;
  image: string | null;
  iconType?: "flask" | "coffee";
  isDraftPending?: boolean;
  ingredientsSummary?: string;
  ingredients?: RecipeIngredient[];
  prepTimeSeconds?: number | null;
  stationNotes?: string | null;
  hasFormulation?: boolean;
}

export interface RecipeFilters {
  search: string;
  tab: "ALL" | "DRAFTS";
  category: string;
  station: string;
  owner: string;
}

export interface RecipeOverviewMetrics {
  totalCount: number;
  draftsCount: number;
  avgMargin: number;
  targetMargin: number;
  updatedAt: string;
}

export interface RecipeListResponse {
  recipes: RecipeItem[];
  metrics: RecipeOverviewMetrics;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  categories: string[];
  stations: string[];
  owners: string[];
}

export interface RecipeOutletOption {
  id: string;
  name: string;
  code: string | null;
  city: string | null;
  /** Active baristas whose home store this is. */
  baristasCount?: number;
  /** Opening time per weekday ("Monday" → "07:00"); null when the store has no saved hours. */
  openingHours?: Record<string, string> | null;
}

export interface RecipeKdsStationOption {
  /** "Bar · KDS Bar 1" */
  label: string;
  station: "Bar" | "Kitchen";
  name: string;
}

export interface RecipeLabBatchOption {
  id: string;
  batchNumber: string;
  name: string;
  status: string;
  statusLabel: string;
  recipeId: string;
  recipeName: string | null;
}

export interface RecipeOptions {
  categories: string[];
  stations: string[];
  owners: Array<{ name: string; role: string }>;
  /** Menu items that already have a recipe. */
  linkedProducts: Array<{ productId: string; recipeId: string; recipeName: string; recipeSku: string }>;
  kdsStations?: RecipeKdsStationOption[];
  /** Sizes recipes use; `usual` when most recipes have it. */
  sizes?: Array<{ code: string; label: string; volumeMl: number; pricePaise: number; displayOrder: number; usual: boolean }>;
  financeApprover?: { name: string; role: string; initials: string } | null;
  labBatches?: RecipeLabBatchOption[];
  outlets: RecipeOutletOption[];
  /** Average target margin of live recipes. */
  defaultTargetMarginPercent?: number | null;
  /** Median make-time target of live recipes. */
  defaultTargetMakeSeconds?: number | null;
  currentUser: { name: string; role: string; initials: string };
}

export interface RecipeIngredientOption {
  id: string;
  sku: string;
  name: string;
  unit: string;
  costPaise: number;
  /** Rupees per base unit (ml, g, pcs…). */
  unitCostInr: number;
  category: string | null;
  isAllergen: boolean;
  allergenType: string | null;
  defaultWastePercent: number;
  /** Made in store from a prep recipe. */
  prep?: { id: string; name: string; batchLabel: string; keepsDays: number } | null;
  /** Stores with stock on hand; null when stock levels are unavailable. */
  storesInStock?: number | null;
}

export interface RecipeVersionHistoryEntry {
  id: string;
  versionNumber: number;
  versionTag: string;
  status: RecipeStatus;
  createdBy: string;
  createdAt: string;
  publishedAt: string | null;
  retiredAt: string | null;
  summary: string;
  reasonTitle: string | null;
  reasonDescription: string | null;
  defaultSizeCode: string | null;
  defaultSizeLabel: string | null;
  costPerServe: number | null;
  marginPercent: number | null;
  sizeCodes: string[];
  targetMakeTime: string;
  storesCount: number;
  approvals: RecipeApprovalItem[];
  previousVersionId: string | null;
}

export interface RecipeVersionHistory {
  recipeId: string;
  recipeName: string;
  recipeCode: string;
  liveVersionId: string | null;
  liveVersionNumber: number | null;
  versions: RecipeVersionHistoryEntry[];
}

export interface RecipePilotKpi {
  id: string;
  label: string;
  value: string | null;
  comparison: string;
  targetText: string;
  targetMet: boolean | null;
}

export interface RecipePilotStoreRow {
  id: string;
  storeName: string;
  version: string;
  isPilot: boolean;
  rating: string | null;
  makeTime: string | null;
  remakes: string | null;
  cupsPerDay: number | null;
}

export interface RecipePilotSummary {
  recipeId: string;
  recipeName: string;
  pilotVersionId: string;
  pilotVersion: number;
  baseVersionId: string | null;
  baseVersion: number | null;
  startedAt: string;
  endsAt: string;
  dayNumber: number;
  totalDays: number;
  pilotStoresCount: number;
  totalStoresCount: number;
  endsLabel: string;
  planSummary: string;
  salesTracked: boolean;
  kpis: RecipePilotKpi[];
  storeRows: RecipePilotStoreRow[];
  comments: Array<{ id: string; quote: string; storeName: string; ratingLabel: string; dayLabel: string }>;
  baristas: Array<{ id: string; initials: string; name: string; storeName: string; confirmedAt: string }>;
  rolloutStoresCount: number;
  marginBefore: string;
  marginAfter: string;
  rolloutChanges: Array<{ id: string; label: string; value: string; highlight?: boolean }>;
  status: "active" | "ended";
}
