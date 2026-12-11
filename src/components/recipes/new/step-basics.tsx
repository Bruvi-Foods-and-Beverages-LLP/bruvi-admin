"use client";

import * as React from "react";
import { Check, Plus, Upload, X } from "lucide-react";
import { FormCard } from "@/components/ui/form-card";
import { FormField, FormInput, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { CatalogApi } from "@/lib/api/catalog";
import { StorageApi } from "@/lib/api/storage";
import { recipeApiError } from "@/lib/api/recipes";
import type { RecipeItem, RecipeLabBatchOption, RecipeOptions } from "@/types/recipes";
import type { CategoryItem } from "@/types/catalog";
import { cn } from "@/lib/utils/cn";
import {
  generateRecipeCode,
  uniqueRecipeCode,
  type BasicsField,
  type NewRecipeDraft,
  type RecipeSizeConfig,
  type StartFromMode,
} from "./types";
import { parseVolumeMl, sizeLabel, sizeNameOf } from "./types";

export interface CopyRequest {
  recipeId: string;
  mode: "copy" | "lab";
  labBatchId?: string;
}

interface StepBasicsProps {
  draft: NewRecipeDraft;
  onChange: (updater: (prev: NewRecipeDraft) => NewRecipeDraft) => void;
  onSelectStartFrom: (mode: StartFromMode) => void;
  options: RecipeOptions | null;
  /** Existing recipes that can be copied. */
  copySources: RecipeItem[];
  onCopyFrom: (request: CopyRequest) => void;
  /** Opens the catalog's own Add category page; the wizard comes back with the new category. */
  onCreateCategory: () => void;
  isCopying?: boolean;
  /** Ingredient count of the copied recipe's first size, for the Start-from card. */
  copiedIngredientCount: number;
  /** Codes other recipes already use. */
  takenCodes: Set<string>;
  errors: Partial<Record<BasicsField, string>>;
}

interface CatalogMenuOption {
  id: string;
  name: string;
  categoryName: string;
  isNew: boolean;
  imageUrl?: string;
}

const ownerLabel = (o: { name: string; role?: string }) => [o.name, o.role].filter(Boolean).join(" · ");
const NEW_CATEGORY = "__new_category__";
const CONTROL = "h-12";

/** Radio card used by "Start from" (Figma A030.1). */
function StartOption({
  selected,
  title,
  subtitle,
  onSelect,
  children,
}: {
  selected: boolean;
  title: string;
  subtitle: string;
  onSelect: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-[12px] transition-colors",
        selected ? "border-2 border-primary bg-surface-brand/40" : "border border-border bg-surface hover:bg-background-subtle"
      )}
    >
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={onSelect}
        className={cn("w-full text-left flex items-start gap-3 cursor-pointer", selected ? "px-[15px] py-[11px]" : "px-4 py-3")}
      >
        <span
          className={cn(
            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
            selected ? "border-primary" : "border-border-input"
          )}
        >
          {selected && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
        </span>
        <span className="flex flex-col min-w-0">
          <span className="text-label text-text">{title}</span>
          <span className="text-caption text-text-secondary truncate">{subtitle}</span>
        </span>
      </button>
      {selected && children && <div className="px-4 pb-3 pl-12">{children}</div>}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-9 px-3.5 rounded-full text-label inline-flex items-center gap-1.5 transition-colors cursor-pointer",
        active ? "bg-primary text-white" : "bg-surface border border-border-input text-text hover:bg-background-subtle"
      )}
    >
      {active && <Check className="h-4 w-4 stroke-[2.5]" />}
      <span>{children}</span>
    </button>
  );
}

