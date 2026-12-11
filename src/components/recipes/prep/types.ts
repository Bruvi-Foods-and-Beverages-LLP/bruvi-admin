export type PrepStorageType = "CHILLER" | "AMBIENT" | "FREEZER";
export type PrepBatchUnit = "L" | "KG";
export type PrepVersionStatus = "DRAFT_PENDING" | "LIVE" | "REJECTED" | "ARCHIVED";
export type PrepStorageFilter = "all" | "chiller" | "ambient" | "freezer" | "drafts";

export interface PrepRecipeListItem {
  id: string;
  name: string;
  code: string;
  station: string;
  batchLabel: string;
  keepsLabel: string;
  storageLabel: string;
  storageType: "chiller" | "ambient" | "freezer";
  usedInLabel: string;
  usedInCount: number;
  costLabel: string;
  statusLabel: string;
  isDraft: boolean;
  hasOpenDraft: boolean;
}

export interface PrepRecipeList {
  items: PrepRecipeListItem[];
  counts: { all: number; chiller: number; ambient: number; freezer: number; drafts: number };
}

export interface PrepItem {
  id: string;
  ingredientId: string;
  name: string;
  sku: string;
  unit: string;
  quantity: number;
  unitCostPaise: number;
  costPaise: number;
}

export interface PrepStep {
  id?: string;
  stepNumber: number;
  title: string;
  instruction: string;
}

export interface PrepVersionInfo {
  id: string;
  versionNumber: number;
  status: PrepVersionStatus;
  batchQuantity: number;
  batchUnit: PrepBatchUnit;
  keepsDays: number;
  storageType: PrepStorageType;
  storageNote: string | null;
  discardIf: string | null;
  remindRule: string | null;
  changeReason: string | null;
  costPerBatchPaise: number;
  costPerUnitPaise: number;
  createdAt: string;
  publishedAt: string | null;
  retiredAt: string | null;
  reviewedAt: string | null;
  reviewComment: string | null;
}

export interface PrepUsedInDrink {
  recipeId: string;
  name: string;
  sku: string;
  meta: string;
  perServe: Array<{ sizeLabel: string; quantity: number }>;
}

export interface PrepRecipeDetail {
  id: string;
  code: string;
  name: string;
  station: "Bar" | "Kitchen";
  ownerUserId: string | null;
  ownerName: string | null;
  outputIngredient: { id: string; name: string; sku: string; unit: string; costPaise: number } | null;
  version: PrepVersionInfo & { createdByName: string | null; reviewedByName: string | null };
  items: PrepItem[];
  steps: PrepStep[];
  live: (PrepVersionInfo & { items: PrepItem[] | null }) | null;
  liveVersionId: string | null;
  liveVersionNumber: number | null;
  draftVersionId: string | null;
  draftVersionNumber: number | null;
  draftStatus: PrepVersionStatus | null;
  liveStoresCount: number;
  usedIn: PrepUsedInDrink[];
  versions: Array<{
    id: string;
    versionNumber: number;
    status: PrepVersionStatus;
    changeReason: string | null;
    createdAt: string;
    publishedAt: string | null;
    retiredAt: string | null;
  }>;
}

export interface PrepOptions {
  currentUser: { id: string | null; name: string; role: string; initials: string };
  owners: Array<{ id: string; name: string }>;
}

export interface PrepSavePayload {
  name: string;
  station: "Bar" | "Kitchen";
  ownerUserId?: string | null;
  outputIngredientId?: string | null;
  batchQuantity: number;
  batchUnit: PrepBatchUnit;
  keepsDays: number;
  storageType: PrepStorageType;
  storageNote?: string;
  discardIf?: string;
  remindRule?: string;
  changeReason?: string;
  items: Array<{ ingredientId: string; quantity: number }>;
  steps: Array<{ title: string; instruction: string }>;
}

export const STORAGE_OPTIONS: Array<{ value: PrepStorageType; label: string }> = [
  { value: "CHILLER", label: "Chiller 2–4 °C" },
  { value: "AMBIENT", label: "Ambient" },
  { value: "FREEZER", label: "Freezer" },
];

export const storageLabel = (type: PrepStorageType, note?: string | null) =>
  note || STORAGE_OPTIONS.find((o) => o.value === type)?.label || type;

export const inr = (paise: number) => `₹${(paise / 100).toFixed(2)}`;

export const unitWord = (u: PrepBatchUnit) => (u === "KG" ? "kg" : "L");

export function generatePrepCode(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "";
  const chars =
    words.length === 1
      ? words[0].slice(0, 3).toUpperCase()
      : words
          .slice(0, 3)
          .map((w) => w[0]?.toUpperCase() ?? "")
          .join("");
  return `PR-${chars}`;
}
