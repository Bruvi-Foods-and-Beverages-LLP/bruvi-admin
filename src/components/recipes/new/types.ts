export type NewRecipeStep = 1 | 2 | 3 | 4;

export type StartFromMode = "blank" | "copy" | "lab";

export type LaunchMode = "pilot" | "all";

export interface RecipeSizeConfig {
  id: string;
  name: string;
  volumeLabel: string;
  enabled: boolean;
  priceInr: number;
}

export interface RecipeIngredientRow {
  id: string;
  inventoryCode: string;
  name: string;
  subtitle?: string;
  isPrep?: boolean;
  scalesWith: string;
  qty: number;
  unit: string;
  unitCostPerUnit: number;
  allergen?: string;
  caffeineMg?: number;
}

export interface ModifierImpactOption {
  label: string;
  qtyLabel: string;
  deltaCostLabel?: string;
  isDefault?: boolean;
}

export interface ModifierImpactGroup {
  id: string;
  modifierName: string;
  ingredientLabel: string;
  options: ModifierImpactOption[];
}

export interface RecipeMethodStep {
  id: string;
  title: string;
  instruction: string;
  timeSeconds: number;
  ingredientLabel?: string;
  usesBinding?: string;
  station: string;
  commonMistake?: string;
  mistakePhotoUrl?: string;
}

export interface InventoryCatalogOption {
  id: string;
  inventoryCode: string;
  name: string;
  subtitle: string;
  tag?: { label: string; tone: "milk" | "prep" | "vegan" };
  pricePerUnitLabel: string;
  unitCostPerUnit: number;
  defaultUnit: string;
  defaultQty: number;
  defaultScalesWith: string;
  allergen?: string;
  caffeineMg?: number;
  isPrep?: boolean;
}

export interface NewRecipeDraft {
  name: string;
  subtitle: string;
  code: string;
  codeTouched: boolean;
  category: string;
  station: string;
  owner: string;
  menuItem: string;
  description: string;
  startFrom: StartFromMode;
  photoUrl: string;
  photoName: string;
  sizes: RecipeSizeConfig[];
  servedHot: boolean;
  servedIced: boolean;
  targetMarginPercent: number;
  ingredientsBySize: Record<string, RecipeIngredientRow[]>;
  methodBySize: Record<string, RecipeMethodStep[]>;
  baristasConfirmMethod: boolean;
  trainingVideoName: string;
  launchMode: LaunchMode;
  launchStart: string;
  approverNote: string;
}

export const INVENTORY_CATALOG_OPTIONS: InventoryCatalogOption[] = [
  {
    id: "inv-crm-25",
    inventoryCode: "INV-CRM-25",
    name: "Fresh cream 25% (Amul)",
    subtitle: "INV-CRM-25 · 1 L pack · in stock at 12 stores",
    tag: { label: "Milk", tone: "milk" },
    pricePerUnitLabel: "₹240 / L",
    unitCostPerUnit: 0.24,
    defaultUnit: "ml",
    defaultQty: 20,
    defaultScalesWith: "Cream cap · ×0 / 0.6 / 1 / 1.4",
    allergen: "Milk / dairy",
  },
  {
    id: "inv-whp-35",
    inventoryCode: "INV-WHP-35",
    name: "Whipping cream 35% (Rich's)",
    subtitle: "INV-WHP-35 · 1 L · in stock at 9 stores",
    tag: { label: "Milk", tone: "milk" },
    pricePerUnitLabel: "₹310 / L",
    unitCostPerUnit: 0.31,
    defaultUnit: "ml",
    defaultQty: 25,
    defaultScalesWith: "Cream cap · ×0 / 0.6 / 1 / 1.4",
    allergen: "Milk / dairy",
  },
  {
    id: "prep-salted-cream",
    inventoryCode: "PREP-SC-01",
    name: "Salted cream",
    subtitle: "Prep recipe · made in store from fresh cream",
    tag: { label: "Prep", tone: "prep" },
    pricePerUnitLabel: "₹280 / L",
    unitCostPerUnit: 0.28,
    defaultUnit: "ml",
    defaultQty: 45,
    defaultScalesWith: "Cream cap",
    allergen: "Milk / dairy",
    isPrep: true,
  },
  {
    id: "inv-oat-crm",
    inventoryCode: "INV-OAT-CRM",
    name: "Oat cream (Oatly)",
    subtitle: "INV-OAT-CRM · 1 L · in stock at 4 stores",
    tag: { label: "Vegan", tone: "vegan" },
    pricePerUnitLabel: "₹420 / L",
    unitCostPerUnit: 0.42,
    defaultUnit: "ml",
    defaultQty: 30,
    defaultScalesWith: "Cream cap · ×0 / 0.6 / 1 / 1.4",
  },
  {
    id: "inv-rbst-1k",
    inventoryCode: "INV-RBST-1K",
    name: "Robusta, phin grind",
    subtitle: "INV-RBST-1K · 1 kg bag · in stock at 12 stores",
    pricePerUnitLabel: "₹650 / kg",
    unitCostPerUnit: 0.65,
    defaultUnit: "g",
    defaultQty: 22,
    defaultScalesWith: "Strength",
    caffeineMg: 140,
  },
  {
    id: "inv-cndm-400",
    inventoryCode: "INV-CNDM-400",
    name: "Condensed milk (Amul)",
    subtitle: "INV-CNDM-400 · 400 g · in stock at 12 stores",
    tag: { label: "Milk", tone: "milk" },
    pricePerUnitLabel: "₹250 / L",
    unitCostPerUnit: 0.25,
    defaultUnit: "ml",
    defaultQty: 30,
    defaultScalesWith: "Sweetness",
    allergen: "Milk / dairy",
  },
];

