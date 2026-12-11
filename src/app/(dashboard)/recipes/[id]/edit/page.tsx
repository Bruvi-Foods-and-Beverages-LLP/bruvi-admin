"use client";

import { RecipePageSkeleton } from "@/components/recipes/recipe-page-skeleton";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { RecipesApi, recipeApiError } from "@/lib/api/recipes";
import { fetchRecipeDetail, invalidateRecipe } from "@/lib/recipes/queries";
import { AddIngredientDrawer } from "@/components/recipes/new/add-ingredient-drawer";
import { useIngredientCatalog, useRecipeOptions, useScaleGroups } from "@/components/recipes/new/use-recipe-catalog";
import {
  buildFormulationsPayload,
  buildStepsPayload,
  addRowToAllSizes,
  isNewRecipeDraft,
  scaleOptionsFor,
  unlinkedRows,
  type RecipeIngredientRow,
} from "@/components/recipes/new/types";
import { EditDraftHeader } from "@/components/recipes/edit-draft/edit-draft-header";
import { EditIngredientsTab } from "@/components/recipes/edit-draft/edit-ingredients-tab";
import { EditMethodTab } from "@/components/recipes/edit-draft/edit-method-tab";
import { EditReasonTab } from "@/components/recipes/edit-draft/edit-reason-tab";
import { DiscardDraftModal } from "@/components/recipes/edit-draft/discard-draft-modal";
import {
  buildEditDraftState,
  collectDraftChanges,
  type EditDraftTab,
  type RecipeEditDraftState,
} from "@/components/recipes/edit-draft/types";

/**
 * A031.1 – A031.3 Edit Recipe Draft Workspace (Figma 813:36742, 813:37472, 813:38028).
 * Opens the recipe's open draft (or its live version, or ?from=<versionId> for a restore)
 * and submits the result as a new draft version for approval.
 */
