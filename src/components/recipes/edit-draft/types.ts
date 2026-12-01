import type {
  RecipeIngredientRow,
  RecipeMethodStep,
  RecipeSizeConfig,
} from "@/components/recipes/new/types";

export type EditDraftTab = "ingredients" | "method" | "reason";

export interface EditDraftIngredientRow extends RecipeIngredientRow {
  baselineQty?: number;
  baselineScalesWith?: string;
}

export interface EditDraftMethodStep extends RecipeMethodStep {
  baselineInstruction?: string;
  baselineTimeSeconds?: number;
  reconfirmRequired?: boolean;
}

export interface DraftChangeEntry {
  id: string;
  category: "ingredient" | "method";
  label: string;
  diffText: string;
}

export interface RecipeEditDraftState {
  recipeId: string;
  recipeName: string;
  recipeCode: string;
  liveVersion: number;
  draftVersion: number;
  restoredFromVersion?: string;
  otherOpenDraftVersion?: number;
  startedBy: string;
  autosavedAt: string;
  reasonForChange: string;
  trainingNote: string;
  trainingVideoLabel: string;
  appRatingScore: string;
  appRatingMeta: string;
  targetMarginPercent: number;
  sizes: RecipeSizeConfig[];
  baselineCostBySize: Record<string, number>;
  baselineMarginBySize: Record<string, number>;
  ingredientsBySize: Record<string, EditDraftIngredientRow[]>;
  methodBySize: Record<string, EditDraftMethodStep[]>;
}

export const INITIAL_EDIT_LARGE_INGREDIENTS: EditDraftIngredientRow[] = [
  {
    id: "ed-1",
    inventoryCode: "PREP-CBC-18H",
    name: "Cold brew concentrate",
    subtitle: "Prep recipe · 18 h steep",
    scalesWith: "Strength",
    qty: 120,
    baselineQty: 120,
    unit: "ml",
    unitCostPerUnit: 0.18,
    caffeineMg: 150,
  },
  {
    id: "ed-2",
    inventoryCode: "INV-CNDM-400",
    name: "Condensed milk (Amul)",
    subtitle: "INV-CNDM-400",
    scalesWith: "Sweetness",
    qty: 25,
    baselineQty: 30,
    unit: "ml",
    unitCostPerUnit: 0.25,
    allergen: "Milk / dairy",
  },
  {
    id: "ed-3",
    inventoryCode: "ICE-STORE",
    name: "Ice",
    subtitle: "Made in store",
    scalesWith: "Ice level",
    qty: 150,
    baselineQty: 150,
    unit: "g",
    unitCostPerUnit: 0.01,
  },
  {
    id: "ed-4",
    inventoryCode: "INV-CRM-25",
    name: "Fresh cream 25%",
    subtitle: "INV-CRM-25",
    scalesWith: "Cream cap",
    qty: 40,
    baselineQty: 40,
    unit: "ml",
    unitCostPerUnit: 0.24,
    allergen: "Milk / dairy",
  },
  {
    id: "ed-5",
    inventoryCode: "INV-MLK-1L",
    name: "Whole milk",
    subtitle: "INV-MLK-1L",
    scalesWith: "Cream cap",
    qty: 20,
    baselineQty: 20,
    unit: "ml",
    unitCostPerUnit: 0.06,
    allergen: "Milk / dairy",
  },
  {
    id: "ed-6",
    inventoryCode: "INV-SLT-FLK",
    name: "Sea salt flakes",
    subtitle: "INV-SLT-FLK",
    scalesWith: "Cream cap",
    qty: 0.5,
    baselineQty: 0.6,
    unit: "g",
    unitCostPerUnit: 0.5,
  },
  {
    id: "ed-7",
    inventoryCode: "INV-PKG-16D",
    name: "Cup, lid and straw",
    subtitle: "INV-PKG-16D · 16 oz",
    scalesWith: "Fixed",
    qty: 1,
    baselineQty: 1,
    unit: "set",
    unitCostPerUnit: 12.5,
  },
];

export const INITIAL_EDIT_METHOD_STEPS: EditDraftMethodStep[] = [
  {
    id: "edm-1",
    title: "Fill cup with ice",
    instruction: "To the top line; scale by the ice choice on the ticket.",
    baselineInstruction: "To the top line; scale by the ice choice on the ticket.",
    timeSeconds: 10,
    baselineTimeSeconds: 10,
    ingredientLabel: "Ice 150 g",
    usesBinding: "ed-3",
    station: "Bar",
  },
  {
    id: "edm-2",
    title: "Condensed milk",
    instruction: "Pour 25 ml",
    baselineInstruction: "Pour 30 ml",
    timeSeconds: 8,
    baselineTimeSeconds: 8,
    ingredientLabel: "Condensed milk 25 ml",
    usesBinding: "ed-2",
    station: "Bar",
    reconfirmRequired: true,
  },
  {
    id: "edm-3",
    title: "Cold brew",
    instruction: "120 ml concentrate; add 30 ml espresso per extra shot.",
    baselineInstruction: "120 ml concentrate; add 30 ml espresso per extra shot.",
    timeSeconds: 15,
    baselineTimeSeconds: 15,
    ingredientLabel: "Cold brew 120 ml",
    usesBinding: "ed-1",
    station: "Bar",
  },
  {
    id: "edm-4",
    title: "Salted cream",
    instruction: "Whip cream, milk and salt for 8 s; float it on top.",
    baselineInstruction: "Whip cream, milk and salt for 8 s; float it on top.",
    timeSeconds: 55,
    baselineTimeSeconds: 55,
    ingredientLabel: "Cream 40 ml",
    usesBinding: "ed-4",
    station: "Bar",
  },
];

