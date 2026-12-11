import type { Balance } from "./stock-forms";

export const INGREDIENT_PATH = "/admin/inventory/ingredients";

export type IngredientPermissions = { manage: boolean; cost: boolean; rules: boolean };

export interface IngredientSummary {
  id: string;
  name: string;
  sku: string;
  unit: string;
  category: string | null;
  cost_paise: number;
  is_active: boolean;
}

export interface Ingredient extends IngredientSummary {
  revision: number;
  density_g_per_ml: number | null;
  default_waste_percent: number | null;
  is_allergen: boolean | null;
  allergen_type: string | null;
  reorder_level: number;
  par_level: number | null;
}

export interface IngredientCatalog {
  items: IngredientSummary[];
  total: number;
  permissions: IngredientPermissions;
}

export interface IngredientStock extends Balance {
  location_name: string;
  location_kind: "outlet" | "warehouse";
  par_override: number | null;
  reorder_override: number | null;
  alerts_enabled: boolean;
}

export interface IngredientWorkspace {
  ingredient: Ingredient;
  permissions: IngredientPermissions;
  prepCost: boolean;
  stock: IngredientStock[];
  usage14d: { dayLabel: string; units: number }[];
  usedIn: {
    kind: string; title: string; version_number: number | null; status: string | null;
    size: string | null; quantity: number | null; unit: string | null; href: string;
  }[];
  suppliers: {
    id: string; supplier_id: string; name: string; sku: string; purchase_unit: string;
    base_units: number; minimum: number | null; price_minor: number | null;
    currency: string; active: boolean; lead_days: number | null; location_id: string | null;
  }[];
  lots: {
    id: string; bin_id: string; location_id: string; location: string; code: string;
    bin: string; expires: string | null; status: string; on_hand: number; available: number;
  }[];
  history: {
    id: number; occurred_at: string; source: string; reason: string | null; actor: string | null;
    location: string | null;
    before_data: Record<string, unknown> | null; after_data: Record<string, unknown>;
  }[];
}

const amount = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 8 });
export function formatIngredientCost(paise: number) {
  return `₹${amount.format(paise / 100)}`;
}
