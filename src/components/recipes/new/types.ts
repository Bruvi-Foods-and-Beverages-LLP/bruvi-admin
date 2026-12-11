import { isWholeStockUnit } from "@/lib/inventory/stock-units";
import type { RecipeDetailItem, RecipeIngredientOption, RecipeOptions } from "@/types/recipes";
import type { ModifierGroupDetail } from "@/types/catalog";
import type { RecipeFormulationPayload, RecipeStepPayload } from "@/lib/api/recipes";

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
  /** `ingredients.id` in the backend; required to save the line. */
  ingredientId?: string;
  inventoryCode: string;
  name: string;
  subtitle?: string;
  isPrep?: boolean;
  /** "Fixed", "Cup size" (legacy) or `MOD:<modifier group id>`. */
  scalesWith: string;
  qty: number;
  unit: string;
  unitCostPerUnit: number;
  allergen?: string;
  caffeineMg?: number;
  /**
   * True once someone set this size's quantity themselves (or it came from a saved recipe).
   * Until then it was filled in from another size and keeps following that size, scaled.
   */
  qtyEdited?: boolean;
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
  /** Edit draft: the row id the step uses. */
  usesBinding?: string;
  /** Wizard: ingredient ids the step uses, in BOM order. */
  usesBindings?: string[];
  station: string;
  commonMistake?: string;
  mistakePhotoUrl?: string;
}

export interface InventoryCatalogOption {
  /** `ingredients.id` in the backend. */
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

export interface DraftActivity {
  startedAt: string;
  ingredientsAt: string | null;
  methodAt: string | null;
}

export interface NewRecipeDraft {
  name: string;
  subtitle: string;
  code: string;
  codeTouched: boolean;
  category: string;
  station: "Bar" | "Kitchen";
  /** KDS station label, e.g. "Bar · KDS Bar 1". */
  stationDetail: string;
  /** "Name · Role" of the recipe owner. */
  owner: string;
  /** The owner was typed in rather than picked from the admins. */
  ownerIsCustom: boolean;
  menuItem: string;
  description: string;
  startFrom: StartFromMode;
  /** Recipe the draft was copied from (copy, or the LAB batch's recipe). */
  copiedFromRecipeId: string;
  labBatchId: string;
  /** Name and version of the copied recipe, or the LAB batch; shown in the activity log. */
  startFromLabel: string;
  photoUrl: string;
  photoName: string;
  sizes: RecipeSizeConfig[];
  servedHot: boolean;
  servedIced: boolean;
  targetMarginPercent: number;
  targetMakeSeconds: number;
  ingredientsBySize: Record<string, RecipeIngredientRow[]>;
  /** One method for every size; quantities come from the size's ingredient lines. */
  method: RecipeMethodStep[];
  baristasConfirmMethod: boolean;
  trainingVideoUrl: string;
  trainingVideoName: string;
  launchMode: LaunchMode;
  launchOutletIds: string[];
  launchPilotDays: number;
  /** ISO time the launch starts (store opening). */
  launchStartAt: string;
  approverNote: string;
  activity: DraftActivity;
}

/**
 * A size's own name. Stored labels can already carry the volume ("Regular · 250 ml"),
 * so the volume part is dropped; the volume lives in `volumeLabel`.
 */
export function sizeNameOf(label: string): string {
  const name = label
    .split(/\s*[·•|,(]\s*|\s+-\s+/)
    .map((part) => part.replace(/\s*\d+(\.\d+)?\s*(ml|l|oz|g)\)?$/i, "").trim())
    .filter(Boolean)
    .join(" · ")
    .trim();
  return name || label.trim();
}

/** "Regular · 250 ml"; the volume is shown once, and only when known. */
export function sizeLabel(size: Pick<RecipeSizeConfig, "name" | "volumeLabel">): string {
  const name = sizeNameOf(size.name);
  return size.volumeLabel && parseVolumeMl(size.volumeLabel) > 0 ? `${name} · ${size.volumeLabel}` : name;
}

/**
 * A new recipe's sizes: the catalog's Size options (Regular, Large, Jumbo), all switched on.
 * The backend marks each default size `usual`; the first size is the fallback.
 */
export function sizesFromOptions(options: RecipeOptions | null): RecipeSizeConfig[] {
  const sizes = options?.sizes ?? [];
  if (sizes.length === 0) return [];
  const anyUsual = sizes.some((s) => s.usual);
  return sizes.map((s, i) => ({
    id: s.code,
    name: sizeNameOf(s.label),
    volumeLabel: s.volumeMl > 0 ? `${s.volumeMl} ml` : "",
    enabled: anyUsual ? s.usual : i === 0,
    priceInr: Math.round(s.pricePaise / 100),
  }));
}

export function createInitialDraft(): NewRecipeDraft {
  return {
    name: "",
    subtitle: "",
    code: "",
    codeTouched: false,
    category: "",
    station: "Bar",
    stationDetail: "",
    owner: "",
    ownerIsCustom: false,
    menuItem: "",
    description: "",
    startFrom: "blank",
    copiedFromRecipeId: "",
    labBatchId: "",
    startFromLabel: "",
    photoUrl: "",
    photoName: "",
    sizes: [],
    servedHot: true,
    servedIced: true,
    targetMarginPercent: 75,
    targetMakeSeconds: 90,
    ingredientsBySize: {},
    method: [],
    baristasConfirmMethod: true,
    trainingVideoUrl: "",
    trainingVideoName: "",
    launchMode: "pilot",
    launchOutletIds: [],
    launchPilotDays: 7,
    launchStartAt: "",
    approverNote: "",
    activity: { startedAt: new Date().toISOString(), ingredientsAt: null, methodAt: null },
  };
}

const wordsOf = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

/**
 * Recipe code from the category and name, e.g. "Vietnamese" + "Cà Phê Muối" → "VI-CPM".
 * A single-word name uses its first letters so the code is never one character.
 */
export function generateRecipeCode(name: string, category = ""): string {
  const words = wordsOf(name.split(" · ")[0] ?? name);
  if (words.length === 0) return "";
  const body =
    words.length === 1
      ? words[0].slice(0, 4).toUpperCase()
      : words
          .slice(0, 4)
          .map((w) => w[0]?.toUpperCase() ?? "")
          .join("");
  const catWords = wordsOf(category);
  const prefix =
    catWords.length === 0
      ? ""
      : catWords.length === 1
        ? catWords[0].slice(0, 2).toUpperCase()
        : catWords
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() ?? "")
            .join("");
  return prefix ? `${prefix}-${body}` : body;
}

