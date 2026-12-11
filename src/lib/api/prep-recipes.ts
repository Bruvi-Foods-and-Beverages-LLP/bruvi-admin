import { apiClient } from "@/lib/api/client";
import type {
  PrepOptions,
  PrepRecipeDetail,
  PrepRecipeList,
  PrepSavePayload,
} from "@/components/recipes/prep/types";

const enc = encodeURIComponent;
type Saved = { id: string; versionId: string; versionNumber: number; message: string };

export const PrepRecipesApi = {
  list(search?: string): Promise<PrepRecipeList> {
    const qs = search ? `?search=${enc(search)}` : "";
    return apiClient.get<PrepRecipeList>(`/admin/prep-recipes${qs}`);
  },

  options(): Promise<PrepOptions> {
    return apiClient.get<PrepOptions>("/admin/prep-recipes/options");
  },

  detail(id: string, versionId?: string): Promise<PrepRecipeDetail> {
    const qs = versionId ? `?versionId=${enc(versionId)}` : "";
    return apiClient.get<PrepRecipeDetail>(`/admin/prep-recipes/${enc(id)}${qs}`);
  },

  create(payload: PrepSavePayload & { code: string }): Promise<Saved> {
    return apiClient.post<Saved>("/admin/prep-recipes", payload);
  },

  saveDraft(id: string, payload: PrepSavePayload): Promise<Saved> {
    return apiClient.put<Saved>(`/admin/prep-recipes/${enc(id)}/draft`, payload);
  },

  review(
    id: string,
    versionId: string,
    decision: "PUBLISH" | "REJECT",
    comment?: string
  ): Promise<PrepReviewResult> {
    return apiClient.post(`/admin/prep-recipes/${enc(id)}/versions/${enc(versionId)}/review`, { decision, comment });
  },

  discardDraft(id: string, versionId: string): Promise<{ message: string; archived: boolean }> {
    return apiClient.delete(`/admin/prep-recipes/${enc(id)}/versions/${enc(versionId)}`);
  },

  archive(id: string): Promise<{ message: string }> {
    return apiClient.delete(`/admin/prep-recipes/${enc(id)}`);
  },
};

/** A pilot or live drink whose cost moved when a prep version was published (A034.4). */
export interface RecostedDrink {
  recipeId: string;
  recipeName: string;
  recipeSku: string;
  versionNumber: number;
  versionStatus: string;
  sizeCode: string;
  sizeLabel: string;
  oldCostPaise: number;
  newCostPaise: number;
  deltaPaise: number;
  oldMarginPercent: number | null;
  newMarginPercent: number | null;
}

export interface PrepReviewResult {
  status: string;
  /** e.g. "v3 is live; v2 retired · 4 drinks recosted." */
  message: string;
  /** Linked ingredient's unit cost before and after; null when nothing was recosted. */
  unitCostBeforePaise: number | null;
  unitCostAfterPaise: number | null;
  recosted: RecostedDrink[];
}
