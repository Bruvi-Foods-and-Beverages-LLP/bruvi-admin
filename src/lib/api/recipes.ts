import { apiClient, ApiClientError } from "@/lib/api/client";
import {
  RecipeFilters,
  RecipeListResponse,
  RecipeDetailItem,
  RecipeVersionComparison,
  RecipeOptions,
  RecipeIngredientOption,
  RecipeVersionHistory,
  RecipePilotSummary,
  RecipeSignOff,
} from "@/types/recipes";

export interface RecipeFormulationPayload {
  sizeCode: string;
  sizeLabel: string;
  volumeMl: number;
  yieldDescription?: string;
  sellingPricePaise: number;
  displayOrder?: number;
  ingredients: Array<{
    ingredientId: string;
    quantity: number;
    unit: string;
    wastePercent?: number;
    scalingBehavior?: string;
  }>;
}

export interface RecipeStepPayload {
  stepNumber: string;
  title: string;
  detail: string;
  timerSeconds?: number;
  station?: string;
  usesIngredientIds?: string[];
  usesLabel?: string;
  commonMistake?: string;
  mistakePhotoUrl?: string | null;
}

export interface CreateRecipePayload {
  name: string;
  sku: string;
  productId?: string;
  category: string;
  station: "Bar" | "Kitchen";
  stationDetail?: string;
  ownerName?: string;
  ownerRole?: string;
  targetMarginPercent?: number;
  isVegetarian?: boolean;
  isVegan?: boolean;
  containsDairy?: boolean;
  containsNuts?: boolean;
  containsGluten?: boolean;
  caffeineMg?: number;
  imageUrl?: string;
  changeSummary?: string;
  targetMakeTimeSeconds?: number;
  prepNotes?: string;
  description?: string;
  servedHot?: boolean;
  servedIced?: boolean;
  startedFrom?: "BLANK" | "COPY" | "LAB";
  startedFromLabel?: string;
  launch?: { mode: "PILOT" | "ALL"; outletIds: string[]; pilotDays: number; startAt?: string | null };
  approverNote?: string;
  baristasConfirmMethod?: boolean;
  trainingVideoUrl?: string | null;
  formulations?: RecipeFormulationPayload[];
  steps?: RecipeStepPayload[];
}

export interface CreateVersionPayload {
  changeSummary?: string;
  reasonForChangeTitle?: string;
  reasonForChangeDesc?: string;
  sweetnessIndex?: number;
  targetMakeTimeSeconds?: number;
  prepNotes?: string;
  baseVersionId?: string;
  restoredFromVersionId?: string;
  restoreReason?: string;
  replaceOpenDraft?: boolean;
  baristasConfirmMethod?: boolean;
  trainingVideoUrl?: string | null;
  formulations?: RecipeFormulationPayload[];
  steps?: RecipeStepPayload[];
}

export interface PublishRecipePayload {
  target: "PILOT" | "NETWORK";
  outletIds?: string[];
  notifyBaristas: boolean;
  effectiveFrom?: string;
  pilotDays?: number;
}

export interface CostSimulatorPayload {
  sellingPricePaise: number;
  targetMarginPercent?: number;
  items: Array<{
    ingredientId: string;
    quantity: number;
    unit?: string;
    wastePercent?: number;
  }>;
}

export interface CostSimulatorResult {
  costPerServePaise: number;
  costPerServeRupees: number;
  sellingPriceRupees: number;
  marginPercent: number;
  targetMarginPercent: number;
  meetsTarget: boolean;
}

