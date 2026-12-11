"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RecipeWizardHeader } from "@/components/recipes/new/recipe-wizard-header";
import { StepBasics, type CopyRequest } from "@/components/recipes/new/step-basics";
import { StepIngredients, type RecipeDietInfo } from "@/components/recipes/new/step-ingredients";
import { AddIngredientDrawer } from "@/components/recipes/new/add-ingredient-drawer";
import { StepMethodTraining } from "@/components/recipes/new/step-method-training";
import { StepReviewSubmit, plannedSignOffs, type PlannedSignOff } from "@/components/recipes/new/step-review-submit";
import { RecipeSubmittedView } from "@/components/recipes/new/recipe-submitted-view";
import { useIngredientCatalog, useRecipeOptions, useScaleGroups } from "@/components/recipes/new/use-recipe-catalog";
import { useQueryClient } from "@tanstack/react-query";
import { RecipesApi, recipeApiError, type CreateRecipePayload } from "@/lib/api/recipes";
import { fetchRecipeDetail, fetchRecipeOptions, invalidateRecipe, useRecipeList } from "@/lib/recipes/queries";
import { RecipePageSkeleton } from "@/components/recipes/recipe-page-skeleton";
import { CatalogApi } from "@/lib/api/catalog";
import type { RecipeSignOff } from "@/types/recipes";
import {
  buildFormulationsPayload,
  buildStepsPayload,
  createInitialDraft,
  detailToDraftContent,
  detailToNewRecipeDraft,
  addRowToAllSizes,
  generateRecipeCode,
  isNewRecipeDraft,
  scaleOptionsFor,
  sizesFromOptions,
  unlinkedRows,
  validateBasics,
  type NewRecipeDraft,
  type NewRecipeStep,
  type RecipeIngredientRow,
  type StartFromMode,
} from "@/components/recipes/new/types";

/**
 * One-time hand-off for the Add category round trip only: written just before leaving for the
 * catalog, read and deleted on the way back. A new recipe never starts from an old one.
 */
const CATEGORY_HANDOFF_KEY = "bruvi_new_recipe_category_handoff";
const LEGACY_DRAFT_KEY = "bruvi_new_recipe_draft_v3";

/** Problems that block submitting, in the order a user fixes them. */
function validateDraft(draft: NewRecipeDraft, ctx: Parameters<typeof validateBasics>[1]): string[] {
  const problems: string[] = Object.values(validateBasics(draft, ctx)).filter(Boolean) as string[];
  const enabled = draft.sizes.filter((s) => s.enabled);
  enabled.forEach((s) => {
    if (!(draft.ingredientsBySize[s.id] ?? []).length) problems.push(`Add ingredients for ${s.name}.`);
  });
  if (unlinkedRows(draft.ingredientsBySize).length > 0) {
    problems.push("Some ingredients are not linked to inventory; remove and re-add them.");
  }
  if (draft.method.length === 0) problems.push("Write at least one method step.");
  if (draft.launchMode === "pilot" && draft.launchOutletIds.length === 0) problems.push("Pick at least one pilot store.");
  return problems;
}

function savedLabel(savedAt: Date | null, now: number, ready: boolean) {
  if (!savedAt) return "Draft · not saved yet";
  if (ready) return "Draft · ready to submit";
  const mins = Math.floor((now - savedAt.getTime()) / 60_000);
  if (mins < 1) return "Draft · saved just now";
  if (mins < 60) return `Draft · saved ${mins} min ago`;
  return `Draft · saved at ${savedAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).toLowerCase()}`;
}

const NOT_VEGAN = /milk|dairy|egg|honey|cream|butter|cheese/i;

const toPlanned = (a: RecipeSignOff, i: number): PlannedSignOff => ({
  key: a.id ?? `${a.name}-${i}`,
  initials: a.initials,
  name: a.name,
  role: a.role,
  purpose: a.purpose ?? "",
  status: a.status === "SKIPPED" ? "SKIPPED" : "REQUIRED",
});

/**
 * A030.1 – A030.6 New recipe wizard. Submitting creates the recipe with v1 (sizes, BOM,
 * method, launch plan) and asks the owner (and Finance when the margin is low) to approve.
 */