export const INITIAL_LARGE_INGREDIENTS: RecipeIngredientRow[] = [
  {
    id: "ing-1",
    inventoryCode: "INV-RBST-1K",
    name: "Robusta, phin grind",
    subtitle: "INV-RBST-1K",
    scalesWith: "Strength",
    qty: 22,
    unit: "g",
    unitCostPerUnit: 0.65,
    caffeineMg: 140,
  },
  {
    id: "ing-2",
    inventoryCode: "WATER-92",
    name: "Hot water, 92 °C",
    subtitle: "Bloom 20 ml first",
    scalesWith: "Fixed",
    qty: 90,
    unit: "ml",
    unitCostPerUnit: 0.1 / 90,
  },
  {
    id: "ing-3",
    inventoryCode: "INV-CNDM-400",
    name: "Condensed milk (Amul)",
    subtitle: "INV-CNDM-400",
    scalesWith: "Sweetness",
    qty: 30,
    unit: "ml",
    unitCostPerUnit: 0.25,
    allergen: "Milk / dairy",
  },
  {
    id: "ing-4",
    inventoryCode: "ICE-STORE",
    name: "Ice",
    subtitle: "Made in store",
    scalesWith: "Ice level",
    qty: 150,
    unit: "g",
    unitCostPerUnit: 0.01,
  },
  {
    id: "ing-5",
    inventoryCode: "PREP-SC-01",
    name: "Salted cream",
    subtitle: "1 L batch · keeps 2 days",
    isPrep: true,
    scalesWith: "Cream cap",
    qty: 45,
    unit: "ml",
    unitCostPerUnit: 0.28,
    allergen: "Milk / dairy",
  },
  {
    id: "ing-6",
    inventoryCode: "INV-PKG-16D",
    name: "Cup, lid and straw",
    subtitle: "INV-PKG-16D · 16 oz",
    scalesWith: "Fixed",
    qty: 1,
    unit: "set",
    unitCostPerUnit: 12.5,
  },
];

export const INITIAL_METHOD_STEPS: RecipeMethodStep[] = [
  {
    id: "step-1",
    title: "Start the phin",
    instruction:
      "22 g robusta, bloom with 20 ml water for 30 s, then top to 90 ml. It drips for 4 min on the rack while you build the cup.",
    timeSeconds: 20,
    ingredientLabel: "Robusta 22 g",
    usesBinding: "ing-1",
    station: "Bar",
  },
  {
    id: "step-2",
    title: "Sweeten the cup",
    instruction: "Condensed milk into the bottom of the cup.",
    timeSeconds: 10,
    ingredientLabel: "Condensed milk 30 ml",
    usesBinding: "ing-3",
    station: "Bar",
  },
  {
    id: "step-3",
    title: "Ice",
    instruction: "To the second line of the cup.",
    timeSeconds: 10,
    ingredientLabel: "Ice 150 g",
    usesBinding: "ing-4",
    station: "Bar",
  },
  {
    id: "step-4",
    title: "Pour the coffee",
    instruction: "Pour the phin over the ice and stir three times.",
    timeSeconds: 15,
    usesBinding: "",
    station: "Bar",
  },
  {
    id: "step-5",
    title: "Salted cream cap",
    instruction:
      "Pour 45 ml salted cream over the back of a spoon so it floats. Do not stir. Lid on, straw beside the cup.",
    timeSeconds: 20,
    ingredientLabel: "Salted cream 45 ml",
    usesBinding: "ing-5",
    station: "Bar",
    commonMistake:
      "Cream poured straight in sinks and the drink turns beige. Show the float in the photo.",
  },
];