export default function EditRecipeDraftPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const recipeId = params?.id as string;
  const fromVersionId = searchParams.get("from");
  const restoredReason = searchParams.get("reason");
  const queryClient = useQueryClient();

  const { options } = useRecipeOptions();
  const { catalog, error: catalogError } = useIngredientCatalog();
  const { groups: scaleGroups } = useScaleGroups("");

  const [state, setState] = React.useState<RecipeEditDraftState | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState<EditDraftTab>("ingredients");
  const [activeSizeId, setActiveSizeId] = React.useState<string>("");
  const [isAddIngredientOpen, setIsAddIngredientOpen] = React.useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      const current = await fetchRecipeDetail(queryClient, recipeId);
      // Still only its unsubmitted v1: that is edited in the new-recipe wizard.
      if (!fromVersionId && isNewRecipeDraft(current)) {
        router.replace(`/recipes/new?draft=${recipeId}`);
        return null;
      }
      const sourceVersionId = fromVersionId ?? current.draftVersionId ?? current.versionId;
      const [source, live] = await Promise.all([
        sourceVersionId === current.versionId ? current : fetchRecipeDetail(queryClient, recipeId, sourceVersionId),
        current.liveVersionId
          ? current.liveVersionId === current.versionId
            ? current
            : fetchRecipeDetail(queryClient, recipeId, current.liveVersionId)
          : Promise.resolve(null),
      ]);
      const restoredFrom = fromVersionId
        ? `v${current.versions.find((v) => v.id === fromVersionId)?.versionNumber ?? "?"}`
        : undefined;
      const latestVersionNumber = Math.max(0, ...current.versions.map((v) => v.versionNumber));
      const next = buildEditDraftState({
        source,
        live,
        latestVersionNumber,
        openDraftVersionId: current.draftVersionId,
        startedBy: current.versions.length ? current.owner : "",
        restoredFromVersion: restoredFrom,
      });
      if (restoredReason) next.reasonForChange = restoredReason;
      return next;
    })()
      .then((next) => {
        if (!mounted || !next) return;
        setState(next);
        const firstSize = next.sizes.find((s) => s.enabled) ?? next.sizes[0];
        if (firstSize) setActiveSizeId(firstSize.id);
      })
      .catch((err) => {
        if (mounted) setLoadError(recipeApiError(err, "Could not load this recipe for editing."));
      });
    return () => {
      mounted = false;
    };
  }, [recipeId, fromVersionId, restoredReason, queryClient, router]);


  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const setDraftState = React.useCallback(
    (updater: React.SetStateAction<RecipeEditDraftState>) =>
      setState((prev) => (prev ? (typeof updater === "function" ? updater(prev) : updater) : prev)),
    []
  );

  if (!state) {
    return (
      <RecipePageSkeleton
        backHref={`/recipes/${recipeId}`}
        backLabel="Back to recipe"
        error={loadError}
      />
    );
  }

  const activeSize = state.sizes.find((s) => s.id === activeSizeId) ?? state.sizes[0];
  const changes = activeSize ? collectDraftChanges(state, activeSize.id) : [];
  const ingredientChangesCount = changes.filter((c) => c.category === "ingredient").length;
  const methodChangesCount = changes.filter((c) => c.category === "method").length;

  /** Adds the line to this size and, by default, a scaled copy to every other size. */
  const handleAddIngredient = (row: RecipeIngredientRow, toAllSizes: boolean) => {
    if (!activeSize) return;
    setDraftState((prev) => ({
      ...prev,
      autosavedAt: "unsaved",
      ingredientsBySize: toAllSizes
        ? addRowToAllSizes(prev.ingredientsBySize, prev.sizes, activeSize.id, row)
        : { ...prev.ingredientsBySize, [activeSize.id]: [...(prev.ingredientsBySize[activeSize.id] ?? []), { ...row, qtyEdited: true }] },
    }));
  };

  const handleDiscardConfirm = async () => {
    setIsDiscardOpen(false);
    const editingOpenDraft = state.openDraftVersionId && state.openDraftVersionId === state.sourceVersionId;
    if (!editingOpenDraft || !state.openDraftVersionId) {
      router.push(`/recipes/${recipeId}`);
      return;
    }
    try {
      await RecipesApi.discardVersion(state.recipeId, state.openDraftVersionId);
      await invalidateRecipe(queryClient, recipeId);
      router.push(`/recipes/${recipeId}`);
    } catch (err) {
      setSubmitError(recipeApiError(err, "Could not discard the draft."));
    }
  };

  const handleSubmitForApproval = async () => {
    if (!state.reasonForChange.trim()) {
      setActiveTab("reason");
      setSubmitError("Add a reason for the change before submitting.");
      return;
    }
    if (unlinkedRows(state.ingredientsBySize).length > 0) {
      setSubmitError("Some ingredients are not linked to inventory; remove and re-add them.");
      return;
    }
    const formulations = buildFormulationsPayload(state.sizes, state.ingredientsBySize);
    if (formulations.length === 0 || formulations.some((f) => f.ingredients.length === 0)) {
      setSubmitError("Every size needs at least one ingredient.");
      return;
    }
    const methodSteps = state.methodBySize[activeSize?.id ?? ""] ?? Object.values(state.methodBySize)[0] ?? [];
    const totalSeconds = methodSteps.reduce((sum, st) => sum + (st.timeSeconds || 0), 0);

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await RecipesApi.createVersion(state.recipeId, {
        reasonForChangeTitle: state.reasonForChange.trim().slice(0, 256),
        reasonForChangeDesc: state.trainingNote.trim() || undefined,
        changeSummary: changes.map((c) => `${c.label}: ${c.diffText}`).join("; ").slice(0, 256) || undefined,
        targetMakeTimeSeconds: totalSeconds > 0 ? totalSeconds : state.targetMakeTimeSeconds ?? undefined,
        replaceOpenDraft: Boolean(state.openDraftVersionId),
        baristasConfirmMethod: methodSteps.some((st) => st.reconfirmRequired) || undefined,
        trainingVideoUrl: state.trainingVideoUrl,
        restoredFromVersionId: fromVersionId ?? undefined,
        restoreReason: fromVersionId ? restoredReason ?? undefined : undefined,
        formulations,
        steps: buildStepsPayload(methodSteps, state.sizes, state.ingredientsBySize),
      });
      await invalidateRecipe(queryClient, recipeId);
      showToast(res.message);
      router.push(`/recipes/${state.recipeId}/versions?version=${res.version.id}`);
    } catch (err) {
      setSubmitError(recipeApiError(err, "Could not submit the draft."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-14">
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

      {state.otherOpenDraftVersion && (
        <div className="rounded-[12px] bg-warning-surface text-warning px-4 py-3 text-body-s">
          Submitting replaces the open v{state.otherOpenDraftVersion} draft.
        </div>
      )}

      {submitError && (
        <div className="rounded-[12px] bg-error-surface text-error px-4 py-3 text-body-s" role="alert">
          {submitError}
        </div>
      )}

      {!activeSize ? (
        <div className="rounded-[16px] border border-dashed border-border bg-surface p-6 text-body-s text-text-secondary">
          This version has no sizes yet. Create the recipe&apos;s sizes from a copy in{" "}
          <Link href="/recipes/new" className="text-primary font-bold">
            New recipe
          </Link>
          .
        </div>
      ) : (
        <>
          {activeTab === "ingredients" && (
            <EditIngredientsTab
              state={state}
              activeSizeId={activeSize.id}
              onActiveSizeChange={setActiveSizeId}
              onChange={setDraftState}
              onOpenAddIngredient={() => setIsAddIngredientOpen(true)}
              onJumpToMethod={() => setActiveTab("method")}
            />
          )}

          {activeTab === "method" && (
            <EditMethodTab state={state} activeSizeId={activeSize.id} onChange={setDraftState} />
          )}

          {activeTab === "reason" && <EditReasonTab state={state} changes={changes} onChange={setDraftState} />}

          <AddIngredientDrawer
            isOpen={isAddIngredientOpen}
            onClose={() => setIsAddIngredientOpen(false)}
            recipeName={state.recipeName}
            activeSize={activeSize}
            otherSizes={state.sizes.filter((s) => s.id !== activeSize.id && s.enabled)}
            existingRows={state.ingredientsBySize[activeSize.id] ?? []}
            existingRowsBySize={state.ingredientsBySize}
            catalog={catalog}
            catalogError={catalogError}
            scaleOptions={scaleOptionsFor(scaleGroups, (state.ingredientsBySize[activeSize.id] ?? []).map((r) => r.scalesWith))}
            onAddIngredient={handleAddIngredient}
          />
        </>
      )}

      <DiscardDraftModal
        isOpen={isDiscardOpen}
        // A recipe with no versions yet was started by whoever is editing it now.
        state={!state.startedBy && options ? { ...state, startedBy: options.currentUser.name } : state}
        changes={changes}
        onKeepEditing={() => setIsDiscardOpen(false)}
        onConfirmDiscard={handleDiscardConfirm}
      />
    </div>
  );
}
