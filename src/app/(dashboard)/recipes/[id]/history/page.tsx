"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { RecipesApi } from "@/lib/api/recipes";
import { VersionHistoryView } from "@/components/recipes/history/version-history-view";
import { RestoreVersionModal } from "@/components/recipes/history/restore-version-modal";
import {
  INITIAL_VERSION_HISTORY,
  type RecipeVersionRecord,
} from "@/components/recipes/history/types";

/**
 * A035 Version History (Figma node 813:43327)
 */
export default function RecipeVersionHistoryPage() {
  const params = useParams();
  const router = useRouter();
  const recipeId = (params?.id as string) || "rec_salted_cream_cold_brew";

  const [recipeName, setRecipeName] = React.useState("Salted Cream Cold Brew");
  const [restoreTarget, setRestoreTarget] = React.useState<RecipeVersionRecord | null>(
    null
  );

  React.useEffect(() => {
    let mounted = true;
    RecipesApi.getRecipeById(recipeId)
      .then((detail) => {
        if (mounted && detail?.name) setRecipeName(detail.name);
      })
      .catch(() => {
        // Keep default name
      });
    return () => {
      mounted = false;
    };
  }, [recipeId]);

  const handleConfirmRestore = (version: RecipeVersionRecord, reason: string) => {
    setRestoreTarget(null);
    const qs = new URLSearchParams({
      restoredFrom: version.label,
      reason,
    });
    router.push(`/recipes/${recipeId}/edit?${qs.toString()}`);
  };

  return (
    <>
      <VersionHistoryView
        recipeId={recipeId}
        recipeName={recipeName}
        versions={INITIAL_VERSION_HISTORY}
        onRestoreClick={(ver) => setRestoreTarget(ver)}
      />

      <RestoreVersionModal
        isOpen={Boolean(restoreTarget)}
        recipeName={recipeName}
        version={restoreTarget}
        liveVersionNumber={4}
        openDraftVersionNumber={5}
        nextDraftVersionNumber={6}
        onClose={() => setRestoreTarget(null)}
        onConfirmRestore={handleConfirmRestore}
      />
    </>
  );
}