export function createInitialDraft(): NewRecipeDraft {
  return {
    name: "",
    subtitle: "",
    code: "",
    codeTouched: false,
    category: "Vietnamese",
    station: "Bar · KDS Bar 1",
    owner: "Tran L. · Bev R&D",
    menuItem: "",
    description: "",
    startFrom: "blank",
    photoUrl: "",
    photoName: "",
    sizes: [
      { id: "regular", name: "Regular", volumeLabel: "250 ml", enabled: true, priceInr: 220 },
      { id: "large", name: "Large", volumeLabel: "350 ml", enabled: true, priceInr: 280 },
      { id: "jumbo", name: "Jumbo", volumeLabel: "500 ml", enabled: false, priceInr: 340 },
    ],
    servedHot: false,
    servedIced: true,
    targetMarginPercent: 75,
    ingredientsBySize: {
      regular: [],
      large: INITIAL_LARGE_INGREDIENTS,
      jumbo: [],
    },
    methodBySize: {
      regular: INITIAL_METHOD_STEPS,
      large: INITIAL_METHOD_STEPS,
      jumbo: INITIAL_METHOD_STEPS,
    },
    baristasConfirmMethod: true,
    trainingVideoName: "",
    launchMode: "pilot",
    launchStart: "Mon 19 Oct, at opening",
    approverNote: "",
  };
}

export function generateRecipeCode(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return "";
  const initials = cleaned
    .slice(0, 4)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
  return `VN-${initials}`;
}

export function computeIngredientCost(row: RecipeIngredientRow): number {
  return Number((row.qty * row.unitCostPerUnit).toFixed(2));
}

export function computeSizeCost(rows: RecipeIngredientRow[]): number {
  return Number(rows.reduce((sum, r) => sum + computeIngredientCost(r), 0).toFixed(2));
}

export function computeMarginPercent(priceInr: number, costInr: number): number {
  if (priceInr <= 0) return 0;
  return Number((((priceInr - costInr) / priceInr) * 100).toFixed(1));
}

export function formatTimeSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function parseVolumeMl(volumeLabel: string): number {
  const match = volumeLabel.match(/(\d+(\.\d+)?)/);
  return match ? parseFloat(match[1]) : 350;
}

export function computeVolumeRatio(fromSize: RecipeSizeConfig, toSize: RecipeSizeConfig): number {
  const fromMl = parseVolumeMl(fromSize.volumeLabel);
  const toMl = parseVolumeMl(toSize.volumeLabel);
  if (fromMl <= 0) return 1;
  return Number((toMl / fromMl).toFixed(2));
}

/**
 * Dynamically derives modifier impact rows from the size's ingredient list
 * based on each ingredient's `scalesWith` binding.
 */
export function buildModifierImpacts(rows: RecipeIngredientRow[]): ModifierImpactGroup[] {
  const groups: ModifierImpactGroup[] = [];

  const sweetnessRow = rows.find((r) => r.scalesWith === "Sweetness");
  if (sweetnessRow) {
    const q = sweetnessRow.qty;
    groups.push({
      id: "mod-sweetness",
      modifierName: "Sweetness",
      ingredientLabel: `${sweetnessRow.name.split(" (")[0]}, ${sweetnessRow.unit}`,
      options: [
        { label: "None", qtyLabel: "0" },
        { label: "Less", qtyLabel: String(Math.round(q * 0.67)) },
        { label: "Regular", qtyLabel: String(q), isDefault: true },
        { label: "Extra", qtyLabel: String(Math.round(q * 1.33)) },
      ],
    });
  }

  const iceRow = rows.find((r) => r.scalesWith === "Ice level");
  if (iceRow) {
    const q = iceRow.qty;
    groups.push({
      id: "mod-ice",
      modifierName: "Ice",
      ingredientLabel: `${iceRow.name.split(" (")[0]}, ${iceRow.unit}`,
      options: [
        { label: "None", qtyLabel: "0" },
        { label: "Light", qtyLabel: String(Math.round(q * 0.6)) },
        { label: "Regular", qtyLabel: String(q), isDefault: true },
        { label: "Extra", qtyLabel: String(Math.round(q * 1.4)) },
      ],
    });
  }

  const strengthRow = rows.find((r) => r.scalesWith === "Strength");
  if (strengthRow) {
    const q = strengthRow.qty;
    const strongQty = Math.round(q * 1.5);
    const extraCost = ((strongQty - q) * strengthRow.unitCostPerUnit).toFixed(2);
    groups.push({
      id: "mod-strength",
      modifierName: "Strength",
      ingredientLabel: `${strengthRow.name.split(",")[0]}, ${strengthRow.unit}`,
      options: [
        { label: "Regular", qtyLabel: String(q), isDefault: true },
        { label: "Strong", qtyLabel: `${strongQty} · +₹${extraCost}` },
      ],
    });
  }

  const creamRow = rows.find((r) => r.scalesWith === "Cream cap");
  if (creamRow) {
    const q = creamRow.qty;
    groups.push({
      id: "mod-cream",
      modifierName: "Cream cap",
      ingredientLabel: `${creamRow.name.split(" (")[0]}, ${creamRow.unit}`,
      options: [
        { label: "None", qtyLabel: "0" },
        { label: "Light", qtyLabel: String(Math.round(q * 0.6)) },
        { label: "Regular", qtyLabel: String(q), isDefault: true },
        { label: "Extra", qtyLabel: String(Math.round(q * 1.4)) },
      ],
    });
  }

  return groups;
}
