"use client";

import * as React from "react";
import Link from "next/link";
import { BruviIcon } from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { RecipesApi, recipeApiError } from "@/lib/api/recipes";
import { useAppStore } from "@/stores/use-app-store";

export function RecipesPageHeader() {
  const toggleSidebar = useAppStore((state) => state.toggleSidebar);
  const [isExporting, setIsExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState<string | null>(null);

  const handleExportCosting = async () => {
    setIsExporting(true);
    setExportError(null);

    try {
      const { url, filename } = await RecipesApi.exportCosting();
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setExportError(recipeApiError(error, "Could not export recipe costing."));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <header>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Toggle navigation sidebar"
            onClick={toggleSidebar}
          >
            <BruviIcon name="menu" size={20} />
          </Button>
          <div className="flex flex-col gap-1">
            <span className="text-body-s text-text-secondary">Menu / Recipes</span>
            <h1 className="text-display-s text-text">Recipes</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={handleExportCosting}
            disabled={isExporting}
            className="border px-[17px] shadow-2xs"
          >
            {isExporting ? "Exporting…" : "Export costing"}
          </Button>

          {/* Product recipes only; prep recipes are created from the Prep recipes tab. */}
          <Link href="/recipes/new" className={buttonVariants({ size: "compact", className: "shadow-2xs" })}>
            New recipe
          </Link>
        </div>
      </div>

      {exportError && <p role="alert" className="mt-2 text-body-s text-error">{exportError}</p>}
    </header>
  );
}
