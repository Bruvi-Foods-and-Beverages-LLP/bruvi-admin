import {
  computeMarginPercent,
  computeSizeCost,
  detailToDraftContent,
  type RecipeIngredientRow,
  type RecipeMethodStep,
  type RecipeSizeConfig,
} from "@/components/recipes/new/types";
import type { RecipeDetailItem } from "@/types/recipes";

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
  /** Live version number, or 0 when the recipe has never gone live. */
  liveVersion: number;
  liveStoresCount: number;
  draftVersion: number;
  /** Version whose content the editor started from. */
  sourceVersionId: string;
  /** The open draft this edit replaces on submit, if any. */
  openDraftVersionId: string | null;
  restoredFromVersion?: string;
  otherOpenDraftVersion?: number;
  startedBy: string;
  autosavedAt: string;
  reasonForChange: string;
  trainingNote: string;
  targetMakeTimeSeconds: number | null;
  targetMarginPercent: number;
  /** KDS station label, e.g. "Bar · KDS Bar 1". */
  stationDetail: string;
  /** Training video for this draft; starts as the source version's. */
  trainingVideoUrl: string | null;
  trainingVideoName: string;
  /** The live version's video, to say whether it still matches. */
  liveTrainingVideoUrl: string | null;
  sizes: RecipeSizeConfig[];
  baselineCostBySize: Record<string, number>;
  baselineMarginBySize: Record<string, number>;
  /** The live version's lines per size, for allergen and method checks. */
  liveIngredientsBySize: Record<string, EditDraftIngredientRow[]> | null;
  ingredientsBySize: Record<string, EditDraftIngredientRow[]>;
  methodBySize: Record<string, EditDraftMethodStep[]>;
}

/**
 * Editor state from the version being edited (`source`) compared against the live version (`live`).
 * Rows/steps carry their live values as baselines so changes can be highlighted and listed.
 */
export function buildEditDraftState(opts: {
  source: RecipeDetailItem;
  live: RecipeDetailItem | null;
  latestVersionNumber: number;
  openDraftVersionId: string | null;
  startedBy: string;
  restoredFromVersion?: string;
}): RecipeEditDraftState {
  const { source, live } = opts;
  const content = detailToDraftContent(source);
  const liveContent = live ? detailToDraftContent(live) : null;

  const ingredientsBySize: Record<string, EditDraftIngredientRow[]> = {};
  Object.entries(content.ingredientsBySize).forEach(([sizeId, rows]) => {
    const liveRows = liveContent?.ingredientsBySize[sizeId] ?? [];
    ingredientsBySize[sizeId] = rows.map((r) => {
      const base = liveRows.find((lr) => lr.ingredientId && lr.ingredientId === r.ingredientId);
      return { ...r, baselineQty: base?.qty, baselineScalesWith: base?.scalesWith };
    });
  });

  const methodBySize: Record<string, EditDraftMethodStep[]> = {};
  Object.entries(content.methodBySize).forEach(([sizeId, steps]) => {
    const liveSteps = liveContent?.methodBySize[sizeId] ?? liveContent?.methodBySize[Object.keys(liveContent.methodBySize)[0]] ?? [];
    methodBySize[sizeId] = steps.map((st, i) => ({
      ...st,
      baselineInstruction: liveSteps[i]?.instruction,
      baselineTimeSeconds: liveSteps[i]?.timeSeconds,
    }));
  });

  const baselineCostBySize: Record<string, number> = {};
  const baselineMarginBySize: Record<string, number> = {};
  liveContent?.sizes.forEach((s) => {
    const cost = computeSizeCost(liveContent.ingredientsBySize[s.id] ?? []);
    baselineCostBySize[s.id] = cost;
    baselineMarginBySize[s.id] = computeMarginPercent(s.priceInr, cost);
  });

  const isEditingOpenDraft = opts.openDraftVersionId === source.versionId;
  const draftVersion = isEditingOpenDraft ? source.versionNumber : opts.latestVersionNumber + 1;

  return {
    recipeId: source.id,
    recipeName: source.name,
    recipeCode: source.sku,
    liveVersion: live?.versionNumber ?? 0,
    liveStoresCount: live?.liveStoresCount ?? 0,
    draftVersion,
    sourceVersionId: source.versionId,
    openDraftVersionId: opts.openDraftVersionId,
    restoredFromVersion: opts.restoredFromVersion,
    otherOpenDraftVersion:
      opts.openDraftVersionId && !isEditingOpenDraft ? source.draftVersionNumber ?? undefined : undefined,
    startedBy: opts.startedBy,
    autosavedAt: "",
    reasonForChange: "",
    trainingNote: "",
    targetMakeTimeSeconds: source.method.targetMakeTimeSeconds,
    targetMarginPercent: source.targetMargin,
    stationDetail: source.stationDetail || source.station,
    trainingVideoUrl: source.wizard?.trainingVideoUrl ?? null,
    trainingVideoName: "",
    liveTrainingVideoUrl: live?.wizard?.trainingVideoUrl ?? null,
    sizes: content.sizes,
    baselineCostBySize,
    baselineMarginBySize,
    liveIngredientsBySize: liveContent?.ingredientsBySize ?? null,
    ingredientsBySize,
    methodBySize,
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
  const sizeName = state.sizes.find((s) => s.id === activeSizeId)?.name ?? "";

  for (const r of state.ingredientsBySize[activeSizeId] ?? []) {
    if (isEditIngredientChanged(r)) {
      const shortName = r.name.split(" (")[0];
      entries.push({
        id: r.id,
        category: "ingredient",
        label: sizeName ? `${shortName} · ${sizeName}` : shortName,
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

/** Allergens on a size's lines now vs the live version: what was added or removed. */
export function allergenChanges(rows: EditDraftIngredientRow[], liveRows: EditDraftIngredientRow[] | null) {
  const names = (list: EditDraftIngredientRow[]) =>
    new Set(list.map((r) => r.allergen?.trim()).filter((a): a is string => Boolean(a)));
  if (!liveRows) return { added: [] as string[], removed: [] as string[] };
  const now = names(rows);
  const before = names(liveRows);
  return {
    added: [...now].filter((a) => !before.has(a)),
    removed: [...before].filter((a) => !now.has(a)),
  };
}
