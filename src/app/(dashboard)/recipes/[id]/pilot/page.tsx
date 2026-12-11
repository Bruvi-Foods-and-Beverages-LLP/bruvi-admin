"use client";

import * as React from "react";
import { RecipePageSkeleton } from "@/components/recipes/recipe-page-skeleton";
import { useParams } from "next/navigation";
import { RecipesApi, recipeApiError } from "@/lib/api/recipes";
import { useRecipeMutation, useRecipeOptionsQuery, useRecipePilot } from "@/lib/recipes/queries";
import { ApiClientError } from "@/lib/api/client";
import { PilotResultsView } from "@/components/recipes/pilot/pilot-results-view";
import { RolloutModal } from "@/components/recipes/pilot/rollout-modal";
import type { PilotResultsState } from "@/components/recipes/pilot/types";
import { withNotified } from "@/lib/recipes/format";

/**
 * A033.1 Pilot Results & A033.2 Roll Out to All Stores
 */
export default function RecipePilotPage() {
  const params = useParams();
  const recipeId = params?.id as string;

  const pilot = useRecipePilot(recipeId);
  // After roll-out or roll-back the pilot no longer exists on the server; keep showing the
  // final summary with its outcome instead of switching to "no pilot".
  const [ended, setEnded] = React.useState<PilotResultsState | null>(null);
  const state: PilotResultsState | null = ended ?? (pilot.data ? { ...pilot.data, status: pilot.data.status } : null);
  const noPilot = !ended && pilot.error instanceof ApiClientError && pilot.error.statusCode === 404;
  const loadError = !ended && pilot.error && !noPilot ? recipeApiError(pilot.error, "Could not load the pilot.") : null;
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [isRolloutOpen, setIsRolloutOpen] = React.useState(false);
  const [rolloutError, setRolloutError] = React.useState<string | null>(null);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  const pilotVersionId = state?.pilotVersionId ?? "";
  const extend = useRecipeMutation(recipeId, () => RecipesApi.extendPilot(recipeId, pilotVersionId, 7));
  const rollback = useRecipeMutation(recipeId, () => RecipesApi.rollbackPilot(recipeId, pilotVersionId));
  const rollout = useRecipeMutation(recipeId, (notifyBaristas: boolean) =>
    RecipesApi.rolloutVersion(recipeId, pilotVersionId, notifyBaristas)
  );
  // A roll-out notifies the baristas of every active store; the publish options already count them.
  const options = useRecipeOptionsQuery();
  const baristasCount = options.data
    ? options.data.outlets.reduce((sum, o) => sum + (o.baristasCount ?? 0), 0)
    : null;
  const isBusy = extend.isPending || rollback.isPending || rollout.isPending;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const run = async (action: () => Promise<{ message: string }>, outcome?: PilotResultsState["status"]) => {
    if (!state) return;
    setActionError(null);
    try {
      const res = await action();
      if (outcome) setEnded({ ...state, status: outcome });
      showToast(res.message);
    } catch (err) {
      setActionError(recipeApiError(err, "That did not work. Try again."));
    }
  };

  const handleExtendPilot = () => {
    void run(() => extend.mutateAsync(undefined));
  };

  const handleRollback = () => {
    if (!state) return;
    const target = state.baseVersion ? `v${state.baseVersion}` : "no live version";
    if (!window.confirm(`Stop the v${state.pilotVersion} pilot? Pilot stores go back to ${target}.`)) return;
    void run(() => rollback.mutateAsync(undefined), "rolled_back");
  };

  const handleConfirmRollout = async (notifyBaristas: boolean) => {
    if (!state) return;
    setRolloutError(null);
    try {
      const res = await rollout.mutateAsync(notifyBaristas);
      setIsRolloutOpen(false);
      setEnded({ ...state, status: "rolled_out" });
      showToast(withNotified(res.message, res.notifiedCount));
    } catch (err) {
      setRolloutError(recipeApiError(err, "Could not roll out the pilot."));
    }
  };

  if (!state) {
    return (
      <RecipePageSkeleton
        backHref={`/recipes/${recipeId}`}
        backLabel="Back to recipe"
        withStats
        error={loadError}
        onRetry={() => void pilot.refetch()}
        empty={
          noPilot
            ? { icon: "store", title: "No version in pilot", description: "Publish an approved version to a few stores to see pilot results here." }
            : undefined
        }
      />
    );
  }

  return (
    <>
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toastMessage}
        </div>
      )}

      {actionError && (
        <div className="w-full mb-4 rounded-[12px] bg-error-surface px-4 py-3 text-body-s text-error" role="alert">
          {actionError}
        </div>
      )}

      <PilotResultsView
        state={state}
        isBusy={isBusy}
        onExtendPilot={handleExtendPilot}
        onRollback={handleRollback}
        onOpenRolloutModal={() => {
          setRolloutError(null);
          setIsRolloutOpen(true);
        }}
      />

      <RolloutModal
        isOpen={isRolloutOpen}
        state={state}
        isSubmitting={isBusy}
        errorMessage={rolloutError}
        onClose={() => setIsRolloutOpen(false)}
        baristasCount={baristasCount}
        onConfirmRollout={(notifyBaristas) => {
          void handleConfirmRollout(notifyBaristas);
        }}
      />
    </>
  );
}