export function StepBasics({
  draft,
  onChange,
  onSelectStartFrom,
  options,
  copySources,
  onCopyFrom,
  onCreateCategory,
  isCopying = false,
  copiedIngredientCount,
  takenCodes,
  errors,
}: StepBasicsProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [addingSize, setAddingSize] = React.useState(false);
  const [newSizeName, setNewSizeName] = React.useState("");
  const [newSizeVol, setNewSizeVol] = React.useState("");
  const [newSizePrice, setNewSizePrice] = React.useState("");
  const [menuOptions, setMenuOptions] = React.useState<CatalogMenuOption[]>([]);
  const [menuError, setMenuError] = React.useState<string | null>(null);
  const [categories, setCategories] = React.useState<CategoryItem[]>([]);
  const [categoryError, setCategoryError] = React.useState<string | null>(null);
  const [menuNotice, setMenuNotice] = React.useState<string | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [isDragging, setIsDragging] = React.useState(false);
  const [photoError, setPhotoError] = React.useState<string | null>(null);

  const exampleRecipe = copySources[0];
  const ownerChoices = React.useMemo(() => (options?.owners ?? []).map(ownerLabel), [options]);
  const kdsStations = React.useMemo(() => options?.kdsStations ?? [], [options]);
  const labBatches: RecipeLabBatchOption[] = options?.labBatches ?? [];
  const linkedByProduct = React.useMemo(
    () => new Map((options?.linkedProducts ?? []).map((l) => [l.productId, l])),
    [options]
  );
  const activeCategories = categories.filter((c) => c.isActive !== false);
  const selectedCategory = activeCategories.find((c) => c.name === draft.category);
  const lockedByMenuItem = Boolean(draft.menuItem && menuOptions.some((m) => m.id === draft.menuItem));

  const codeFor = React.useCallback(
    (name: string, category: string) => uniqueRecipeCode(generateRecipeCode(name, category), takenCodes),
    [takenCodes]
  );

  // Default the owner to the signed-in admin and the station to the first one the stores have.
  // An owner who is not active staff (e.g. copied from an old recipe) falls back to you, and a
  // station the stores do not have to the first one they do.
  React.useEffect(() => {
    if (!options) return;
    onChange((prev) => {
      const people = [ownerLabel(options.currentUser), ...(options.owners ?? []).map(ownerLabel)];
      const owner = people.includes(prev.owner) ? prev.owner : people[0]!;
      const stations = options.kdsStations ?? [];
      const current = stations.find((k) => k.station === prev.station) ?? stations[0];
      const station = current?.station ?? prev.station;
      const stationDetail = current?.label ?? "";
      if (owner === prev.owner && station === prev.station && stationDetail === prev.stationDetail) return prev;
      return { ...prev, owner, ownerIsCustom: false, station, stationDetail };
    });
  }, [options, onChange, draft.owner, draft.station, draft.stationDetail]);

  React.useEffect(() => {
    let active = true;
    CatalogApi.getCategories()
      .then((list) => {
        if (!active) return;
        setCategories(list);
        setCategoryError(null);
      })
      .catch((err) => {
        if (active) setCategoryError(recipeApiError(err, "Could not load categories."));
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const all: CatalogMenuOption[] = [];
      for (let page = 1; page <= 10; page += 1) {
        const res = await CatalogApi.getProducts({ limit: 100, page, sortBy: "name", sortOrder: "asc" });
        const items = res?.items ?? res?.products ?? [];
        items.forEach((p) =>
          all.push({
            id: p.id,
            name: p.name,
            categoryName: p.categoryName,
            isNew: String(p.status).toUpperCase() === "DRAFT",
            imageUrl: p.imageUrl ?? undefined,
          })
        );
        if (!res || page >= (res.totalPages || 1)) break;
      }
      if (active) setMenuOptions(all);
    })().catch((err) => {
      if (active) setMenuError(recipeApiError(err, "Could not load menu items."));
    });
    return () => {
      active = false;
    };
  }, []);

  const handleNameChange = (value: string) => {
    onChange((prev) => ({
      ...prev,
      name: value,
      code: prev.codeTouched ? prev.code : codeFor(value, prev.category),
    }));
  };

  const handleCategoryChange = (name: string) => {
    if (name === NEW_CATEGORY) {
      onCreateCategory();
      return;
    }
    onChange((prev) => ({
      ...prev,
      category: name,
      code: prev.codeTouched ? prev.code : codeFor(prev.name, name),
    }));
  };

  const handleStationChange = (station: string) => {
    const opt = kdsStations.find((k) => k.station === station);
    if (!opt) return;
    onChange((prev) => ({ ...prev, station: opt.station, stationDetail: opt.label }));
  };

  const handleMenuItemChange = async (selectedId: string) => {
    if (selectedId && linkedByProduct.has(selectedId)) return;
    const chosen = menuOptions.find((m) => m.id === selectedId);
    setMenuNotice(
      chosen?.categoryName && draft.category && draft.category !== chosen.categoryName
        ? `Category changed to ${chosen.categoryName}, the menu item's category.`
        : null
    );
    onChange((prev) => {
      if (!chosen) return { ...prev, menuItem: "" };
      const name = prev.name.trim() ? prev.name : chosen.name;
      const category = chosen.categoryName || prev.category;
      return {
        ...prev,
        menuItem: selectedId,
        name,
        category,
        code: prev.codeTouched ? prev.code : codeFor(name, category),
        photoUrl: prev.photoUrl || chosen.imageUrl || "",
      };
    });
    if (!chosen) return;
    // Sizes and menu prices follow the menu item's variants.
    try {
      const product = await CatalogApi.getProductById(selectedId);
      const variants = (product.variants ?? []).filter((v) => v.isAvailable !== false);
      if (variants.length === 0) return;
      onChange((prev) => {
        const known = new Map(prev.sizes.map((s) => [sizeNameOf(s.name).toLowerCase(), s]));
        const menuSizes = new Map((options?.sizes ?? []).map((s) => [sizeNameOf(s.label).toLowerCase(), s]));
        const sizes: RecipeSizeConfig[] = [...variants]
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map((v) => {
            const name = sizeNameOf(v.name);
            const key = name.toLowerCase();
            const match = known.get(key);
            const menuSize = menuSizes.get(key);
            const ownMl = parseVolumeMl(v.name.match(/\d+(\.\d+)?\s*ml/i)?.[0] ?? "");
            const volumeLabel = ownMl > 0 ? `${ownMl} ml` : match?.volumeLabel || (menuSize?.volumeMl ? `${menuSize.volumeMl} ml` : "");
            return {
              id: match?.id ?? menuSize?.code ?? key.replace(/[^a-z0-9]+/g, "_"),
              name,
              volumeLabel,
              enabled: true,
              priceInr: Math.round((product.basePricePaise + (v.priceDiffPaise || 0)) / 100),
            };
          });
        const kept = prev.sizes
          .filter((s) => !sizes.some((n) => n.id === s.id))
          .map((s) => ({ ...s, enabled: false }));
        return { ...prev, sizes: [...sizes, ...kept] };
      });
    } catch {
      // Prices stay as they were; the menu item link still saves.
    }
  };

  const handleOwnerChange = (value: string) => {
    onChange((prev) => ({ ...prev, owner: value, ownerIsCustom: false }));
  };

  const handleToggleSize = (sizeId: string) => {
    onChange((prev) => ({
      ...prev,
      sizes: prev.sizes.map((s) => (s.id === sizeId ? { ...s, enabled: !s.enabled } : s)),
    }));
  };

  const handleAddCustomSize = () => {
    const trimmedName = newSizeName.trim();
    const ml = parseInt(newSizeVol, 10);
    if (!trimmedName || !(ml > 0)) return;
    const id = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    const price = Math.max(0, parseInt(newSizePrice, 10) || 0);
    onChange((prev) => {
      if (prev.sizes.some((s) => s.id === id)) return prev;
      return {
        ...prev,
        sizes: [...prev.sizes, { id, name: trimmedName, volumeLabel: `${ml} ml`, enabled: true, priceInr: price }],
        ingredientsBySize: { ...prev.ingredientsBySize, [id]: prev.ingredientsBySize[id] ?? [] },
      };
    });
    setNewSizeName("");
    setNewSizeVol("");
    setNewSizePrice("");
    setAddingSize(false);
  };

  const handlePhotoUpload = async (file: File | null) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setPhotoError("Use a JPG or PNG photo.");
      return;
    }
    setIsUploading(true);
    setPhotoError(null);
    try {
      const result = await StorageApi.uploadImage(file, { bucket: "bruvi-products", folder: "recipes" });
      onChange((prev) => ({ ...prev, photoUrl: result.url, photoName: file.name }));
    } catch (err) {
      setPhotoError(recipeApiError(err, "Photo upload failed."));
    } finally {
      setIsUploading(false);
    }
  };

  const copySource = copySources.find((r) => r.id === draft.copiedFromRecipeId);
  const copySubtitle =
    draft.startFrom === "copy" && copySource
      ? [copySource.name, copySource.version, copiedIngredientCount > 0 ? `${copiedIngredientCount} ingredients` : null]
          .filter(Boolean)
          .join(" · ")
      : copySources.length > 0
        ? `${copySources.length} recipes to choose from`
        : "No recipes to copy yet";
  const labBatch = labBatches.find((b) => b.id === draft.labBatchId) ?? (draft.startFrom === "lab" ? undefined : labBatches[0]);
  const labVersion = labBatch ? copySources.find((r) => r.id === labBatch.recipeId)?.version : undefined;
  const labSubtitle = labBatch
    ? [labBatch.name, labVersion?.split(" ")[0], labBatch.statusLabel.toLowerCase()].filter(Boolean).join(" · ")
    : labBatches.length > 0
      ? `${labBatches.length} batches to choose from`
      : "No BRUVI LAB batch has a recipe yet";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-4 items-start">
      <FormCard title="What is it?" description="The name and code baristas see on the KDS and the staff app.">
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_200px] gap-4">
            <FormField label="Recipe name" htmlFor="recipe-name" error={errors.name}>
              <FormInput
                id="recipe-name"
                value={draft.name}
                maxLength={128}
                invalid={!!errors.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder={exampleRecipe ? `e.g. ${exampleRecipe.name}` : "Recipe name"}
                className={CONTROL}
              />
            </FormField>

            <FormField
              label="Recipe code"
              htmlFor="recipe-code"
              error={errors.code}
              hint={
                draft.codeTouched ? (
                  <button
                    type="button"
                    className="font-bold text-primary hover:underline cursor-pointer"
                    onClick={() =>
                      onChange((prev) => ({ ...prev, codeTouched: false, code: codeFor(prev.name, prev.category) }))
                    }
                  >
                    Make it from the name again
                  </button>
                ) : (
                  "Made from the name, used on tickets"
                )
              }
            >
              <FormInput
                id="recipe-code"
                value={draft.code}
                maxLength={64}
                invalid={!!errors.code}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    code: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""),
                    codeTouched: true,
                  }))
                }
                placeholder={exampleRecipe?.sku ?? "Made from the name"}
                className={cn(CONTROL, "uppercase tnum")}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField
              label="Category"
              htmlFor="recipe-category"
              error={errors.category ?? categoryError ?? undefined}
              hint={lockedByMenuItem ? "Follows the menu item" : undefined}
            >
              <FormSelect
                id="recipe-category"
                value={selectedCategory ? draft.category : ""}
                invalid={!!errors.category}
                disabled={lockedByMenuItem}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className={CONTROL}
              >
                <option value="" disabled>
                  {draft.category && !selectedCategory ? draft.category : "Choose…"}
                </option>
                {activeCategories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
                <option disabled>──────────</option>
                <option value={NEW_CATEGORY}>+ Create new category…</option>
              </FormSelect>
            </FormField>

            <FormField label="Station" htmlFor="recipe-station" error={errors.station}>
              <FormSelect
                id="recipe-station"
                value={draft.stationDetail ? draft.station : ""}
                invalid={!!errors.station}
                onChange={(e) => handleStationChange(e.target.value)}
                className={CONTROL}
              >
                {!draft.stationDetail && (
                  <option value="" disabled>
                    {kdsStations.length ? "Choose…" : "No stations set up in Stores"}
                  </option>
                )}
                {kdsStations.map((k) => (
                  <option key={k.station} value={k.station}>
                    {k.label}
                  </option>
                ))}
              </FormSelect>
            </FormField>

            <FormField label="Owner" htmlFor="recipe-owner" error={errors.owner}>
              <FormSelect
                id="recipe-owner"
                value={draft.owner}
                invalid={!!errors.owner}
                onChange={(e) => handleOwnerChange(e.target.value)}
                className={CONTROL}
              >
                {!draft.owner && <option value="">Choose…</option>}
                {options && (
                  <option value={ownerLabel(options.currentUser)}>{ownerLabel(options.currentUser)} (you)</option>
                )}
                {ownerChoices
                  .filter((ow) => !options || ow !== ownerLabel(options.currentUser))
                  .map((ow) => (
                    <option key={ow} value={ow}>
                      {ow}
                    </option>
                  ))}
              </FormSelect>
            </FormField>
          </div>


          <FormField
            label="Menu item"
            htmlFor="recipe-menu-item"
            error={errors.menuItem ?? menuError ?? undefined}
            hint={menuNotice ?? "Price, photos and modifiers come from the catalog; the recipe holds what goes in the cup."}
          >
            <FormSelect
              id="recipe-menu-item"
              value={draft.menuItem}
              invalid={!!errors.menuItem}
              onChange={(e) => void handleMenuItemChange(e.target.value)}
              className={CONTROL}
            >
              <option value="">Not linked to a menu item yet</option>
              {menuOptions.map((opt) => {
                const linked = linkedByProduct.get(opt.id);
                return (
                  <option key={opt.id} value={opt.id} disabled={Boolean(linked)}>
                    {opt.name} · {linked ? `has recipe ${linked.recipeSku}` : opt.isNew ? "new catalog item" : opt.categoryName}
                  </option>
                );
              })}
            </FormSelect>
          </FormField>

          <FormField label="Description for training" htmlFor="recipe-description">
            <FormTextarea
              id="recipe-description"
              value={draft.description}
              maxLength={2000}
              onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="What the drink is and what it should look and taste like."
            />
          </FormField>

          <div className="pt-5 border-t border-border flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-label text-text">Sizes</h3>
                {errors.sizes ? (
                  <p className="text-caption text-error" role="alert">
                    {errors.sizes}
                  </p>
                ) : (
                  <p className="text-caption text-text-muted">Quantities are set per size in the next step.</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setAddingSize((v) => !v)}
                className="h-9 px-2 inline-flex items-center gap-1.5 text-label text-text hover:text-primary cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add size</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {draft.sizes.map((size) => (
                <Chip key={size.id} active={size.enabled} onClick={() => handleToggleSize(size.id)}>
                  {sizeLabel(size)}
                </Chip>
              ))}
            </div>

            {addingSize && (
              <div className="flex flex-wrap items-end gap-2 rounded-[12px] border border-border bg-background-subtle p-3">
                <FormField label="Name" className="flex-1 min-w-[140px]">
                  <FormInput value={newSizeName} onChange={(e) => setNewSizeName(e.target.value)} placeholder="Size name" />
                </FormField>
                <FormField label="Volume, ml" className="w-28">
                  <FormInput
                    type="number"
                    min={1}
                    value={newSizeVol}
                    onChange={(e) => setNewSizeVol(e.target.value)}
                    placeholder="ml"
                    className="tnum"
                  />
                </FormField>
                <FormField label="Menu price" className="w-28">
                  <FormInput
                    type="number"
                    min={0}
                    prefix="₹"
                    value={newSizePrice}
                    onChange={(e) => setNewSizePrice(e.target.value)}
                    placeholder="₹"
                    className="tnum"
                  />
                </FormField>
                <button
                  type="button"
                  onClick={handleAddCustomSize}
                  disabled={!newSizeName.trim() || !(parseInt(newSizeVol, 10) > 0)}
                  className="h-10 px-4 rounded-[12px] bg-primary text-white text-label cursor-pointer disabled:opacity-50"
                >
                  Add
                </button>
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-border flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-label text-text">Served</h3>
              {errors.served ? (
                <p className="text-caption text-error" role="alert">
                  {errors.served}
                </p>
              ) : (
                <p className="text-caption text-text-muted">Hot and iced get their own ingredient lists when both are on.</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Chip active={draft.servedHot} onClick={() => onChange((prev) => ({ ...prev, servedHot: !prev.servedHot }))}>
                Hot
              </Chip>
              <Chip active={draft.servedIced} onClick={() => onChange((prev) => ({ ...prev, servedIced: !prev.servedIced }))}>
                Iced
              </Chip>
            </div>
          </div>
        </div>
      </FormCard>

      <div className="flex flex-col gap-4">
        <FormCard title="Start from" description="Copying keeps ingredients, method and costs; you change what differs.">
          <div role="radiogroup" aria-label="Start from" className="flex flex-col gap-3">
            <StartOption
              selected={draft.startFrom === "blank"}
              title="Blank recipe"
              subtitle="Every ingredient and step added by hand"
              onSelect={() => onSelectStartFrom("blank")}
            />
            <StartOption
              selected={draft.startFrom === "copy"}
              title="Copy an existing recipe"
              subtitle={copySubtitle}
              onSelect={() => onSelectStartFrom("copy")}
            >
              <FormSelect
                aria-label="Recipe to copy"
                value={draft.startFrom === "copy" ? draft.copiedFromRecipeId : ""}
                disabled={isCopying || copySources.length === 0}
                onChange={(e) => e.target.value && onCopyFrom({ recipeId: e.target.value, mode: "copy" })}
              >
                <option value="">{isCopying ? "Copying…" : "Choose a recipe…"}</option>
                {copySources.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} · {r.version}
                  </option>
                ))}
              </FormSelect>
            </StartOption>
            <StartOption
              selected={draft.startFrom === "lab"}
              title="From a BRUVI LAB batch"
              subtitle={labSubtitle}
              onSelect={() => onSelectStartFrom("lab")}
            >
              <FormSelect
                aria-label="BRUVI LAB batch"
                value={draft.startFrom === "lab" ? draft.labBatchId : ""}
                disabled={isCopying || labBatches.length === 0}
                onChange={(e) => {
                  const batch = labBatches.find((b) => b.id === e.target.value);
                  if (batch) onCopyFrom({ recipeId: batch.recipeId, mode: "lab", labBatchId: batch.id });
                }}
              >
                <option value="">{isCopying ? "Copying…" : "Choose a batch…"}</option>
                {labBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchNumber} · {b.name} · {b.statusLabel}
                  </option>
                ))}
              </FormSelect>
            </StartOption>
          </div>
        </FormCard>

        <FormCard title="Photo" description="Shown on the KDS ticket and in barista training.">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              void handlePhotoUpload(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />

          {draft.photoUrl ? (
            <div className="relative rounded-[12px] border border-border overflow-hidden bg-background-subtle">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={draft.photoUrl} alt={draft.name || "Recipe photo"} className="w-full h-[158px] object-cover" />
              <div className="absolute top-2 right-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-7 px-2.5 rounded-full bg-surface/90 border border-border text-caption-bold text-text hover:bg-surface cursor-pointer"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, photoUrl: "", photoName: "" }))}
                  aria-label="Remove photo"
                  className="h-7 w-7 rounded-full bg-surface/90 border border-border flex items-center justify-center text-text hover:bg-surface cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handlePhotoUpload(e.dataTransfer.files?.[0] ?? null);
              }}
              className={cn(
                "w-full h-[158px] rounded-[12px] border-2 border-dashed px-4 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer",
                isDragging
                  ? "border-primary bg-surface-brand/40"
                  : "border-border-input bg-background-subtle/60 hover:bg-background-subtle"
              )}
            >
              <Upload className="h-5 w-5 text-text" />
              <span className="text-label text-text">{isUploading ? "Uploading…" : "Drop a photo here or browse"}</span>
              <span className="text-caption text-text-secondary">JPG or PNG, at least 1200 px wide</span>
            </button>
          )}
          {photoError && (
            <p className="text-caption text-error mt-2" role="alert">
              {photoError}
            </p>
          )}
        </FormCard>
      </div>

    </div>
  );
}
