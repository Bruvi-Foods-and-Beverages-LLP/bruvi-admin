"use client";

import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { RecipesApi } from "@/lib/api/recipes";
import { AddIngredientDrawer } from "@/components/recipes/new/add-ingredient-drawer";
import { computeVolumeRatio, type RecipeIngredientRow } from "@/components/recipes/new/types";
import { EditDraftHeader } from "@/components/recipes/edit-draft/edit-draft-header";
import { EditIngredientsTab } from "@/components/recipes/edit-draft/edit-ingredients-tab";
import { EditMethodTab } from "@/components/recipes/edit-draft/edit-method-tab";
import { EditReasonTab } from "@/components/recipes/edit-draft/edit-reason-tab";
import { DiscardDraftModal } from "@/components/recipes/edit-draft/discard-draft-modal";
import {
  collectDraftChanges,
  createInitialEditDraftState,
  type EditDraftTab,
  type RecipeEditDraftState,
} from "@/components/recipes/edit-draft/types";

/**
 * A031.1 – A031.3 Edit Recipe Draft Workspace
 * Replicates Figma nodes 813:36742, 813:37472, 813:38028.
 */
export default function EditRecipeDraftPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const recipeId = (params?.id as string) || "rec_salted_cream_cold_brew";
  const restoredFrom = searchParams.get("restoredFrom");
  const restoredReason = searchParams.get("reason");

  const [state, setState] = React.useState<RecipeEditDraftState>(() => {
    const base = createInitialEditDraftState(recipeId);
    if (!restoredFrom) return base;
    return {
      ...base,
      draftVersion: base.liveVersion + 2,
      restoredFromVersion: restoredFrom,
      otherOpenDraftVersion: base.liveVersion + 1,
      autosavedAt: "just now",
      reasonForChange: restoredReason || base.reasonForChange,
      ingredientsBySize: {
        ...base.ingredientsBySize,
        jumbo: [],
      },
    };
  });
  const [activeTab, setActiveTab] = React.useState<EditDraftTab>("ingredients");
  const [activeSizeId, setActiveSizeId] = React.useState<string>("large");
  const [isAddIngredientOpen, setIsAddIngredientOpen] = React.useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    let mounted = true;
    RecipesApi.getRecipeById(recipeId)
      .then((detail) => {
        if (!mounted || !detail) return;
        const liveNum = parseInt(detail.version.replace(/\D/g, "") || "4", 10) || 4;
        setState((prev) => ({
          ...prev,
          recipeId: detail.id,
          recipeName: detail.name,
          recipeCode: detail.sku,
          liveVersion: liveNum,
          draftVersion: liveNum + 1,
          startedBy: detail.owner || prev.startedBy,
          targetMarginPercent: prev.targetMarginPercent,
        }));
      })
      .catch(() => {
        // Keep clean initial draft state if API is unavailable
      });
    return () => {
      mounted = false;
    };
  }, [recipeId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const activeSize =
    state.sizes.find((s) => s.id === activeSizeId) ?? state.sizes[0];
  const otherSize = state.sizes.find((s) => s.id !== activeSize.id && s.enabled);

  const changes = React.useMemo(
    () => collectDraftChanges(state, activeSize.id),
    [state, activeSize.id]
  );
  const ingredientChangesCount = changes.filter(
    (c) => c.category === "ingredient"
  ).length;
  const methodChangesCount = changes.filter(
    (c) => c.category === "method"
  ).length;

  const handleAddIngredient = (
    row: RecipeIngredientRow,
    alsoAddToOtherSize?: { sizeId: string; row: RecipeIngredientRow }
  ) => {
    setState((prev) => {
      const nextBySize = {
        ...prev.ingredientsBySize,
        [activeSize.id]: [...(prev.ingredientsBySize[activeSize.id] ?? []), row],
      };
      if (alsoAddToOtherSize) {
        nextBySize[alsoAddToOtherSize.sizeId] = [
          ...(prev.ingredientsBySize[alsoAddToOtherSize.sizeId] ?? []),
          alsoAddToOtherSize.row,
        ];
      } else if (otherSize) {
        const ratio = computeVolumeRatio(activeSize, otherSize);
        nextBySize[otherSize.id] = [
          ...(prev.ingredientsBySize[otherSize.id] ?? []),
          {
            ...row,
            id: `${row.id}_${otherSize.id}`,
            qty: row.unit === "set" ? row.qty : Math.max(1, Math.round(row.qty * ratio)),
          },
        ];
      }
      return {
        ...prev,
        autosavedAt: "just now",
        ingredientsBySize: nextBySize,
      };
    });
  };

  const handleDiscardConfirm = () => {
    setIsDiscardOpen(false);
    showToast(`Discarded v${state.draftVersion} draft`);
    router.push(`/recipes/${recipeId}`);
  };

  const handleSubmitForApproval = async () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      showToast(`v${state.draftVersion} draft submitted for approval`);
      router.push(`/recipes/${recipeId}/versions`);
    }, 300);
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-14">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toastMessage}
        </div>
      )}

      <EditDraftHeader
        state={state}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        ingredientChangesCount={ingredientChangesCount}
        methodChangesCount={methodChangesCount}
        onDiscardClick={() => setIsDiscardOpen(true)}
        onSubmitClick={handleSubmitForApproval}
        isSubmitting={isSubmitting}
      />

      {activeTab === "ingredients" && (
        <EditIngredientsTab
          state={state}
          activeSizeId={activeSize.id}
          onActiveSizeChange={setActiveSizeId}
          onChange={setState}
          onOpenAddIngredient={() => setIsAddIngredientOpen(true)}
          onJumpToMethod={() => setActiveTab("method")}
        />
      )}

      {activeTab === "method" && (
        <EditMethodTab
          state={state}
          activeSizeId={activeSize.id}
          onChange={setState}
        />
      )}

      {activeTab === "reason" && (
        <EditReasonTab state={state} changes={changes} onChange={setState} />
      )}

      <AddIngredientDrawer
        isOpen={isAddIngredientOpen}
        onClose={() => setIsAddIngredientOpen(false)}
        recipeName={state.recipeName}
        activeSize={activeSize}
        otherSize={otherSize}
        existingRows={state.ingredientsBySize[activeSize.id] ?? []}
        onAddIngredient={handleAddIngredient}
      />

      <DiscardDraftModal
        isOpen={isDiscardOpen}
        state={state}
        changes={changes}
        onKeepEditing={() => setIsDiscardOpen(false)}
        onConfirmDiscard={handleDiscardConfirm}
      />
    </div>
  );
}
