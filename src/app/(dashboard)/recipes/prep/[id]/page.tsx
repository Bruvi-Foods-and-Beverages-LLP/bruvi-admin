"use client";

import { RecipePageSkeleton } from "@/components/recipes/recipe-page-skeleton";
import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { PrepDetailView } from "@/components/recipes/prep/prep-detail-view";
import { PublishPrepModal } from "@/components/recipes/prep/publish-prep-modal";
import { PrepRecipesApi } from "@/lib/api/prep-recipes";
import { recipeApiError } from "@/lib/api/recipes";
import { usePrepDetail, usePrepMutation } from "@/lib/recipes/queries";

export default function PrepRecipeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = params?.id as string;
  const versionId = searchParams.get("version") ?? undefined;

  const detail = usePrepDetail(id, versionId);
  const data = detail.data ?? null;
  const error = detail.error ? recipeApiError(detail.error, "Could not load the prep recipe.") : null;
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [review, setReview] = React.useState<"PUBLISH" | "REJECT" | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);

  const reviewMutation = usePrepMutation(id, (vars: { versionId: string; action: "PUBLISH" | "REJECT"; comment?: string }) =>
    PrepRecipesApi.review(id, vars.versionId, vars.action, vars.comment)
  );
  const discardMutation = usePrepMutation(id, (vId: string) => PrepRecipesApi.discardDraft(id, vId));
  const archiveMutation = usePrepMutation(id, () => PrepRecipesApi.archive(id));
  const isBusy = reviewMutation.isPending || discardMutation.isPending || archiveMutation.isPending;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleReview = async (comment: string) => {
    if (!data || !review) return;
    setActionError(null);
    try {
      const res = await reviewMutation.mutateAsync({ versionId: data.version.id, action: review, comment: comment || undefined });
      setReview(null);
      showToast(res.message);
    } catch (err) {
      setActionError(recipeApiError(err, "Could not save the review."));
    }
  };

  const handleDiscard = async () => {
    if (!data) return;
    if (!window.confirm(`Discard the v${data.version.versionNumber} draft? This cannot be undone.`)) return;
    setActionError(null);
    try {
      const res = await discardMutation.mutateAsync(data.version.id);
      if (res.archived) router.push("/recipes/prep");
      else {
        showToast(res.message);
        router.replace(`/recipes/prep/${data.id}`);
      }
    } catch (err) {
      setActionError(recipeApiError(err, "Could not discard the draft."));
    }
  };

  const handleArchive = async () => {
    if (!data) return;
    if (!window.confirm(`Archive ${data.name}? Stores stop seeing it.`)) return;
    setActionError(null);
    try {
      await archiveMutation.mutateAsync(undefined);
      router.push("/recipes/prep");
    } catch (err) {
      setActionError(recipeApiError(err, "Could not archive the prep recipe."));
    }
  };

  if (!data) {
    return (
      <RecipePageSkeleton
        backHref="/recipes/prep"
        backLabel="Back to prep recipes"
        error={error}
        onRetry={() => void detail.refetch()}
      />
    );
  }

  return (
    <>
      {toast && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toast}
        </div>
      )}
      {actionError && !review && (
        <div className="w-full mb-4 rounded-[12px] bg-error-surface px-4 py-3 text-body-s text-error" role="alert">
          {actionError}
        </div>
      )}

      <PrepDetailView
        data={data}
        isBusy={isBusy}
        onOpenReview={(d) => {
          setActionError(null);
          setReview(d);
        }}
        onDiscardDraft={handleDiscard}
        onArchive={handleArchive}
      />

      {review && (
        <PublishPrepModal
          isOpen
          decision={review}
          data={data}
          isSubmitting={isBusy}
          errorMessage={actionError}
          onClose={() => setReview(null)}
          onConfirm={handleReview}
        />
      )}
    </>
  );
}