/** Adds -2, -3… until the code is not taken. */
export function uniqueRecipeCode(code: string, taken: Set<string>): string {
  if (!code || !taken.has(code)) return code;
  let n = 2;
  while (taken.has(`${code}-${n}`)) n += 1;
  return `${code}-${n}`;
}

export const RECIPE_CODE_RE = /^[A-Z0-9][A-Z0-9-]{1,63}$/;

export type BasicsField = "name" | "code" | "category" | "station" | "owner" | "menuItem" | "sizes" | "served";

/** Field errors that stop the wizard leaving the Basics step. */
export function validateBasics(
  draft: NewRecipeDraft,
  ctx: { takenCodes?: Set<string>; linkedMenuItemIds?: Set<string> } = {}
): Partial<Record<BasicsField, string>> {
  const errors: Partial<Record<BasicsField, string>> = {};
  const code = draft.code.trim().toUpperCase();
  if (!draft.name.trim()) errors.name = "Add a recipe name.";
  if (!code) errors.code = "Add a recipe code.";
  else if (!RECIPE_CODE_RE.test(code)) errors.code = "2–64 letters, digits or dashes.";
  else if (ctx.takenCodes?.has(code)) errors.code = "Another recipe already uses this code.";
  if (!draft.category.trim()) errors.category = "Choose a category.";
  if (!draft.stationDetail.trim()) errors.station = "Choose a station.";
  if (!draft.owner.split(" · ")[0]?.trim()) errors.owner = "Choose or type an owner.";
  if (draft.menuItem && ctx.linkedMenuItemIds?.has(draft.menuItem)) {
    errors.menuItem = "This menu item already has a recipe.";
  }
  if (!draft.sizes.some((s) => s.enabled)) errors.sizes = "Turn on at least one size.";
  if (!draft.servedHot && !draft.servedIced) errors.served = "Choose hot, iced or both.";
  return errors;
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

/** "0:20", "20", "1:05" → seconds. */
export function parseTimeInput(val: string): number {
  if (val.includes(":")) {
    const [m, s] = val.split(":").map((n) => parseInt(n, 10) || 0);
    return Math.max(0, m * 60 + s);
  }
  return Math.max(0, parseInt(val, 10) || 0);
}

export function parseVolumeMl(volumeLabel: string): number {
  const match = volumeLabel.match(/(\d+(\.\d+)?)/);
  return match ? parseFloat(match[1]) : 350;
}

/** How much bigger `toSize`'s cup is than `fromSize`'s, e.g. Large 350 → Jumbo 480 = 1.3714…. */
export function computeVolumeRatio(fromSize: RecipeSizeConfig, toSize: RecipeSizeConfig): number {
  const fromMl = parseVolumeMl(fromSize.volumeLabel);
  const toMl = parseVolumeMl(toSize.volumeLabel);
  if (fromMl <= 0 || toMl <= 0) return 1;
  return toMl / fromMl;
}

/** "×1.4", for showing a ratio. */
export const ratioLabel = (ratio: number) => `×${Number(ratio.toFixed(1))}`;

/**
 * A quantity for another size, by cup volume, in whole units: 20 ml in a 350 ml Large is 14 ml
 * in a 250 ml Regular and 27 ml in a 480 ml Jumbo; 2 pumps become 1 and 3. Anything in the
 * recipe never rounds down to nothing.
 */
export function scaleQty(qty: number, unit: string, ratio: number): number {
  if (!(qty > 0)) return 0;
  if (isWholeStockUnit(unit)) return qty;
  return Math.max(1, Math.round(qty * ratio));
}

/** Same ingredient in another size: matched by inventory id, else by code. */
const sameIngredient = (a: RecipeIngredientRow, b: RecipeIngredientRow) =>
  a.ingredientId ? a.ingredientId === b.ingredientId : a.inventoryCode === b.inventoryCode;

/**
 * Adds a line to one size and a scaled copy to every other size that does not have that
 * ingredient yet. The copies follow the first size until someone edits them.
 */
export function addRowToAllSizes<R extends RecipeIngredientRow>(
  bySize: Record<string, R[]>,
  sizes: RecipeSizeConfig[],
  sizeId: string,
  row: R
): Record<string, R[]> {
  const from = sizes.find((s) => s.id === sizeId);
  const next = { ...bySize, [sizeId]: [...(bySize[sizeId] ?? []), { ...row, qtyEdited: true }] };
  if (!from) return next;
  sizes
    .filter((s) => s.id !== sizeId)
    .forEach((size) => {
      const rows = bySize[size.id] ?? [];
      if (rows.some((r) => sameIngredient(r, row))) return;
      next[size.id] = [
        ...rows,
        { ...row, id: `${row.id}_${size.id}`, qty: scaleQty(row.qty, row.unit, computeVolumeRatio(from, size)), qtyEdited: false },
      ];
    });
  return next;
}

/**
 * Sets one size's quantity for a line. That line is now set by hand; the same ingredient in
 * sizes nobody has edited follows it, scaled by cup volume.
 */
export function setRowQtyAcrossSizes<R extends RecipeIngredientRow>(
  bySize: Record<string, R[]>,
  sizes: RecipeSizeConfig[],
  sizeId: string,
  rowId: string,
  qty: number
): Record<string, R[]> {
  const from = sizes.find((s) => s.id === sizeId);
  const row = (bySize[sizeId] ?? []).find((r) => r.id === rowId);
  if (!row) return bySize;
  const next = { ...bySize, [sizeId]: bySize[sizeId]!.map((r) => (r.id === rowId ? { ...r, qty, qtyEdited: true } : r)) };
  if (!from) return next;
  sizes
    .filter((s) => s.id !== sizeId)
    .forEach((size) => {
      const rows = bySize[size.id];
      if (!rows?.some((r) => !r.qtyEdited && sameIngredient(r, row))) return;
      const scaled = scaleQty(qty, row.unit, computeVolumeRatio(from, size));
      next[size.id] = rows.map((r) => (!r.qtyEdited && sameIngredient(r, row) ? { ...r, qty: scaled } : r));
    });
  return next;
}

export const shortIngredientName = (name: string) => name.split(" (")[0].split(",")[0].trim();

export function formatQty(qty: number): string {
  return Number.isInteger(qty) ? String(qty) : String(Number(qty.toFixed(1)));
}

// ==============================================================================
// "SCALES WITH": MODIFIER GROUPS WITH RECIPE MULTIPLIERS
// ==============================================================================

export interface RecipeScaleGroup {
  /** Unique key: the catalog group id, or the option id for a per-option entry. */
  id: string;
  /** What a row's "Scales with" stores: MOD:<group id>, or OPT:<option id> for one option. */
  value: string;
  name: string;
  hint: string | null;
  kind: "level" | "count" | "choice";
  options: Array<{
    id: string;
    name: string;
    multiplier: number;
    isDefault: boolean;
    pricePaise: number;
    /** KDS wording for this pick: "Less sweet", "2 shots", "Oat milk", "No oat milk". */
    ticket: string;
  }>;
}

export interface ScaleOption {
  value: string;
  label: string;
  /** "×0 / 0.6 / 1 / 1.4" */
  multipliers?: string;
  hint?: string;
}

export const FIXED_SCALE = "Fixed";
export const CUP_SCALE = "Cup size";
export const modifierScaleValue = (groupId: string) => `MOD:${groupId}`;
export const optionScaleValue = (optionId: string) => `OPT:${optionId}`;
const isModifierScale = (v: string) => v.startsWith("MOD:") || v.startsWith("OPT:");

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 || unit.endsWith("s") ? "" : "s"}`;

/**
 * Every catalog customisation an ingredient can follow, by its type:
 * - LEVEL (Sweetness, Ice…): each option's recipe multiplier (×0 / 0.6 / 1 / 1.4).
 * - COUNT (Coffee shots, each syrup): the amount is per unit; n units = ×n, from the free
 *   units up to the option's maximum. A group with several options gives one entry each.
 * - CHOICE (Temperature, Milk…): one entry per option; the ingredient is used only while
 *   that option is picked. Size is left out: cup sizes are the recipe's own size tabs.
 * TEXT groups and inactive groups or options carry no amounts.
 */
export function scaleGroupsFrom(groups: ModifierGroupDetail[]): RecipeScaleGroup[] {
  const sorted = [...groups].sort((a, b) => a.displayOrder - b.displayOrder);
  return sorted
    .filter((g) => g.isActive !== false && g.code !== "size")
    .flatMap((g): RecipeScaleGroup[] => {
      const mods = [...g.modifiers].filter((m) => m.isAvailable !== false).sort((a, b) => a.displayOrder - b.displayOrder);
      const hint = g.hint ?? g.customHint ?? null;
      const type = g.groupType ?? (mods.some((m) => m.recipeMultiplier != null) ? "LEVEL" : "CHOICE");

      if (type === "LEVEL") {
        const options = mods
          .filter((m) => m.recipeMultiplier !== null && m.recipeMultiplier !== undefined)
          .map((m) => ({
            id: m.id,
            name: m.name,
            multiplier: Number(m.recipeMultiplier),
            isDefault: m.isDefault,
            pricePaise: m.pricePaise,
            ticket: choicePhrase(m.name, g.name),
          }));
        return options.length >= 2
          ? [{ id: g.id, value: modifierScaleValue(g.id), name: g.name, hint, kind: "level", options }]
          : [];
      }

      if (type === "COUNT") {
        const unit = g.unitLabel || "unit";
        const free = Math.max(0, g.includedQuantity ?? 0);
        return mods.flatMap((m): RecipeScaleGroup[] => {
          const max = Math.max(m.maxQuantity ?? 1, free, 1);
          const counts = Array.from({ length: max - free + 1 }, (_, i) => free + i);
          if (counts.length < 2) return [];
          const single = mods.length === 1;
          return [
            {
              id: single ? g.id : m.id,
              value: single ? modifierScaleValue(g.id) : optionScaleValue(m.id),
              name: single ? g.name : `${g.name}: ${m.name}`,
              hint: `Enter the amount for one ${unit}; it is multiplied by the ${plural(2, unit).slice(2)} the customer picks (${counts[0]}–${max}).`,
              kind: "count",
              options: counts.map((n) => ({
                id: `${m.id}:${n}`,
                name: plural(n, unit),
                multiplier: n,
                isDefault: n === free,
                pricePaise: Math.max(0, n - free) * m.pricePaise,
                ticket: single ? plural(n, unit) : n === 0 ? `No ${m.name.toLowerCase()}` : `${m.name} ${plural(n, unit)}`,
              })),
            },
          ];
        });
      }

      if (type === "CHOICE") {
        if (mods.length < 2) return [];
        return mods.map((m) => ({
          id: m.id,
          value: optionScaleValue(m.id),
          name: `${g.name}: ${m.name}`,
          hint: `Used only when the customer picks ${m.name}; left out for ${mods
            .filter((o) => o.id !== m.id)
            .map((o) => o.name)
            .join(", ")}.`,
          kind: "choice",
          options: [
            { id: m.id, name: m.name, multiplier: 1, isDefault: m.isDefault, pricePaise: m.pricePaise, ticket: m.name },
            {
              id: `${m.id}:other`,
              name: mods.length === 2 ? mods.find((o) => o.id !== m.id)!.name : `Other ${g.name.toLowerCase()}`,
              multiplier: 0,
              isDefault: !m.isDefault && mods.some((o) => o.isDefault),
              pricePaise: 0,
              ticket: `No ${m.name.toLowerCase()}`,
            },
          ],
        }));
      }
      return [];
    });
}

const multiplierLabel = (n: number) => String(Number(n.toFixed(2)));

export function scaleOptionsFor(groups: RecipeScaleGroup[], inUse: string[] = []): ScaleOption[] {
  const options: ScaleOption[] = [
    { value: FIXED_SCALE, label: "Fixed", hint: "The same amount whatever the customer picks." },
    ...groups.map((g) => ({
      value: g.value,
      label: g.name,
      multipliers:
        g.kind === "choice"
          ? "only when picked"
          : g.kind === "count"
            ? `×${g.options[0]!.multiplier}–${g.options[g.options.length - 1]!.multiplier} per ${g.options[1]!.name.replace(/^\d+ /, "").replace(/s$/, "")}`
            : `×${g.options.map((o) => multiplierLabel(o.multiplier)).join(" / ")}`,
      hint:
        g.hint ??
        `Follows the customer's ${g.name.toLowerCase()} choice: ${g.options
          .map((o) => `${o.name} ×${multiplierLabel(o.multiplier)}`)
          .join(", ")}.`,
    })),
  ];
  inUse.forEach((v) => {
    if (!options.some((o) => o.value === v)) {
      options.push({
        value: v,
        label: v === CUP_SCALE ? "Cup size" : isModifierScale(v) ? "Modifier (not on this menu item)" : v,
      });
    }
  });
  return options;
}

export function scaleLabel(value: string, groups: RecipeScaleGroup[]): string {
  if (!value) return "Fixed";
  if (isModifierScale(value)) return groups.find((g) => g.value === value)?.name ?? "Customisation (no longer in catalog)";
  return SCALE_FROM_API[value] ?? value;
}

const defaultOptionOf = (g: RecipeScaleGroup) =>
  g.options.find((o) => o.isDefault) ?? g.options.find((o) => o.multiplier === 1) ?? g.options[0];

/**
 * How each customer choice changes the ingredient bound to a modifier, in every size: for
 * "Sweetness" on condensed milk (14 / 20 / 27 ml), "Less ×0.6" puts 8 / 12 / 16 ml in the cup.
 * Amounts are whole units, like the sizes themselves.
 */
export function buildModifierImpacts(
  sizes: RecipeSizeConfig[],
  bySize: Record<string, RecipeIngredientRow[]>,
  groups: RecipeScaleGroup[]
): ModifierImpactGroup[] {
  return groups.flatMap((g) => {
    const bound = sizes
      .map((size) => ({ size, row: (bySize[size.id] ?? []).find((r) => r.scalesWith === g.value) }))
      .filter((b): b is { size: RecipeSizeConfig; row: RecipeIngredientRow } => Boolean(b.row));
    if (bound.length === 0) return [];
    const first = bound[0]!.row;
    const def = defaultOptionOf(g);
    const join = (vals: string[]) => (vals.every((v) => v === vals[0]) ? vals[0]! : vals.join(" / "));
    return [
      {
        id: g.id,
        modifierName: g.name,
        ingredientLabel: `${shortIngredientName(first.name)}, ${first.unit}${
          bound.length > 1 ? ` · ${bound.map((b) => b.size.name).join(" / ")}` : ""
        }`,
        options: g.options.map((o) => {
          const amounts = bound.map(({ row }) => (o.multiplier > 0 ? Math.max(1, Math.round(row.qty * o.multiplier)) : 0));
          const extra = bound.map(({ row }, i) => (amounts[i]! - row.qty) * row.unitCostPerUnit);
          return {
            label: o.name,
            qtyLabel: join(amounts.map((a) => formatQty(a))),
            isDefault: o.id === def?.id,
            deltaCostLabel:
              o.pricePaise > 0 && extra.some((e) => e > 0) ? `+₹${join(extra.map((e) => Math.max(0, e).toFixed(2)))}` : undefined,
          };
        }),
      },
    ];
  });
}

/** "Scales with" belongs to the ingredient, so it is set on that ingredient in every size. */
export function setRowScaleAcrossSizes<R extends RecipeIngredientRow>(
  bySize: Record<string, R[]>,
  sizeId: string,
  rowId: string,
  scalesWith: string
): Record<string, R[]> {
  const row = (bySize[sizeId] ?? []).find((r) => r.id === rowId);
  if (!row) return bySize;
  return Object.fromEntries(
    Object.entries(bySize).map(([id, rows]) => [
      id,
      rows.map((r) => (r.id === rowId || sameIngredient(r, row) ? { ...r, scalesWith } : r)),
    ])
  );
}

/** Ticket wording for a choice: "Less" + "Sweetness" → "Less sweet", "Regular" + "Ice level" → "Regular ice". */
export function choicePhrase(optionName: string, groupName: string): string {
  const noun = groupName
    .toLowerCase()
    .replace(/\s+level$/, "")
    .replace(/ness$/, "");
  return `${optionName} ${noun}`;
}

/**
 * A sample order for the KDS preview: the first modifier that has a lighter, non-zero option
 * uses it ("Less sweet"); every other bound modifier stays at its default.
 */
export function sampleKdsOrder(rows: RecipeIngredientRow[], groups: RecipeScaleGroup[]) {
  const bound = groups.filter((g) => rows.some((r) => r.scalesWith === g.value));
  let changedGroupId: string | null = null;
  const picks = bound.map((g) => {
    const def = defaultOptionOf(g);
    const lighter =
      changedGroupId === null
        ? g.options.find((o) => o.multiplier > 0 && def && o.multiplier < def.multiplier)
        : undefined;
    if (lighter) changedGroupId = g.id;
    const pick = lighter ?? def;
    return { group: g, option: pick, changed: Boolean(lighter) };
  });
  return { picks, changedGroupId };
}

// ==============================================================================
// API MAPPING
// ==============================================================================

const SCALE_TO_API: Record<string, string> = { Fixed: "FIXED", "Cup size": "SCALES_WITH_CUP" };
const SCALE_FROM_API: Record<string, string> = { FIXED: "Fixed", SCALES_WITH_CUP: "Cup size" };

/** Live ingredient → option shown in the add-ingredient drawer. */
export function toCatalogOption(opt: RecipeIngredientOption): InventoryCatalogOption {
  const perLabel = opt.unit === "ml" ? "L" : opt.unit === "g" ? "kg" : opt.unit;
  const perBulk = opt.unit === "ml" || opt.unit === "g" ? opt.unitCostInr * 1000 : opt.unitCostInr;
  const stock =
    opt.storesInStock === null || opt.storesInStock === undefined
      ? null
      : opt.storesInStock > 0
        ? `in stock at ${opt.storesInStock} store${opt.storesInStock === 1 ? "" : "s"}`
        : "out of stock everywhere";
  const allergen = opt.allergenType ?? (opt.isAllergen ? "Allergen" : undefined);
  return {
    id: opt.id,
    inventoryCode: opt.sku,
    name: opt.prep?.name ?? opt.name,
    subtitle: opt.prep
      ? [`Prep recipe · ${opt.prep.batchLabel}`, `keeps ${opt.prep.keepsDays} day${opt.prep.keepsDays === 1 ? "" : "s"}`].join(" · ")
      : [opt.sku, opt.category, stock].filter(Boolean).join(" · "),
    tag: opt.prep
      ? { label: "Prep", tone: "prep" }
      : allergen
        ? { label: allergen, tone: "milk" }
        : opt.category && /vegan|plant|oat|soy|almond/i.test(opt.category)
          ? { label: "Vegan", tone: "vegan" }
          : undefined,
    pricePerUnitLabel: `₹${perBulk.toFixed(perBulk >= 100 ? 0 : 2)} / ${perLabel}`,
    unitCostPerUnit: opt.unitCostInr,
    defaultUnit: opt.unit,
    defaultQty: opt.unit === "set" || opt.unit === "pcs" ? 1 : 10,
    defaultScalesWith: FIXED_SCALE,
    allergen,
    isPrep: Boolean(opt.prep),
  };
}

function stepDetail(step: RecipeMethodStep): string {
  return step.instruction.trim() || step.title.trim();
}

/** Sizes with their BOM lines, in the shape the backend expects. */
export function buildFormulationsPayload(
  sizes: RecipeSizeConfig[],
  ingredientsBySize: Record<string, RecipeIngredientRow[]>
): RecipeFormulationPayload[] {
  return sizes
    .filter((s) => s.enabled)
    .map((s, idx) => ({
      sizeCode: s.id,
      sizeLabel: sizeNameOf(s.name),
      volumeMl: Math.max(1, Math.round(parseVolumeMl(s.volumeLabel))),
      yieldDescription: s.volumeLabel ? `1 × ${s.volumeLabel}` : `1 × ${sizeNameOf(s.name)}`,
      sellingPricePaise: Math.round(s.priceInr * 100),
      displayOrder: idx,
      ingredients: (ingredientsBySize[s.id] ?? [])
        .filter((r) => r.ingredientId && r.qty > 0)
        .map((r) => ({
          ingredientId: r.ingredientId!,
          quantity: r.qty,
          unit: r.unit,
          wastePercent: 0,
          scalingBehavior: SCALE_TO_API[r.scalesWith] ?? r.scalesWith ?? "FIXED",
        })),
    }));
}

/** Rows that cannot be saved because they are not linked to a backend ingredient. */
export function unlinkedRows(ingredientsBySize: Record<string, RecipeIngredientRow[]>): RecipeIngredientRow[] {
  return Object.values(ingredientsBySize)
    .flat()
    .filter((r) => !r.ingredientId);
}

/** "Salted cream 45 ml" for a step that uses an ingredient line. */
/** The step's ingredient ids; older drafts kept one in `usesBinding`. */
export function stepIngredientIds(step: RecipeMethodStep): string[] {
  return step.usesBindings ?? (step.usesBinding ? [step.usesBinding] : []);
}

/** BOM lines a step uses, in BOM order. */
export function stepRows(step: RecipeMethodStep, rows: RecipeIngredientRow[]): RecipeIngredientRow[] {
  const ids = stepIngredientIds(step);
  return rows.filter((r) => r.ingredientId && ids.includes(r.ingredientId));
}

/** "Condensed milk 9 ml, Coconut cream 20 ml" */
export function usesLabelForRows(rows: RecipeIngredientRow[]): string | undefined {
  return rows.length > 0 ? rows.map((r) => usesLabelFor(r)).join(", ") : undefined;
}

export function usesLabelFor(row: RecipeIngredientRow | undefined): string | undefined {
  return row ? `${shortIngredientName(row.name)} ${formatQty(row.qty)} ${row.unit}` : undefined;
}

/** An ingredient the method can use, with how much of it each size takes. */
export interface MethodIngredient {
  ingredientId: string;
  name: string;
  scalesWith: string;
  amounts: Array<{ sizeId: string; sizeName: string; qty: number; unit: string }>;
}

/**
 * The ingredients of every size, each once (in the order they first appear), for a method that
 * all sizes share.
 */
export function methodIngredients(
  sizes: RecipeSizeConfig[],
  bySize: Record<string, RecipeIngredientRow[]>
): MethodIngredient[] {
  const byId = new Map<string, MethodIngredient>();
  sizes.forEach((size) =>
    (bySize[size.id] ?? []).forEach((r) => {
      if (!r.ingredientId) return;
      const item =
        byId.get(r.ingredientId) ??
        byId.set(r.ingredientId, { ingredientId: r.ingredientId, name: r.name, scalesWith: r.scalesWith, amounts: [] }).get(r.ingredientId)!;
      item.amounts.push({ sizeId: size.id, sizeName: size.name, qty: r.qty, unit: r.unit });
    })
  );
  return [...byId.values()];
}

/** "14 / 20 / 27 ml" across sizes, or "20 ml" when every size takes the same. */
export function amountsLabel(item: MethodIngredient): string {
  const { amounts } = item;
  if (amounts.length === 0) return "";
  const sameUnit = amounts.every((a) => a.unit === amounts[0]!.unit);
  if (sameUnit && amounts.every((a) => a.qty === amounts[0]!.qty)) return `${formatQty(amounts[0]!.qty)} ${amounts[0]!.unit}`;
  return sameUnit
    ? `${amounts.map((a) => formatQty(a.qty)).join(" / ")} ${amounts[0]!.unit}`
    : amounts.map((a) => `${formatQty(a.qty)} ${a.unit}`).join(" / ");
}

/** "Condensed milk 14 / 20 / 27 ml, Coconut cream 20 / 28 / 38 ml" for the ingredients a step uses. */
export function usesLabelAcrossSizes(ids: string[], items: MethodIngredient[]): string | undefined {
  const used = items.filter((i) => ids.includes(i.ingredientId));
  return used.length > 0 ? used.map((i) => `${shortIngredientName(i.name)} ${amountsLabel(i)}`).join(", ") : undefined;
}

/**
 * Method steps (one list per version in the backend, shared by every size). A step's "uses"
 * label gives each size's amount.
 */
export function buildStepsPayload(
  steps: RecipeMethodStep[],
  sizes: RecipeSizeConfig[] = [],
  bySize: Record<string, RecipeIngredientRow[]> = {}
): RecipeStepPayload[] {
  const items = methodIngredients(sizes.filter((s) => s.enabled), bySize);
  return steps
    .filter((st) => st.title.trim() || st.instruction.trim())
    .map((st, idx) => {
      const ids = stepIngredientIds(st).filter((id) => items.some((i) => i.ingredientId === id));
      return {
        stepNumber: String(idx + 1),
        title: (st.title || st.ingredientLabel || `Step ${idx + 1}`).slice(0, 128),
        detail: stepDetail(st),
        timerSeconds: st.timeSeconds > 0 ? Math.round(st.timeSeconds) : undefined,
        station: st.station || undefined,
        usesIngredientIds: ids,
        usesLabel: (usesLabelAcrossSizes(ids, items) ?? st.ingredientLabel)?.slice(0, 480),
        commonMistake: st.commonMistake?.trim() || undefined,
        mistakePhotoUrl: st.mistakePhotoUrl || null,
      };
    });
}

/** Backend detail → wizard/editor sizes, BOM rows and steps. */
export function detailToDraftContent(detail: RecipeDetailItem): {
  sizes: RecipeSizeConfig[];
  ingredientsBySize: Record<string, RecipeIngredientRow[]>;
  methodBySize: Record<string, RecipeMethodStep[]>;
  method: RecipeMethodStep[];
} {
  const sizes: RecipeSizeConfig[] = detail.sizesFormulations.map((f) => ({
    id: f.code,
    name: sizeNameOf(f.shortLabel || f.label),
    volumeLabel: f.volumeMl > 0 ? `${f.volumeMl} ml` : "",
    enabled: true,
    priceInr: f.menuPrice,
  }));
  const ingredientsBySize: Record<string, RecipeIngredientRow[]> = {};
  detail.sizesFormulations.forEach((f) => {
    ingredientsBySize[f.code] = f.ingredients.map((ing, i) => ({
      id: `${f.code}-${ing.ingredientId ?? ing.id}-${i}`,
      ingredientId: ing.ingredientId ?? undefined,
      inventoryCode: ing.sku ?? "",
      name: ing.name,
      subtitle: ing.sku ?? undefined,
      scalesWith: SCALE_FROM_API[ing.scalesWith ?? ""] ?? ing.scalesWith ?? FIXED_SCALE,
      qty: ing.quantity,
      unit: ing.unit,
      unitCostPerUnit: (ing.unitCostPaise ?? 0) / 100,
      allergen: ing.isAllergen ? ing.allergenType ?? "Allergen" : undefined,
      // Saved quantities were chosen for this size; they do not follow another one.
      qtyEdited: true,
    }));
  });
  const method: RecipeMethodStep[] = detail.method.steps.map((st, i) => {
    const [instruction, legacyMistake] = st.detail.split(/\n\nCommon mistake: /);
    return {
      id: st.id ?? `step-${i + 1}`,
      title: st.title,
      instruction: instruction ?? st.detail,
      timeSeconds: st.timerSeconds ?? 0,
      station: st.station || detail.stationDetail || detail.station,
      usesBindings: st.usesIngredientIds ?? [],
      ingredientLabel: st.usesLabel ?? undefined,
      commonMistake: st.commonMistake ?? legacyMistake,
      mistakePhotoUrl: st.mistakePhotoUrl ?? undefined,
    };
  });
  const methodBySize: Record<string, RecipeMethodStep[]> = {};
  sizes.forEach((s) => {
    methodBySize[s.id] = method;
  });
  return { sizes, ingredientsBySize, methodBySize, method };
}

/**
 * A new-recipe draft saved on the server, back in the wizard's shape. Sizes the draft does not
 * use yet (from `catalogSizes`) come back switched off, so they can still be ticked.
 */
export function detailToNewRecipeDraft(detail: RecipeDetailItem, catalogSizes: RecipeSizeConfig[] = []): NewRecipeDraft {
  const base = createInitialDraft();
  const content = detailToDraftContent(detail);
  const wizard = detail.wizard;
  const unused = catalogSizes
    .filter((c) => !content.sizes.some((s) => s.id === c.id))
    .map((c) => ({ ...c, enabled: false }));
  return {
    ...base,
    name: detail.name,
    code: detail.sku,
    codeTouched: true,
    category: detail.category ?? "",
    station: detail.station === "Kitchen" ? "Kitchen" : "Bar",
    stationDetail: detail.station === "Kitchen" ? "Kitchen" : "Bar",
    owner: [detail.owner, detail.ownerRole].filter(Boolean).join(" · "),
    menuItem: detail.productId ?? "",
    description: detail.description ?? "",
    startFrom: wizard?.startedFrom === "COPY" ? "copy" : wizard?.startedFrom === "LAB" ? "lab" : "blank",
    startFromLabel: wizard?.startedFromLabel ?? "",
    photoUrl: detail.image ?? "",
    sizes: [...content.sizes, ...unused],
    servedHot: detail.servedHot ?? base.servedHot,
    servedIced: detail.servedIced ?? base.servedIced,
    targetMarginPercent: detail.targetMargin || base.targetMarginPercent,
    targetMakeSeconds: detail.method.targetMakeTimeSeconds ?? base.targetMakeSeconds,
    ingredientsBySize: content.ingredientsBySize,
    method: content.method,
    baristasConfirmMethod: wizard?.baristasConfirmMethod ?? base.baristasConfirmMethod,
    trainingVideoUrl: wizard?.trainingVideoUrl ?? "",
    launchMode: wizard?.launch.mode === "ALL" ? "all" : "pilot",
    launchOutletIds: wizard?.launch.mode === "PILOT" ? wizard.launch.outletIds : [],
    launchPilotDays: wizard?.launch.pilotDays ?? base.launchPilotDays,
    launchStartAt: wizard?.launch.startAt ?? "",
    approverNote: wizard?.approverNote ?? "",
    activity: { ...base.activity, startedAt: wizard?.createdAt ?? base.activity.startedAt },
  };
}

/** True when a recipe is still the wizard's own draft: one version, v1, not yet submitted. */
export function isNewRecipeDraft(detail: Pick<RecipeDetailItem, "versions">): boolean {
  return detail.versions.length === 1 && detail.versions[0]!.versionNumber === 1 && detail.versions[0]!.status === "DRAFT";
}