export function createInitialEditDraftState(
  recipeId: string,
  recipeName = "Salted Cream Cold Brew",
  liveVersion = 4
): RecipeEditDraftState {
  const scaleRows = (factor: number, suffix: string): EditDraftIngredientRow[] =>
    INITIAL_EDIT_LARGE_INGREDIENTS.map((r) => ({
      ...r,
      id: `${r.id}_${suffix}`,
      qty: r.unit === "set" ? r.qty : Number((r.qty * factor).toFixed(1)),
      baselineQty:
        r.baselineQty !== undefined
          ? r.unit === "set"
            ? r.baselineQty
            : Number((r.baselineQty * factor).toFixed(1))
          : undefined,
    }));

  return {
    recipeId,
    recipeName,
    recipeCode: "VN-SCCB",
    liveVersion,
    draftVersion: liveVersion + 1,
    startedBy: "Tran L.",
    autosavedAt: "11:04 am",
    reasonForChange: "Customer feedback: too sweet",
    trainingNote:
      "Less sweet by default now: 25 ml, not 30. Customers said it was too sweet.",
    trainingVideoLabel: `v${liveVersion} video still matches · 0:42`,
    appRatingScore: "3.9",
    appRatingMeta: "42 ratings · 3 is just right",
    targetMarginPercent: 75,
    sizes: [
      { id: "regular", name: "Regular", volumeLabel: "250 ml", enabled: true, priceInr: 220 },
      { id: "large", name: "Large", volumeLabel: "350 ml", enabled: true, priceInr: 280 },
      { id: "jumbo", name: "Jumbo", volumeLabel: "500 ml", enabled: true, priceInr: 340 },
    ],
    baselineCostBySize: {
      regular: 41.8,
      large: 54.2,
      jumbo: 70.6,
    },
    baselineMarginBySize: {
      regular: 81.0,
      large: 80.6,
      jumbo: 79.2,
    },
    ingredientsBySize: {
      regular: scaleRows(0.7, "reg"),
      large: INITIAL_EDIT_LARGE_INGREDIENTS,
      jumbo: scaleRows(1.4, "jmb"),
    },
    methodBySize: {
      regular: INITIAL_EDIT_METHOD_STEPS,
      large: INITIAL_EDIT_METHOD_STEPS,
      jumbo: INITIAL_EDIT_METHOD_STEPS,
    },
  };
}

export function isEditIngredientChanged(row: EditDraftIngredientRow): boolean {
  if (row.baselineQty === undefined) return true;
  return row.qty !== row.baselineQty;
}

export function isEditMethodChanged(step: EditDraftMethodStep): boolean {
  if (step.baselineInstruction === undefined && step.baselineTimeSeconds === undefined) {
    return true;
  }
  return (
    (step.baselineInstruction !== undefined &&
      step.instruction.trim() !== step.baselineInstruction.trim()) ||
    (step.baselineTimeSeconds !== undefined &&
      step.timeSeconds !== step.baselineTimeSeconds)
  );
}

export function collectDraftChanges(
  state: RecipeEditDraftState,
  activeSizeId: string
): DraftChangeEntry[] {
  const entries: DraftChangeEntry[] = [];
  const sizeName = state.sizes.find((s) => s.id === activeSizeId)?.name ?? "Large";

  for (const r of state.ingredientsBySize[activeSizeId] ?? []) {
    if (isEditIngredientChanged(r)) {
      const shortName = r.name.split(" (")[0];
      entries.push({
        id: r.id,
        category: "ingredient",
        label: `${shortName} · ${sizeName}`,
        diffText:
          r.baselineQty !== undefined
            ? `${r.baselineQty} → ${r.qty} ${r.unit}`
            : `Added ${r.qty} ${r.unit}`,
      });
    }
  }

  (state.methodBySize[activeSizeId] ?? []).forEach((s, idx) => {
    if (isEditMethodChanged(s)) {
      entries.push({
        id: s.id,
        category: "method",
        label: `Method step ${idx + 1}`,
        diffText: s.instruction,
      });
    }
  });

  return entries;
}