export default function NewRecipePage() {
  const router = useRouter();
  const { options } = useRecipeOptions();
  const { catalog, error: catalogError, loadedAt: pricesAt } = useIngredientCatalog();
  const queryClient = useQueryClient();
  // Copy-from choices and taken codes; optional, so a failed load just leaves the select empty.
  const copyQuery = useRecipeList({}, 1, 100);
  const copySources = React.useMemo(
    () => (copyQuery.data?.recipes ?? []).filter((r) => r.hasFormulation !== false),
    [copyQuery.data]
  );
  const [isCopying, setIsCopying] = React.useState(false);
  const [copiedIngredientCount, setCopiedIngredientCount] = React.useState(0);
  const [copiedName, setCopiedName] = React.useState<string | null>(null);
  const [copiedDiet, setCopiedDiet] = React.useState<RecipeDietInfo | null>(null);
  const [productDiet, setProductDiet] = React.useState<RecipeDietInfo | null>(null);

  const [step, setStep] = React.useState<NewRecipeStep>(1);
  const [draft, setDraft] = React.useState<NewRecipeDraft>(createInitialDraft);
  const [activeSizeId, setActiveSizeId] = React.useState<string>("");
  const [isAddIngredientOpen, setIsAddIngredientOpen] = React.useState(false);
  const [savedAt, setSavedAt] = React.useState<Date | null>(null);
  const [now, setNow] = React.useState(() => Date.now());
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitErrors, setSubmitErrors] = React.useState<string[]>([]);
  const [created, setCreated] = React.useState<{ id: string; versionId: string; at: Date; signOffs: PlannedSignOff[] } | null>(null);
  const [isWithdrawing, setIsWithdrawing] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const [showBasicsErrors, setShowBasicsErrors] = React.useState(false);
  /** The v1 draft this wizard saves to, once "Save draft" has created it (or it was reopened). */
  const [serverDraft, setServerDraft] = React.useState<{ recipeId: string; versionId: string } | null>(null);
  const [isSavingDraft, setIsSavingDraft] = React.useState(false);
  /** Set while a saved draft named in the address is loading. */
  const [openingDraftId, setOpeningDraftId] = React.useState<string | null>(null);

  const { groups: scaleGroups } = useScaleGroups(draft.menuItem);

  const updateDraft = React.useCallback((updater: (prev: NewRecipeDraft) => NewRecipeDraft) => {
    setDraft(updater);
  }, []);

  // Every visit starts blank, unless the address names a draft saved on the server
  // (?draft=<recipeId>) or it is the way back from Add category, which returns the draft handed
  // off just before leaving with the new category picked. sessionStorage and the URL exist only
  // in the browser, so this runs after hydration.
  /* eslint-disable react-hooks/set-state-in-effect */
  React.useEffect(() => {
    let active = true;
    try {
      // Drafts the old version of this page kept on the device are dropped, never shown.
      localStorage.removeItem(LEGACY_DRAFT_KEY);
      const handoff = sessionStorage.getItem(CATEGORY_HANDOFF_KEY);
      sessionStorage.removeItem(CATEGORY_HANDOFF_KEY);
      const params = new URLSearchParams(window.location.search);
      const newCategory = params.get("category")?.trim() ?? "";
      const draftId = params.get("draft")?.trim() ?? "";

      if (newCategory) {
        const parsed = handoff
          ? (JSON.parse(handoff) as { draft?: NewRecipeDraft; serverDraft?: { recipeId: string; versionId: string } | null })
          : null;
        const keep = parsed?.serverDraft ?? null;
        window.history.replaceState(null, "", keep ? `${window.location.pathname}?draft=${keep.recipeId}` : window.location.pathname);
        const base = createInitialDraft();
        const back: NewRecipeDraft =
          parsed?.draft && Array.isArray(parsed.draft.sizes)
            ? { ...base, ...parsed.draft, activity: { ...base.activity, ...parsed.draft.activity } }
            : base;
        back.category = newCategory;
        if (!back.codeTouched && back.name.trim()) back.code = generateRecipeCode(back.name, newCategory);
        setDraft(back);
        setServerDraft(keep);
        return;
      }

      if (draftId) {
        setOpeningDraftId(draftId);
        Promise.all([fetchRecipeDetail(queryClient, draftId), fetchRecipeOptions(queryClient).catch(() => null)])
          .then(([detail, opts]) => {
            if (!active) return;
            // Submitted (or a later version): it is no longer the wizard's to edit.
            if (!isNewRecipeDraft(detail)) {
              router.replace(`/recipes/${detail.id}`);
              return;
            }
            const reopened = detailToNewRecipeDraft(detail, sizesFromOptions(opts));
            setDraft(reopened);
            setServerDraft({ recipeId: detail.id, versionId: detail.versionId });
            setSavedAt(new Date(detail.changedDate || Date.now()));
            const firstSize = reopened.sizes.find((sz) => sz.enabled);
            if (firstSize) setActiveSizeId(firstSize.id);
          })
          .catch((err) => {
            if (!active) return;
            window.history.replaceState(null, "", window.location.pathname);
            setToastMessage(recipeApiError(err, "Could not open that draft; starting a new recipe."));
            setTimeout(() => setToastMessage(null), 3000);
          })
          .finally(() => {
            if (active) setOpeningDraftId(null);
          });
      }
    } catch {
      // An unreadable hand-off: start blank.
    }
    return () => {
      active = false;
    };
    // Runs once on arrival; later address changes come from this page itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */


  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  // A fresh draft starts with the menu's sizes and the targets live recipes use, once options
  // arrive (adjusting state during render, so there is no extra effect pass).
  const [seededFrom, setSeededFrom] = React.useState<typeof options>(null);
  if (options && seededFrom !== options) {
    setSeededFrom(options);
    if (draft.sizes.length === 0) {
      setDraft((prev) =>
        prev.sizes.length > 0
          ? prev
          : {
              ...prev,
              sizes: sizesFromOptions(options),
              targetMarginPercent: options.defaultTargetMarginPercent ?? prev.targetMarginPercent,
              targetMakeSeconds: options.defaultTargetMakeSeconds ?? prev.targetMakeSeconds,
            }
      );
    }
  }

  // The linked menu item's diet flags win over what the ingredients suggest.
  React.useEffect(() => {
    let active = true;
    const load = draft.menuItem ? CatalogApi.getProductById(draft.menuItem) : Promise.resolve(null);
    load
      .then((p) => {
        if (active) setProductDiet(p ? { caffeineMg: p.caffeineMg ?? 0, isVegetarian: p.isVegetarian, isVegan: p.isVegan } : null);
      })
      .catch(() => {
        if (active) setProductDiet(null);
      });
    return () => {
      active = false;
    };
  }, [draft.menuItem]);

  // Codes other recipes use; this wizard's own saved draft does not count against itself.
  const takenCodes = React.useMemo(
    () => new Set(copySources.filter((r) => r.id !== serverDraft?.recipeId).map((r) => r.sku.toUpperCase())),
    [copySources, serverDraft]
  );
  const validationCtx = React.useMemo(
    () => ({
      takenCodes,
      linkedMenuItemIds: new Set(
        (options?.linkedProducts ?? []).filter((l) => l.recipeId !== serverDraft?.recipeId).map((l) => l.productId)
      ),
    }),
    [takenCodes, options, serverDraft]
  );

  // Once the user has tried to continue, errors update as they type.
  const basicsErrors = React.useMemo(
    () => (showBasicsErrors ? validateBasics(draft, validationCtx) : {}),
    [draft, validationCtx, showBasicsErrors]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  /** True when Basics is complete; otherwise shows its errors. */
  const basicsReady = () => {
    const errs = validateBasics(draft, validationCtx);
    setShowBasicsErrors(true);
    if (Object.keys(errs).length > 0) {
      setStep(1);
      showToast("Fill in the highlighted fields first.");
      return false;
    }
    return true;
  };

  const handleStepChange = (next: NewRecipeStep) => {
    if (next > 1 && !basicsReady()) return;
    setStep(next);
  };

  const enabledSizes = React.useMemo(() => draft.sizes.filter((s) => s.enabled), [draft.sizes]);
  const activeSize = enabledSizes.find((s) => s.id === activeSizeId) ?? enabledSizes[0] ?? draft.sizes[0];

  // A size that was switched off falls back to the first enabled one (activeSize above).

  const activeId = activeSize?.id;
  const primaryRows = React.useMemo(
    () => (activeId ? draft.ingredientsBySize[activeId] ?? [] : []),
    [draft.ingredientsBySize, activeId]
  );

  const diet: RecipeDietInfo = React.useMemo(() => {
    if (productDiet) return productDiet;
    if (copiedDiet) return copiedDiet;
    const all = enabledSizes.flatMap((s) => draft.ingredientsBySize[s.id] ?? []);
    return {
      caffeineMg: Math.round(primaryRows.reduce((sum, r) => sum + (r.caffeineMg ?? 0), 0)),
      isVegetarian: true,
      isVegan: !all.some((r) => NOT_VEGAN.test(`${r.allergen ?? ""} ${r.name}`)),
    };
  }, [productDiet, copiedDiet, enabledSizes, draft.ingredientsBySize, primaryRows]);

  const scaleOptions = React.useMemo(
    () => scaleOptionsFor(scaleGroups, primaryRows.map((r) => r.scalesWith)),
    [scaleGroups, primaryRows]
  );

  const handleSelectStartFrom = (mode: StartFromMode) => {
    updateDraft((prev) => ({
      ...prev,
      startFrom: mode,
      copiedFromRecipeId: mode === "blank" ? "" : prev.copiedFromRecipeId,
      labBatchId: mode === "lab" ? prev.labBatchId : "",
      startFromLabel: mode === "blank" ? "" : prev.startFromLabel,
    }));
    if (mode === "blank") {
      setCopiedIngredientCount(0);
      setCopiedName(null);
      setCopiedDiet(null);
    }
  };

  const handleCopyFrom = async (request: CopyRequest) => {
    setIsCopying(true);
    try {
      const detail = await fetchRecipeDetail(queryClient, request.recipeId);
      const content = detailToDraftContent(detail);
      const batch = request.mode === "lab" ? options?.labBatches?.find((b) => b.id === request.labBatchId) : undefined;
      const label = batch ? `${batch.batchNumber} ${batch.name}`.trim() : `${detail.name} ${detail.version}`.trim();
      updateDraft((prev) => ({
        ...prev,
        startFrom: request.mode,
        copiedFromRecipeId: request.recipeId,
        labBatchId: request.labBatchId ?? "",
        startFromLabel: label,
        category: prev.category || detail.category,
        station: detail.station === "Kitchen" ? "Kitchen" : "Bar",
        stationDetail: detail.station === "Kitchen" ? "Kitchen" : "Bar",
        targetMarginPercent: detail.targetMargin,
        targetMakeSeconds: detail.method.targetMakeTimeSeconds ?? prev.targetMakeSeconds,
        sizes: content.sizes.length > 0 ? content.sizes : prev.sizes,
        ingredientsBySize: content.ingredientsBySize,
        method: content.method,
      }));
      setCopiedIngredientCount(content.sizes[0] ? content.ingredientsBySize[content.sizes[0].id]?.length ?? 0 : 0);
      setCopiedName(detail.name);
      setCopiedDiet({
        caffeineMg: detail.flags.caffeineMg,
        isVegetarian: detail.flags.isVegetarian,
        isVegan: detail.flags.isVegan,
      });
      if (content.sizes[0]) setActiveSizeId(content.sizes[0].id);
      showToast(`Copied ${label}`);
    } catch (err) {
      showToast(recipeApiError(err, "Could not copy that recipe."));
    } finally {
      setIsCopying(false);
    }
  };

  /** Saves the draft and opens the catalog's Add category page, which sends the new category back. */
  const handleCreateCategory = () => {
    try {
      sessionStorage.setItem(CATEGORY_HANDOFF_KEY, JSON.stringify({ draft, serverDraft }));
    } catch {
      // Storage blocked: the category still comes back, the other fields start again.
    }
    router.push(`/catalog/categories?create=1&returnTo=${encodeURIComponent("/recipes/new")}`);
  };

  const handleBackOrCancel = () => {
    if (step === 1) {
      router.push("/recipes");
      return;
    }
    setStep((prev) => (prev - 1) as NewRecipeStep);
  };

  /** The wizard's draft in the shape the create, save-draft and submit routes take. */
  const buildPayload = (): CreateRecipePayload => {
    const allRows = enabledSizes.flatMap((s) => draft.ingredientsBySize[s.id] ?? []);
    const [ownerName, ownerRole] = draft.owner.split(" · ");
    const totalMethodSeconds = draft.method.reduce((sum, st) => sum + (st.timeSeconds || 0), 0);
    const outletIds = draft.launchMode === "pilot" ? draft.launchOutletIds : (options?.outlets ?? []).map((o) => o.id);
    return {
      name: draft.name.trim(),
      sku: draft.code.trim().toUpperCase(),
      productId: draft.menuItem || undefined,
      category: draft.category.trim(),
      station: draft.station,
      stationDetail: draft.stationDetail || undefined,
      ownerName: ownerName?.trim() || undefined,
      ownerRole: ownerRole?.trim() || undefined,
      targetMarginPercent: draft.targetMarginPercent,
      isVegetarian: diet.isVegetarian,
      isVegan: diet.isVegan,
      containsDairy: allRows.some((r) => /milk|dairy/i.test(r.allergen ?? "")),
      containsNuts: allRows.some((r) => /nut/i.test(r.allergen ?? "")),
      containsGluten: allRows.some((r) => /gluten|wheat/i.test(r.allergen ?? "")),
      caffeineMg: Math.round(diet.caffeineMg),
      imageUrl: draft.photoUrl || undefined,
      changeSummary: draft.approverNote.trim().slice(0, 256) || undefined,
      targetMakeTimeSeconds: totalMethodSeconds > 0 ? totalMethodSeconds : undefined,
      description: draft.description.trim() || undefined,
      servedHot: draft.servedHot,
      servedIced: draft.servedIced,
      startedFrom: draft.startFrom === "copy" ? "COPY" : draft.startFrom === "lab" ? "LAB" : "BLANK",
      startedFromLabel: draft.startFromLabel || undefined,
      launch: {
        mode: draft.launchMode === "pilot" ? "PILOT" : "ALL",
        outletIds,
        pilotDays: draft.launchPilotDays,
        startAt: draft.launchStartAt || null,
      },
      approverNote: draft.approverNote.trim() || undefined,
      baristasConfirmMethod: draft.baristasConfirmMethod,
      trainingVideoUrl: draft.trainingVideoUrl || null,
      formulations: buildFormulationsPayload(draft.sizes, draft.ingredientsBySize),
      steps: buildStepsPayload(draft.method, draft.sizes, draft.ingredientsBySize),
    };
  };

  /**
   * Saves the draft on the server: the first save creates the recipe as a v1 draft and puts its
   * id in the address, so a reload or a later visit (from the Recipes list) reopens it.
   */
  const handleSaveDraft = async () => {
    if (!draft.name.trim() || !draft.code.trim()) {
      setShowBasicsErrors(true);
      setStep(1);
      showToast("Add a name and a recipe code to save a draft.");
      return;
    }
    setIsSavingDraft(true);
    try {
      const res = await RecipesApi.saveNewRecipeDraft(buildPayload(), serverDraft);
      const saved = { recipeId: res.id, versionId: res.versionId };
      setServerDraft(saved);
      if (!serverDraft) window.history.replaceState(null, "", `/recipes/new?draft=${res.id}`);
      await invalidateRecipe(queryClient, res.id);
      const at = new Date();
      setSavedAt(at);
      setNow(at.getTime());
      showToast("Draft saved. Open it from Recipes to carry on.");
    } catch (err) {
      showToast(recipeApiError(err, "Could not save the draft."));
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleSubmit = async () => {
    const problems = validateDraft(draft, validationCtx);
    setSubmitErrors(problems);
    if (problems.length > 0) return;

    setIsSubmitting(true);
    try {
      const payload = buildPayload();
      const res = serverDraft
        ? await RecipesApi.submitNewRecipeDraft(serverDraft, payload)
        : await RecipesApi.createRecipe(payload);
      await invalidateRecipe(queryClient, res.id);
      const signOffs = res.approvers?.length ? res.approvers.map(toPlanned) : plannedSignOffs(draft, options);
      setCreated({ id: res.id, versionId: res.versionId, at: new Date(), signOffs });
      window.scrollTo({ top: 0 });
    } catch (err) {
      setSubmitErrors([recipeApiError(err, "Could not submit the recipe.")]);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNextOrSubmit = async () => {
    if (step === 1 && !basicsReady()) return;
    if (step < 4) {
      setStep((prev) => (prev + 1) as NewRecipeStep);
      return;
    }
    await handleSubmit();
  };

  const handleWithdraw = async () => {
    if (!created) return;
    setIsWithdrawing(true);
    try {
      const res = await RecipesApi.withdrawVersion(created.id, created.versionId);
      await invalidateRecipe(queryClient, created.id);
      showToast(res.message);
      router.push(`/recipes/${created.id}`);
    } catch (err) {
      showToast(recipeApiError(err, "Could not withdraw the recipe."));
    } finally {
      setIsWithdrawing(false);
    }
  };

  /** Adds the line to this size and, by default, a scaled copy to every other size. */
  const handleAddIngredient = (row: RecipeIngredientRow, toAllSizes: boolean) => {
    if (!activeSize) return;
    updateDraft((prev) => ({
      ...prev,
      ingredientsBySize: toAllSizes
        ? addRowToAllSizes(prev.ingredientsBySize, prev.sizes, activeSize.id, row)
        : { ...prev.ingredientsBySize, [activeSize.id]: [...(prev.ingredientsBySize[activeSize.id] ?? []), { ...row, qtyEdited: true }] },
      activity: { ...prev.activity, ingredientsAt: new Date().toISOString() },
    }));
  };

  const nextButtonLabel =
    step === 1
      ? "Next: Ingredients"
      : step === 2
        ? "Next: Method & training"
        : step === 3
          ? "Next: Review & submit"
          : "Submit for approval";

  if (openingDraftId) return <RecipePageSkeleton backHref="/recipes" backLabel="Recipes" />;

  if (created) {
    return (
      <RecipeSubmittedView
        draft={draft}
        submittedAt={created.at}
        submittedBy={options?.currentUser.name ?? "you"}
        signOffs={created.signOffs}
        options={options}
        comparisonName={copiedName}
        onWithdraw={handleWithdraw}
        isWithdrawing={isWithdrawing}
        onOpenDraft={() => router.push(`/recipes/${created.id}`)}
      />
    );
  }

  return (
    <div className="w-full flex flex-col gap-6 pb-14">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toastMessage}
        </div>
      )}

      <RecipeWizardHeader
        currentStep={step}
        onStepChange={handleStepChange}
        recipeName={draft.name}
        draftStatusLabel={savedLabel(savedAt, now, step === 4)}
        onBackOrCancel={handleBackOrCancel}
        onSaveDraft={handleSaveDraft}
        isSavingDraft={isSavingDraft}
        onNextOrSubmit={handleNextOrSubmit}
        isSubmitting={isSubmitting}
        nextLabel={nextButtonLabel}
      />

      {submitErrors.length > 0 && (
        <div className="rounded-[12px] bg-error-surface text-error px-4 py-3 text-body-s" role="alert">
          <ul className="list-disc pl-5 flex flex-col gap-0.5">
            {submitErrors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {step === 1 && (
        <StepBasics
          draft={draft}
          onChange={updateDraft}
          onSelectStartFrom={handleSelectStartFrom}
          options={options}
          copySources={copySources}
          onCopyFrom={handleCopyFrom}
          onCreateCategory={handleCreateCategory}
          isCopying={isCopying}
          copiedIngredientCount={copiedIngredientCount}
          takenCodes={takenCodes}
          errors={basicsErrors}
        />
      )}

      {step === 2 && activeSize && (
        <StepIngredients
          draft={draft}
          activeSizeId={activeSize.id}
          onActiveSizeChange={setActiveSizeId}
          onChange={updateDraft}
          onOpenAddIngredient={() => setIsAddIngredientOpen(true)}
          scaleGroups={scaleGroups}
          diet={diet}
        />
      )}

      {step === 3 && activeSize && (
        <StepMethodTraining
          draft={draft}
          activeSize={activeSize}
          onChange={updateDraft}
          scaleGroups={scaleGroups}
          kdsStations={options?.kdsStations ?? []}
        />
      )}

      {step === 4 && (
        <StepReviewSubmit
          draft={draft}
          onChange={updateDraft}
          onJumpToStep={setStep}
          options={options}
          pricesAt={pricesAt}
          diet={diet}
        />
      )}

      {activeSize && (
        <AddIngredientDrawer
          isOpen={isAddIngredientOpen}
          onClose={() => setIsAddIngredientOpen(false)}
          recipeName={draft.name}
          activeSize={activeSize}
          otherSizes={draft.sizes.filter((s) => s.id !== activeSize.id)}
          existingRows={primaryRows}
          existingRowsBySize={draft.ingredientsBySize}
          catalog={catalog}
          catalogError={catalogError}
          scaleOptions={scaleOptions}
          onAddIngredient={handleAddIngredient}
        />
      )}
    </div>
  );
}
