"use client";

import * as React from "react";
import { RecipePageSkeleton } from "@/components/recipes/recipe-page-skeleton";
import { useParams, useRouter } from "next/navigation";
import { recipeApiError } from "@/lib/api/recipes";
import { useRecipeHistory } from "@/lib/recipes/queries";
import { VersionHistoryView } from "@/components/recipes/history/version-history-view";
import { RestoreVersionModal } from "@/components/recipes/history/restore-version-modal";
import { sizeLabelOf, toVersionRecord, type RecipeVersionRecord } from "@/components/recipes/history/types";

/**
 * A035 Version History (Figma node 813:43327)
 */
export default function RecipeVersionHistoryPage() {
  const params = useParams();
  const router = useRouter();
  const recipeId = params?.id as string;

  const historyQuery = useRecipeHistory(recipeId);
  const history = historyQuery.data ?? null;
  const error = historyQuery.error ? recipeApiError(historyQuery.error, "Could not load the version history.") : null;
  const [restoreTarget, setRestoreTarget] = React.useState<RecipeVersionRecord | null>(null);

  const versions = React.useMemo(() => (history?.versions ?? []).map(toVersionRecord), [history]);

  if (!history) {
    return (
      <RecipePageSkeleton
        backHref={`/recipes/${recipeId}`}
        backLabel="Back to recipe"
        error={error}
        onRetry={() => void historyQuery.refetch()}
      />
    );
  }

  const live = history.versions.find((v) => v.id === history.liveVersionId);
  const openDraft = versions.find((v) => v.status === "draft");
  const nextNumber = Math.max(0, ...versions.map((v) => v.versionNumber)) + 1;

  const handleConfirmRestore = (version: RecipeVersionRecord, reason: string) => {
    setRestoreTarget(null);
    const qs = new URLSearchParams({ from: version.id, reason });
    router.push(`/recipes/${recipeId}/edit?${qs.toString()}`);
  };

  return (
    <>
      <VersionHistoryView
        recipeId={recipeId}
        recipeName={history.recipeName}
        versions={versions}
        onRestoreClick={(ver) => setRestoreTarget(ver)}
      />

      <RestoreVersionModal
        isOpen={Boolean(restoreTarget)}
        recipeName={history.recipeName}
        version={restoreTarget}
        liveVersionNumber={history.liveVersionNumber}
        openDraftVersionNumber={openDraft?.versionNumber ?? null}
        liveSizeLabels={(live?.sizeCodes ?? []).map(sizeLabelOf)}
        nextDraftVersionNumber={openDraft?.versionNumber ?? nextNumber}
        onClose={() => setRestoreTarget(null)}
        onConfirmRestore={handleConfirmRestore}
      />
    </>
  );
}
