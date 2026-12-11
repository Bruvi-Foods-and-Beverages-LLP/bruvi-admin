"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { RecipesApi, recipeApiError } from "@/lib/api/recipes";
import { useRecipeDetail, useRecipeMutation } from "@/lib/recipes/queries";
import { RecipeDetailHeader } from "@/components/recipes/detail/recipe-detail-header";
import { RecipeSizeTabs } from "@/components/recipes/detail/recipe-size-tabs";
import { RecipeIngredientsTable } from "@/components/recipes/detail/recipe-ingredients-table";
import { RecipeMethodCard } from "@/components/recipes/detail/recipe-method-card";
import { RecipeMediaPreviewCard } from "@/components/recipes/detail/recipe-media-preview-card";
import { RecipeMarginCard } from "@/components/recipes/detail/recipe-margin-card";
import { RecipeAllergensCard } from "@/components/recipes/detail/recipe-allergens-card";
import { ArchiveRecipeModal } from "@/components/recipes/archive-recipe-modal";
import { RecipeDetailSkeleton } from "@/components/recipes/detail/recipe-detail-skeleton";
import { isNewRecipeDraft } from "@/components/recipes/new/types";

/**
 * Enterprise Recipe Detail & BOM Page (Figma Frame 474:229970)
 * 100% token conformance with master ERP specification:
 * - 1136px grid width, 24px vertical rhythm
 * - Archivo Display headers and tabular price figures
 * - Interactive size formulation switching (Regular, Large, Jumbo)
 * - Bill-of-Materials milligram/milliliter scaling & unit costs
 * - SOP preparation steps & target make times
 * - Gross margin analytics & target threshold benchmarking
 */
export default function RecipeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const recipeId = params?.id as string;

  const detail = useRecipeDetail(recipeId);
  const recipe = detail.data ?? null;
  const isLoading = detail.isPending;
  const loadError = detail.error ? recipeApiError(detail.error, "Could not load this recipe.") : null;

  // null until the user picks a size; until then the recipe's own default size is shown.
  const [pickedSizeCode, setPickedSizeCode] = React.useState<string | null>(null);
  const activeSizeCode = pickedSizeCode ?? recipe?.activeSize ?? "large";
  const [isArchiveOpen, setIsArchiveOpen] = React.useState<boolean>(false);
  const [notification, setNotification] = React.useState<string | null>(null);
  const [archiveError, setArchiveError] = React.useState<string | null>(null);
  const archive = useRecipeMutation(recipeId, () => RecipesApi.archiveRecipe(recipeId));
  const isArchiving = archive.isPending;

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  if (!recipe) {
    return isLoading || !loadError ? (
      <RecipeDetailSkeleton />
    ) : (
      <RecipeDetailSkeleton error={loadError} onRetry={() => void detail.refetch()} />
    );
  }

  // Active formulation based on selected size (undefined when no sizes are configured)
  const activeFormulation =
    recipe.sizesFormulations.find((s) => s.code === activeSizeCode) ||
    recipe.sizesFormulations[0];

  const handleConfirmArchive = async () => {
    setArchiveError(null);
    try {
      await archive.mutateAsync(undefined);
      setIsArchiveOpen(false);
      showNotification(`${recipe.name} archived`);
    } catch (err) {
      setArchiveError(recipeApiError(err, "Could not archive this recipe."));
    }
  };

  // A recipe that is still only its unsubmitted v1 goes back into the new-recipe wizard.
  const editHref = isNewRecipeDraft(recipe) ? `/recipes/new?draft=${recipe.id}` : `/recipes/${recipe.id}/edit`;

  return (
    <div className="w-full flex flex-col gap-6 pb-12 select-none">
      {/* Toast Notification Banner */}
      {notification && (
        <div className="fixed top-20 right-8 z-50 bg-primary text-white text-caption-bold px-4 py-2.5 rounded-[12px] shadow-lg animate-in fade-in slide-in-from-top-2">
          {notification}
        </div>
      )}

      {/* 1. Header (Figma Frame 474:230010) */}
      <RecipeDetailHeader
        recipe={recipe}
        onCreateNewVersion={() => router.push(editHref)}
        onArchiveClick={() => {
          setArchiveError(null);
          setIsArchiveOpen(true);
        }}
      />

      <ArchiveRecipeModal
        isOpen={isArchiveOpen}
        onClose={() => setIsArchiveOpen(false)}
        onConfirmArchive={handleConfirmArchive}
        recipeName={recipe.name}
        recipeCode={recipe.sku}
        liveStoresCount={recipe.liveStoresCount}
        grossMarginPercent={activeFormulation?.marginPercentage ?? null}
        targetMarginPercent={recipe.targetMargin}
        isSubmitting={isArchiving}
        errorMessage={archiveError}
      />

      {/* 2. Size Switcher Tabs (Figma Frame 474:230028) */}
      <RecipeSizeTabs
        sizes={recipe.sizesFormulations}
        activeSizeCode={activeSizeCode}
        onSelectSize={(code) => setPickedSizeCode(code)}
      />

      {/* 3. Two-Column Split Layout (Figma Frame 474:230033) */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: BOM Ingredients Table & Preparation Method (Figma Frame 474:230034 - 720px / 12 cols span 7-8) */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
          {/* Card 1: Ingredients BOM Specification (Figma Frame 474:230035) */}
          <RecipeIngredientsTable
            formulation={activeFormulation ?? null}
            editLabel={
              recipe.draftVersionNumber
                ? `Edit in v${recipe.draftVersionNumber} draft`
                : "Edit in a new draft"
            }
            onEditInDraft={
              recipe.isArchived ? undefined : () => router.push(editHref)
            }
          />

          {/* Card 2: Method Preparation Steps (Figma Frame 474:230092) */}
          <RecipeMethodCard
            stepsCount={recipe.method.stepsCount}
            targetMakeTime={recipe.method.targetMakeTime}
            steps={recipe.method.steps}
          />
        </div>

        {/* Right Column: Media, Gross Margin & Metadata (Figma Frame 474:230113 - 400px / 12 cols span 5-4) */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
          {/* Card 1: Media Preview & SOP Training (Figma Frame 474:230114) */}
          <RecipeMediaPreviewCard
            imageUrl={recipe.mediaPreview.imageUrl}
            videoDuration={recipe.mediaPreview.videoDuration}
            photosCount={recipe.mediaPreview.photosCount}
          />

          {/* Card 2: Gross Margin Hero Card (Figma Frame 474:230124) */}
          <RecipeMarginCard
            formulation={activeFormulation ?? null}
            targetMargin={recipe.targetMargin}
            regularComparisonText={recipe.regularComparisonText}
          />

          {/* Card 3: Allergens & Station Metadata (Figma Frame 474:230142) */}
          <RecipeAllergensCard
            allergens={recipe.allergensList}
            stationDetail={recipe.stationDetail}
            ownerDetail={recipe.ownerDetail}
            liveSinceText={recipe.liveSinceText}
            liveSinceLabel={
              recipe.status === "PILOT" ? `v${recipe.versionNumber} pilot` : `v${recipe.versionNumber} live since`
            }
          />
        </div>
      </div>
    </div>
  );
}
