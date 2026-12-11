"use client";

import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { RecipePageSkeleton } from "@/components/recipes/recipe-page-skeleton";
import { RecipesApi, recipeApiError } from "@/lib/api/recipes";
import type { PublishRecipePayload } from "@/lib/api/recipes";
import { useRecipeComparison, useRecipeMutation, useRecipeOptionsQuery } from "@/lib/recipes/queries";
import { withNotified } from "@/lib/recipes/format";
import { VersionComparisonHeader } from "@/components/recipes/versions/version-comparison-header";
import { VersionReasonCard } from "@/components/recipes/versions/version-reason-card";
import { VersionSideBySideTable } from "@/components/recipes/versions/version-side-by-side-table";
import { VersionRolloutCard } from "@/components/recipes/versions/version-rollout-card";
import { VersionApprovalsCard } from "@/components/recipes/versions/version-approvals-card";
import {
  PublishConfirmModal,
  type PublishConfirmPayload,
} from "@/components/recipes/versions/publish-confirm-modal";

/**
 * Recipe Version Comparison & Sign-off (Figma Frame 474:230307)
 * Draft (or pilot) vs live diff, sign-offs by the signed-in admin, and publish to pilot stores.
 */
export default function RecipeVersionsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const recipeId = params?.id as string;
  const draftVersionId = searchParams.get("version") ?? undefined;

  const comparisonQuery = useRecipeComparison(recipeId, draftVersionId);
  const optionsQuery = useRecipeOptionsQuery();
  const comparison = comparisonQuery.data ?? null;
  const outlets = optionsQuery.data?.outlets ?? [];
  const isLoading = comparisonQuery.isPending;
  const loadError = comparisonQuery.error
    ? recipeApiError(comparisonQuery.error, "Could not load the version comparison.")
    : null;
  const [notification, setNotification] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [isPublishModalOpen, setIsPublishModalOpen] = React.useState<boolean>(false);
  const [publishError, setPublishError] = React.useState<string | null>(null);
  const [isRequestOpen, setIsRequestOpen] = React.useState<boolean>(false);
  const [requestComment, setRequestComment] = React.useState<string>("");

  const versionId = comparison?.draftVersionId ?? "";
  const approve = useRecipeMutation(recipeId, () => RecipesApi.approveVersion(recipeId, versionId));
  const requestChanges = useRecipeMutation(recipeId, (comment: string) =>
    RecipesApi.requestChanges(recipeId, versionId, comment)
  );
  const publish = useRecipeMutation(recipeId, (payload: PublishRecipePayload) =>
    RecipesApi.publishVersion(recipeId, versionId, payload)
  );
  const isBusy = approve.isPending || requestChanges.isPending || publish.isPending;

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  /** Records the sign-off; with `thenPublish`, opens the publish confirmation (A033) once it is publishable. */
  const handleApprove = async (thenPublish = false) => {
    if (!comparison) return;
    setActionError(null);
    try {
      const res = await approve.mutateAsync(undefined);
      showNotification(res.message);
      // The mutation already invalidated this comparison; read the refreshed one to decide.
      const next = (await comparisonQuery.refetch()).data;
      if (thenPublish && next?.canPublish) {
        setPublishError(null);
        setIsPublishModalOpen(true);
      }
    } catch (err) {
      setActionError(recipeApiError(err, "Could not record your sign-off."));
    }
  };

  const handleRequestChanges = async () => {
    const comment = requestComment.trim();
    if (!comparison || !comment) return;
    setActionError(null);
    try {
      await requestChanges.mutateAsync(comment);
      showNotification("Changes requested");
      setIsRequestOpen(false);
      setRequestComment("");
    } catch (err) {
      setActionError(recipeApiError(err, "Could not send your request."));
    }
  };

  const handleConfirmPublish = async (payload: PublishConfirmPayload) => {
    if (!comparison) return;
    setPublishError(null);
    try {
      const res = await publish.mutateAsync({
        target: payload.target,
        outletIds: payload.target === "PILOT" ? payload.outletIds : undefined,
        pilotDays: payload.pilotDays,
        effectiveFrom: payload.effectiveFrom,
        notifyBaristas: payload.notifyBaristas,
      });
      setIsPublishModalOpen(false);
      showNotification(withNotified(res.message, res.notifiedCount));
      // A pilot is tracked on Pilot results; a network launch is simply live on the recipe page.
      router.push(
        payload.target === "PILOT" ? `/recipes/${comparison.recipeId}/pilot` : `/recipes/${comparison.recipeId}`
      );
    } catch (err) {
      setPublishError(recipeApiError(err, "Could not publish this version."));
    }
  };

  if (!comparison) {
    return (
      <RecipePageSkeleton
        backHref={`/recipes/${recipeId}`}
        backLabel="Back to recipe"
        error={isLoading ? null : comparisonQuery.error ? loadError : null}
        onRetry={() => void comparisonQuery.refetch()}
        empty={
          !isLoading && !comparisonQuery.error
            ? { icon: "file", title: "Nothing to compare", description: "This recipe has no draft or pilot version." }
            : undefined
        }
      />
    );
  }

  const versionLabel = `v${comparison.draftVersionNumber}`;
  const liveLabel = comparison.liveVersionNumber ? `v${comparison.liveVersionNumber}` : null;
  const side = comparison.sideBySide;
  const publishChanges = [
    ...side.diffItems
      .filter((d) => d.isChanged)
      .map((d) => ({ id: d.id, label: d.name, value: `${d.v4LiveQty} → ${d.v5DraftQty}` })),
    {
      id: "cost",
      label: "Cost · margin",
      value: liveLabel
        ? `₹${side.v4CostPerServe.toFixed(2)} → ₹${side.v5CostPerServe.toFixed(2)} · ${side.v4Margin.toFixed(1)}% → ${side.v5Margin.toFixed(1)}%`
        : `₹${side.v5CostPerServe.toFixed(2)} · ${side.v5Margin.toFixed(1)}%`,
      highlight: true,
    },
  ];

  return (
    <div className="w-full flex flex-col gap-6 pb-12 select-none">
      {notification && (
        <div className="fixed top-20 right-8 z-50 bg-primary text-white text-caption-bold px-4 py-3 rounded-[12px] shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-[#7FD3A2] shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      <VersionComparisonHeader
        comparison={comparison}
        onEditDraft={() => router.push(`/recipes/${comparison.recipeId}/edit`)}
        onApprove={() => handleApprove(true)}
        onPublish={() => {
          setPublishError(null);
          setIsPublishModalOpen(true);
        }}
        isBusy={isBusy}
      />

      {actionError && (
        <div className="rounded-[12px] bg-error-surface text-error text-body-s px-4 py-3" role="alert">
          {actionError}
        </div>
      )}

      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
          <VersionReasonCard
            title={comparison.reasonForChange.title}
            description={comparison.reasonForChange.description}
            avgSweetness={comparison.reasonForChange.avgSweetness}
            maxSweetness={comparison.reasonForChange.maxSweetness}
          />

          <VersionSideBySideTable
            sizeTitle={side.sizeTitle}
            subtitle={side.subtitle}
            diffItems={side.diffItems}
            v4CostPerServe={side.v4CostPerServe}
            v5CostPerServe={side.v5CostPerServe}
            deltaCostPerServe={side.deltaCostPerServe}
            v4Margin={side.v4Margin}
            v5Margin={side.v5Margin}
            deltaMarginPt={side.deltaMarginPt}
            menuPrice={side.menuPrice}
            baseLabel={liveLabel ? `${liveLabel.toUpperCase()} Live` : null}
            nextLabel={`${versionLabel.toUpperCase()} ${comparison.draftStatus === "PILOT" ? "Pilot" : "Draft"}`}
          />
        </div>

        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
          <VersionRolloutCard
            title={comparison.rolloutPlan.title}
            subtitle={comparison.rolloutPlan.subtitle}
            steps={comparison.rolloutPlan.steps}
          />

          <VersionApprovalsCard
            title={comparison.approvals.title}
            items={comparison.approvals.items}
            methodNotice={comparison.approvals.methodNotice}
            versionLabel={versionLabel}
            canApprove={comparison.canApprove}
            isBusy={isBusy}
            onRequestChanges={() => setIsRequestOpen(true)}
            onApprove={() => handleApprove()}
          />
        </div>
      </div>

      <PublishConfirmModal
        isOpen={isPublishModalOpen}
        onClose={() => setIsPublishModalOpen(false)}
        onConfirm={handleConfirmPublish}
        recipeName={comparison.recipeName}
        versionLabel={versionLabel}
        liveVersionLabel={liveLabel}
        outlets={outlets}
        changes={publishChanges}
        launch={comparison.launch}
        isPublishing={isBusy}
        errorMessage={publishError}
      />

      <SlideOverDrawer
        open={isRequestOpen}
        onClose={isBusy ? () => {} : () => setIsRequestOpen(false)}
        overline={comparison.recipeName}
        title={`Request changes to ${versionLabel}`}
        subtitle="The draft goes back to its author with your comment. Nothing changes in stores."
        widthClassName="max-w-[520px]"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsRequestOpen(false)}
              disabled={isBusy}
              className="h-10 px-5 rounded-[12px] border border-border-input bg-surface hover:bg-background-subtle text-text text-label font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleRequestChanges}
              disabled={isBusy || !requestComment.trim()}
              className="h-10 px-5 rounded-[12px] bg-primary hover:bg-primary-pressed text-text-inverse text-label font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isBusy ? "Sending…" : "Request changes"}
            </button>
          </>
        }
      >
        <textarea
          value={requestComment}
          onChange={(e) => setRequestComment(e.target.value)}
          rows={4}
          aria-label="What needs to change"
          placeholder="What needs to change before you can approve?"
          className="w-full rounded-[12px] border border-border-input bg-surface p-3 text-body-s text-text"
        />
      </SlideOverDrawer>
    </div>
  );
}