/** Human-readable message from an API failure. */
export function recipeApiError(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) {
    const msg = error.response?.message;
    if (Array.isArray(msg)) return msg.join(", ");
    return msg || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

const enc = encodeURIComponent;

export const RecipesApi = {
  async getRecipes(
    filters: Partial<RecipeFilters> = {},
    page: number = 1,
    limit: number = 9,
    includePrep = false,
  ): Promise<RecipeListResponse> {
    return apiClient.get<RecipeListResponse>("/admin/recipes", {
      params: {
        search: filters.search || undefined,
        tab: filters.tab || "ALL",
        category: filters.category && filters.category !== "ALL" ? filters.category : undefined,
        station: filters.station && filters.station !== "ALL" ? filters.station : undefined,
        owner: filters.owner && filters.owner !== "ALL" ? filters.owner : undefined,
        page,
        limit,
        includePrep: includePrep || undefined,
      },
    });
  },

  /** Pick-lists (categories, stations, owners, outlets) and the signed-in admin. */
  async getOptions(): Promise<RecipeOptions> {
    return apiClient.get<RecipeOptions>("/admin/recipes/options");
  },

  /** Recipe detail: the active version, or a specific version when `versionId` is given. */
  async getRecipeById(id: string, versionId?: string): Promise<RecipeDetailItem> {
    return apiClient.get<RecipeDetailItem>(`/admin/recipes/${enc(id)}`, {
      params: { versionId },
    });
  },

  async getVersionHistory(id: string): Promise<RecipeVersionHistory> {
    return apiClient.get<RecipeVersionHistory>(`/admin/recipes/${enc(id)}/versions`);
  },

  async getRecipeVersionComparison(id: string, draftVersionId?: string): Promise<RecipeVersionComparison> {
    return apiClient.get<RecipeVersionComparison>(`/admin/recipes/${enc(id)}/versions/compare`, {
      params: { draftVersionId },
    });
  },

  async getPilot(id: string): Promise<RecipePilotSummary> {
    return apiClient.get<RecipePilotSummary>(`/admin/recipes/${enc(id)}/pilot`);
  },

  async createRecipe(
    payload: CreateRecipePayload
  ): Promise<{ id: string; versionId: string; message: string; approvers?: RecipeSignOff[] }> {
    return apiClient.post("/admin/recipes", payload);
  },

  /**
   * "Save draft" in the new-recipe wizard: the first save creates the recipe as a v1 draft, later
   * saves pass `draft` and update it in place. Only the name and code are required.
   */
  async saveNewRecipeDraft(
    payload: CreateRecipePayload,
    draft?: { recipeId: string; versionId: string } | null
  ): Promise<{ id: string; versionId: string; status: string }> {
    return draft
      ? apiClient.put(`/admin/recipes/${draft.recipeId}/drafts/${draft.versionId}`, payload)
      : apiClient.post("/admin/recipes/drafts", payload);
  },

  /** Saves a new-recipe draft one last time and sends it for approval. */
  async submitNewRecipeDraft(
    draft: { recipeId: string; versionId: string },
    payload: CreateRecipePayload
  ): Promise<{ id: string; versionId: string; message: string; approvers?: RecipeSignOff[] }> {
    return apiClient.post(`/admin/recipes/${draft.recipeId}/drafts/${draft.versionId}/submit`, payload);
  },

  async updateRecipe(id: string, payload: Partial<CreateRecipePayload>): Promise<{ message: string }> {
    return apiClient.put(`/admin/recipes/${enc(id)}`, payload);
  },

  /** Archives (soft deletes) the recipe. */
  async archiveRecipe(id: string): Promise<{ message: string }> {
    return apiClient.delete(`/admin/recipes/${enc(id)}`);
  },

  async createVersion(
    recipeId: string,
    payload: CreateVersionPayload
  ): Promise<{ message: string; version: { id: string; version_number: number } }> {
    return apiClient.post(`/admin/recipes/${enc(recipeId)}/versions`, payload);
  },

  async discardVersion(recipeId: string, versionId: string): Promise<{ message: string }> {
    return apiClient.delete(`/admin/recipes/${enc(recipeId)}/versions/${enc(versionId)}`);
  },

  /** Records the signed-in admin's sign-off. */
  async approveVersion(recipeId: string, versionId: string, comment?: string): Promise<{ message: string }> {
    return apiClient.post(`/admin/recipes/${enc(recipeId)}/versions/${enc(versionId)}/approve`, comment ? { comment } : {});
  },

  async publishVersion(
    recipeId: string,
    versionId: string,
    payload: PublishRecipePayload
  ): Promise<{ message: string; stage: string; storesCount: number; notifiedCount: number }> {
    return apiClient.post(`/admin/recipes/${enc(recipeId)}/versions/${enc(versionId)}/publish`, payload);
  },

  async extendPilot(recipeId: string, versionId: string, days = 7): Promise<{ message: string; endsAt: string }> {
    return apiClient.post(`/admin/recipes/${enc(recipeId)}/versions/${enc(versionId)}/pilot/extend`, { days });
  },

  async rollbackPilot(recipeId: string, versionId: string): Promise<{ message: string }> {
    return apiClient.post(`/admin/recipes/${enc(recipeId)}/versions/${enc(versionId)}/pilot/rollback`, {});
  },

  /** DRAFT / CHANGES_REQUESTED → IN_REVIEW. */
  async submitVersion(recipeId: string, versionId: string, note?: string): Promise<{ message: string }> {
    return apiClient.post(`/admin/recipes/${enc(recipeId)}/versions/${enc(versionId)}/submit`, note ? { note } : {});
  },

  /** IN_REVIEW → DRAFT (A030.6 "Withdraw"). */
  async withdrawVersion(recipeId: string, versionId: string): Promise<{ message: string }> {
    return apiClient.post(`/admin/recipes/${enc(recipeId)}/versions/${enc(versionId)}/withdraw`, {});
  },

  async requestChanges(recipeId: string, versionId: string, comment: string): Promise<{ message: string }> {
    return apiClient.post(`/admin/recipes/${enc(recipeId)}/versions/${enc(versionId)}/request-changes`, { comment });
  },

  /** PILOT → LIVE across the network (A033.1 "Roll out"). */
  async rolloutVersion(
    recipeId: string,
    versionId: string,
    notifyBaristas = true
  ): Promise<{ message: string; stage: string; storesCount: number; notifiedCount: number }> {
    return apiClient.post(`/admin/recipes/${enc(recipeId)}/versions/${enc(versionId)}/rollout`, { notifyBaristas });
  },

  /** Copies an older version into a new DRAFT (A035.2 → A035.3). */
  async restoreVersion(
    recipeId: string,
    versionId: string,
    reason: string
  ): Promise<{ message: string; version_id: string; version_number: number; status: string }> {
    return apiClient.post(`/admin/recipes/${enc(recipeId)}/versions/${enc(versionId)}/restore`, { reason });
  },

  async getIngredients(): Promise<RecipeIngredientOption[]> {
    return apiClient.get<RecipeIngredientOption[]>("/admin/recipes/ingredients");
  },

  async simulateCost(payload: CostSimulatorPayload): Promise<CostSimulatorResult> {
    return apiClient.post<CostSimulatorResult>("/admin/recipes/cost-simulator", payload);
  },

  /** Costing & BOM CSV built by the backend from every active recipe size. */
  async exportCosting(): Promise<{ url: string; filename: string }> {
    const { csv, filename } = await apiClient.get<{ csv: string; filename: string }>(
      "/admin/recipes/export/costing"
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    return { url: URL.createObjectURL(blob), filename };
  },
};
