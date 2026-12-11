"use client";

import { RecipePageSkeleton } from "@/components/recipes/recipe-page-skeleton";
import * as React from "react";
import { useParams } from "next/navigation";
import { PrepEditorView } from "@/components/recipes/prep/prep-editor-view";
import { useQueryClient } from "@tanstack/react-query";
import { fetchPrepDetail } from "@/lib/recipes/queries";
import { recipeApiError } from "@/lib/api/recipes";
import type { PrepRecipeDetail } from "@/components/recipes/prep/types";

/** Edits the open draft, or starts the next version from the live one. */
export default function EditPrepRecipePage() {
  const params = useParams();
  const id = params?.id as string;
  const queryClient = useQueryClient();
  const [data, setData] = React.useState<PrepRecipeDetail | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      const current = await fetchPrepDetail(queryClient, id);
      const source =
        current.draftVersionId && current.draftVersionId !== current.version.id
          ? await fetchPrepDetail(queryClient, id, current.draftVersionId)
          : current;
      if (mounted) setData(source);
    })().catch((err) => mounted && setError(recipeApiError(err, "Could not load the prep recipe.")));
    return () => {
      mounted = false;
    };
  }, [id, queryClient]);

  if (!data) {
    return (
      <RecipePageSkeleton
        backHref="/recipes/prep"
        backLabel="Back to prep recipes"
        error={error}
      />
    );
  }

  return <PrepEditorView key={data.version.id} initial={data} />;
}
