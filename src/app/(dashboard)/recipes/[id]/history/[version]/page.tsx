"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { RecipesApi } from "@/lib/api/recipes";
import { VersionDetailView } from "@/components/recipes/history/version-detail-view";
import { RestoreVersionModal } from "@/components/recipes/history/restore-version-modal";
import {
  INITIAL_VERSION_HISTORY,
  type RecipeVersionRecord,
} from "@/components/recipes/history/types";

/**
 * A035.1 Version Detail & A035.2 Restore Version Modal
 */
export default function RecipeVersionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const recipeId = (params?.id as string) || "rec_salted_cream_cold_brew";
  const versionParam = (params?.version as string) || "v3";

  const [recipeName, setRecipeName] = React.useState("Salted Cream Cold Brew");
  const [isRestoreOpen, setIsRestoreOpen] = React.useState(false);

  const version = React.useMemo(
    () =>
      INITIAL_VERSION_HISTORY.find(
        (v) => v.id.toLowerCase() === versionParam.toLowerCase()
      ) ?? INITIAL_VERSION_HISTORY[2],
    [versionParam]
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

  const handleConfirmRestore = (ver: RecipeVersionRecord, reason: string) => {
    setIsRestoreOpen(false);
    const qs = new URLSearchParams({
      restoredFrom: ver.label,
      reason,
    });
    router.push(`/recipes/${recipeId}/edit?${qs.toString()}`);
  };

  return (
    <>
      <VersionDetailView
        recipeId={recipeId}
        recipeName={recipeName}
        version={version}
        liveVersionNumber={4}
        onRestoreClick={() => setIsRestoreOpen(true)}
      />

      <RestoreVersionModal
        isOpen={isRestoreOpen}
        recipeName={recipeName}
        version={version}
        liveVersionNumber={4}
        openDraftVersionNumber={5}
        nextDraftVersionNumber={6}
        onClose={() => setIsRestoreOpen(false)}
        onConfirmRestore={handleConfirmRestore}
      />
    </>
  );
}
