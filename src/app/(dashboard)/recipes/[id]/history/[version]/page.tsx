"use client";

import * as React from "react";
import { RecipePageSkeleton } from "@/components/recipes/recipe-page-skeleton";
import { useParams, useRouter } from "next/navigation";
import { recipeApiError } from "@/lib/api/recipes";
import { useRecipeDetail, useRecipeHistory } from "@/lib/recipes/queries";
import { VersionDetailView } from "@/components/recipes/history/version-detail-view";
import { RestoreVersionModal } from "@/components/recipes/history/restore-version-modal";
import { toVersionRecord } from "@/components/recipes/history/types";
import { isOpenDraftStatus, type RecipeDetailItem, type RecipeVersionHistory } from "@/types/recipes";

interface Loaded {
  history: RecipeVersionHistory;
  snapshot: RecipeDetailItem;
  live: RecipeDetailItem | null;
}

/**
 * A035.1 Version Detail & A035.2 Restore Version Modal.
 * The route segment is the version's id.
 */
export default function RecipeVersionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const recipeId = params?.id as string;
  const versionId = params?.version as string;

  const historyQuery = useRecipeHistory(recipeId);
  const snapshotQuery = useRecipeDetail(recipeId, versionId);
  const liveVersionId = historyQuery.data?.liveVersionId ?? null;
  // The live version is only fetched separately when it is not the version being viewed.
  const liveQuery = useRecipeDetail(liveVersionId && liveVersionId !== versionId ? recipeId : "", liveVersionId);
  const [isRestoreOpen, setIsRestoreOpen] = React.useState(false);

  const firstError = historyQuery.error ?? snapshotQuery.error ?? liveQuery.error;
  const error = firstError ? recipeApiError(firstError, "Could not load this version.") : null;
  const liveReady = !liveVersionId || liveVersionId === versionId || liveQuery.data !== undefined;
  const data: Loaded | null =
    historyQuery.data && snapshotQuery.data && liveReady
      ? {
          history: historyQuery.data,
          snapshot: snapshotQuery.data,
          live: !liveVersionId ? null : liveVersionId === versionId ? snapshotQuery.data : liveQuery.data ?? null,
        }
      : null;

  const entry = data?.history.versions.find((v) => v.id === versionId);

  if (!data || !entry) {
    return (
      <RecipePageSkeleton
        backHref={`/recipes/${recipeId}/history`}
        backLabel="Back to versions"
        error={error}
        onRetry={() => {
          void historyQuery.refetch();
          void snapshotQuery.refetch();
        }}
        empty={data && !entry ? { icon: "file", title: "Version not found", description: "This version does not belong to the recipe." } : undefined}
      />
    );
  }

  const version = toVersionRecord(entry);
  const openDraft = data.history.versions.find((v) => isOpenDraftStatus(v.status));
  const nextNumber = Math.max(0, ...data.history.versions.map((v) => v.versionNumber)) + 1;

  return (
    <>
      <VersionDetailView
        recipeId={recipeId}
        recipeName={data.history.recipeName}
        version={version}
        snapshot={data.snapshot}
        live={data.live}
        onRestoreClick={() => setIsRestoreOpen(true)}
      />

      <RestoreVersionModal
        isOpen={isRestoreOpen}
        recipeName={data.history.recipeName}
        version={version}
        liveVersionNumber={data.history.liveVersionNumber}
        openDraftVersionNumber={openDraft?.versionNumber ?? null}
        liveSizeLabels={(data.live?.sizesFormulations ?? []).map((f) => f.shortLabel)}
        nextDraftVersionNumber={openDraft?.versionNumber ?? nextNumber}
        onClose={() => setIsRestoreOpen(false)}
        onConfirmRestore={(ver, reason) => {
          setIsRestoreOpen(false);
          router.push(`/recipes/${recipeId}/edit?${new URLSearchParams({ from: ver.id, reason }).toString()}`);
        }}
      />
    </>
  );
}
