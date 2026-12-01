"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { RecipesApi } from "@/lib/api/recipes";
import { PilotResultsView } from "@/components/recipes/pilot/pilot-results-view";
import { RolloutModal } from "@/components/recipes/pilot/rollout-modal";
import {
  createInitialPilotState,
  type PilotResultsState,
} from "@/components/recipes/pilot/types";

/**
 * A033.1 Pilot Results & A033.2 Roll Out to All Stores
 * Replicates Figma nodes 813:39515 and 813:40081.
 */
export default function RecipePilotPage() {
  const params = useParams();
  const recipeId = (params?.id as string) || "rec_salted_cream_cold_brew";

  const [state, setState] = React.useState<PilotResultsState>(() =>
    createInitialPilotState(recipeId)
  );
  const [isRolloutOpen, setIsRolloutOpen] = React.useState(false);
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
          baseVersion: liveNum,
          pilotVersion: liveNum + 1,
        }));
      })
      .catch(() => {
        // Keep clean initial pilot state when offline
      });
    return () => {
      mounted = false;
    };
  }, [recipeId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleExtendPilot = () => {
    setState((prev) => ({
      ...prev,
      totalDays: prev.totalDays + 7,
      endsLabel: "Extended · +7 days",
    }));
    showToast("Pilot extended by 7 days");
  };

  const handleRollback = () => {
    setState((prev) => ({
      ...prev,
      status: "rolled_back",
    }));
    showToast(`Rolled back pilot stores to v${state.baseVersion}`);
  };

  const handleConfirmRollout = (notifyBaristas: boolean) => {
    setIsRolloutOpen(false);
    setState((prev) => ({
      ...prev,
      status: "rolled_out",
    }));
    showToast(
      notifyBaristas
        ? `v${state.pilotVersion} rolled out to all ${state.totalStoresCount} stores · baristas notified`
        : `v${state.pilotVersion} rolled out to all ${state.totalStoresCount} stores`
    );
  };

  return (
    <>
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toastMessage}
        </div>
      )}

      <PilotResultsView
        state={state}
        onExtendPilot={handleExtendPilot}
        onRollback={handleRollback}
        onOpenRolloutModal={() => setIsRolloutOpen(true)}
      />

      <RolloutModal
        isOpen={isRolloutOpen}
        state={state}
        onClose={() => setIsRolloutOpen(false)}
        onConfirmRollout={handleConfirmRollout}
      />
    </>
  );
}
