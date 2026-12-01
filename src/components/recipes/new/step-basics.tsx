"use client";

import * as React from "react";
import { Check, Plus, Upload, X } from "lucide-react";
import { FormCard } from "@/components/ui/form-card";
import { FormField, FormInput, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { CatalogApi } from "@/lib/api/catalog";
import { cn } from "@/lib/utils/cn";
import {
  generateRecipeCode,
  type NewRecipeDraft,
  type StartFromMode,
} from "./types";

interface StepBasicsProps {
  draft: NewRecipeDraft;
  onChange: (updater: (prev: NewRecipeDraft) => NewRecipeDraft) => void;
  onSelectStartFrom: (mode: StartFromMode) => void;
}

interface CatalogMenuOption {
  id: string;
  name: string;
  sku: string;
  basePriceInr?: number;
  imageUrl?: string;
}

const CATEGORIES = ["Vietnamese", "Espresso", "Matcha", "Cold Brew", "Bakery", "Seasonal"];
const STATIONS = ["Bar · KDS Bar 1", "Bar · KDS Bar 2", "Cold Bar · KDS Cold", "Kitchen · Hot Prep"];
const OWNERS = ["Tran L. · Bev R&D", "Kavya R. · Ops Director", "Aarav M. · Head Roaster"];

const FALLBACK_MENU_ITEMS: CatalogMenuOption[] = [
  { id: "new_catalog_item", name: "Cà Phê Muối · new catalog item", sku: "VN-CPMU", basePriceInr: 280 },
  { id: "ca-phe-sua-da", name: "Cà Phê Sữa Đá", sku: "VN-CPSD", basePriceInr: 240 },
  { id: "salted-cream-cold-brew", name: "Salted Cream Cold Brew", sku: "COL-SCCB", basePriceInr: 260 },
];

export function StepBasics({ draft, onChange, onSelectStartFrom }: StepBasicsProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [addingSize, setAddingSize] = React.useState(false);
  const [newSizeName, setNewSizeName] = React.useState("");
  const [newSizeVol, setNewSizeVol] = React.useState("");
  const [newSizePrice, setNewSizePrice] = React.useState("300");
  const [menuOptions, setMenuOptions] = React.useState<CatalogMenuOption[]>(FALLBACK_MENU_ITEMS);

  React.useEffect(() => {
    let active = true;
    CatalogApi.getProducts({ limit: 50 })
      .then((res) => {
        if (!active || !res?.items?.length) return;
        const mapped: CatalogMenuOption[] = res.items.map((p) => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          basePriceInr: p.basePriceRupees ? Math.round(p.basePriceRupees) : undefined,
          imageUrl: p.imageUrl ?? undefined,
        }));
        setMenuOptions([FALLBACK_MENU_ITEMS[0], ...mapped]);
      })
      .catch(() => {
        // Keep clean fallback options when backend is offline or unauthenticated
      });
    return () => {
      active = false;
    };
  }, []);

  const handleNameChange = (value: string) => {
    onChange((prev) => ({
      ...prev,
      name: value,
      code: prev.codeTouched ? prev.code : generateRecipeCode(value),
    }));
  };

  const handleMenuItemChange = (selectedId: string) => {
    const chosen = menuOptions.find((m) => m.id === selectedId);
    onChange((prev) => {
      if (!chosen || selectedId === "new_catalog_item") {
        return { ...prev, menuItem: selectedId };
      }
      return {
        ...prev,
        menuItem: selectedId,
        name: prev.name.trim() ? prev.name : chosen.name,
        code: prev.codeTouched ? prev.code : chosen.sku || generateRecipeCode(chosen.name),
        photoUrl: prev.photoUrl || chosen.imageUrl || "",
        sizes: chosen.basePriceInr
          ? prev.sizes.map((s) =>
              s.id === "large" ? { ...s, priceInr: chosen.basePriceInr! } : s
            )
          : prev.sizes,
      };
    });
  };

  const handleToggleSize = (sizeId: string) => {
    onChange((prev) => {
      const enabledCount = prev.sizes.filter((s) => s.enabled).length;
      const target = prev.sizes.find((s) => s.id === sizeId);
      // Keep at least one size active so BOM & costing always have a target
      if (target?.enabled && enabledCount <= 1) return prev;
      return {
        ...prev,
        sizes: prev.sizes.map((s) =>
          s.id === sizeId ? { ...s, enabled: !s.enabled } : s
        ),
      };
    });
  };

  const handleAddCustomSize = () => {
    const trimmedName = newSizeName.trim();
    const trimmedVol = newSizeVol.trim();
    if (!trimmedName) return;
    const id = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    const parsedPrice = Math.max(1, parseInt(newSizePrice, 10) || 300);

    onChange((prev) => {
      if (prev.sizes.some((s) => s.id === id)) return prev;
      return {
        ...prev,
        sizes: [
          ...prev.sizes,
          {
            id,
            name: trimmedName,
            volumeLabel: trimmedVol || "400 ml",
            enabled: true,
            priceInr: parsedPrice,
          },
        ],
        ingredientsBySize: { ...prev.ingredientsBySize, [id]: prev.ingredientsBySize[id] ?? [] },
        methodBySize: { ...prev.methodBySize, [id]: prev.methodBySize.large ?? [] },
      };
    });
    setNewSizeName("");
    setNewSizeVol("");
    setNewSizePrice("300");
    setAddingSize(false);
  };

  const handleToggleServed = (kind: "hot" | "iced") => {
    onChange((prev) => {
      const nextHot = kind === "hot" ? !prev.servedHot : prev.servedHot;
      const nextIced = kind === "iced" ? !prev.servedIced : prev.servedIced;
      // Keep at least one serving mode active
      if (!nextHot && !nextIced) return prev;
      return { ...prev, servedHot: nextHot, servedIced: nextIced };
    });
  };

  const handlePhotoUpload = (file: File | null) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    onChange((prev) => ({
      ...prev,
      photoUrl: objectUrl,
      photoName: file.name,
    }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
      {/* Left Card: What is it? */}
      <FormCard
        title="What is it?"
        description="The name and code baristas see on the KDS and the staff app."
      >
        <div className="flex flex-col gap-5">
          {/* Row 1: Recipe name + Recipe code */}
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_180px] gap-4">
            <FormField label="Recipe name" htmlFor="recipe-name">
              <FormInput
                id="recipe-name"
                value={draft.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Cà Phê Muối · Salt Coffee"
              />
            </FormField>

            <FormField
              label="Recipe code"
              htmlFor="recipe-code"
              hint="Made from the name, used on tickets"
            >
              <FormInput
                id="recipe-code"
                value={draft.code}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    code: e.target.value.toUpperCase(),
                    codeTouched: true,
                  }))
                }
                placeholder="e.g. VN-CPMU"
                className="uppercase"
              />
            </FormField>
          </div>

          {/* Row 2: Category, Station, Owner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Category" htmlFor="recipe-category">
              <FormSelect
                id="recipe-category"
                value={draft.category}
                onChange={(e) => onChange((prev) => ({ ...prev, category: e.target.value }))}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </FormSelect>
            </FormField>

            <FormField label="Station" htmlFor="recipe-station">
              <FormSelect
                id="recipe-station"
                value={draft.station}
                onChange={(e) => onChange((prev) => ({ ...prev, station: e.target.value }))}
              >
                {STATIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </FormSelect>
            </FormField>

            <FormField label="Owner" htmlFor="recipe-owner">
              <FormSelect
                id="recipe-owner"
                value={draft.owner}
                onChange={(e) => onChange((prev) => ({ ...prev, owner: e.target.value }))}
              >
                {OWNERS.map((ow) => (
                  <option key={ow} value={ow}>
                    {ow}
                  </option>
                ))}
              </FormSelect>
            </FormField>
          </div>

          {/* Row 3: Menu item */}
          <FormField
            label="Menu item"
            htmlFor="recipe-menu-item"
            hint="Price, photos and modifiers come from the catalog; the recipe holds what goes in the cup."
          >
            <FormSelect
              id="recipe-menu-item"
              value={draft.menuItem}
              onChange={(e) => handleMenuItemChange(e.target.value)}
            >
              <option value="">Select catalog menu item...</option>
              {menuOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.name}
                  {opt.sku ? ` · ${opt.sku}` : ""}
                </option>
              ))}
            </FormSelect>
          </FormField>

          {/* Row 4: Description for training */}
          <FormField label="Description for training" htmlFor="recipe-description">
            <FormTextarea
              id="recipe-description"
              value={draft.description}
              onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Describe the build, key texture, or serving cue for baristas..."
            />
          </FormField>

          {/* Row 5: Sizes */}
          <div className="pt-4 border-t border-border flex flex-col gap-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-label text-text">Sizes</h3>
                <p className="text-caption text-text-muted">
                  Quantities are set per size in the next step.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddingSize((v) => !v)}
                className="inline-flex items-center gap-1 text-label text-primary hover:text-primary-pressed cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add size</span>
              </button>
            </div>

            {addingSize && (
              <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-border bg-background-subtle p-3">
                <FormInput
                  value={newSizeName}
                  onChange={(e) => setNewSizeName(e.target.value)}
                  placeholder="Size name (e.g. Tall)"
                  className="h-9 flex-1 min-w-[140px]"
                />
                <FormInput
                  value={newSizeVol}
                  onChange={(e) => setNewSizeVol(e.target.value)}
                  placeholder="Volume (e.g. 420 ml)"
                  className="h-9 w-32"
                />
                <FormInput
                  type="number"
                  min={1}
                  prefix="₹"
                  value={newSizePrice}
                  onChange={(e) => setNewSizePrice(e.target.value)}
                  placeholder="300"
                  className="h-9 w-24 tnum"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSize}
                  className="h-9 px-3 rounded-[10px] bg-primary text-white text-label cursor-pointer"
                >
                  Add
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {draft.sizes.map((size) => (
                <button
                  key={size.id}
                  type="button"
                  onClick={() => handleToggleSize(size.id)}
                  className={cn(
                    "h-9 px-4 rounded-full text-label inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                    size.enabled
                      ? "bg-primary text-white"
                      : "bg-surface border border-border-input text-text hover:bg-background-subtle"
                  )}
                >
                  {size.enabled && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  <span>
                    {size.name} · {size.volumeLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Row 6: Served */}
          <div className="pt-4 border-t border-border flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-label text-text">Served</h3>
              <p className="text-caption text-text-muted">
                Hot and iced get their own ingredient lists when both are on.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleToggleServed("hot")}
                className={cn(
                  "h-9 px-4 rounded-full text-label inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                  draft.servedHot
                    ? "bg-primary text-white"
                    : "bg-surface border border-border-input text-text hover:bg-background-subtle"
                )}
              >
                {draft.servedHot && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                <span>Hot</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleServed("iced")}
                className={cn(
                  "h-9 px-4 rounded-full text-label inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                  draft.servedIced
                    ? "bg-primary text-white"
                    : "bg-surface border border-border-input text-text hover:bg-background-subtle"
                )}
              >
                {draft.servedIced && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                <span>Iced</span>
              </button>
            </div>
          </div>
        </div>
      </FormCard>

      {/* Right Column: Start from + Photo */}
      <div className="flex flex-col gap-6">
        <FormCard
          title="Start from"
          description="Copying keeps ingredients, method and costs; you change what differs."
        >
          <div className="flex flex-col gap-2.5">
            {(
              [
                {
                  id: "blank",
                  title: "Blank recipe",
                  subtitle: "Every ingredient and step added by hand",
                },
                {
                  id: "copy",
                  title: "Copy an existing recipe",
                  subtitle: "Cà Phê Sữa Đá · v3 live · 6 ingredients",
                },
                {
                  id: "lab",
                  title: "From a BRUVI LAB batch",
                  subtitle: "Black Sesame Phin · v1 · in testing",
                },
              ] as Array<{ id: StartFromMode; title: string; subtitle: string }>
            ).map((option) => {
              const selected = draft.startFrom === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onSelectStartFrom(option.id)}
                  className={cn(
                    "w-full text-left rounded-[12px] p-3.5 flex items-start gap-3 transition-all cursor-pointer",
                    selected
                      ? "border-2 border-primary bg-surface-brand/40"
                      : "border border-border bg-surface hover:bg-background-subtle"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                      selected ? "border-primary" : "border-border-input"
                    )}
                  >
                    {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
                  </span>
                  <span className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-label text-text">{option.title}</span>
                    <span className="text-caption text-text-muted">{option.subtitle}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </FormCard>

        <FormCard
          title="Photo"
          description="Shown on the KDS ticket and in barista training."
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => handlePhotoUpload(e.target.files?.[0] ?? null)}
          />

          {draft.photoUrl ? (
            <div className="relative rounded-[12px] border border-border overflow-hidden bg-background-subtle">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={draft.photoUrl}
                alt={draft.name || "Recipe photo"}
                className="w-full h-44 object-cover"
              />
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({ ...prev, photoUrl: "", photoName: "" }))
                }
                aria-label="Remove photo"
                className="absolute top-2 right-2 h-7 w-7 rounded-full bg-surface/90 border border-border flex items-center justify-center text-text hover:bg-surface cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-[12px] border border-dashed border-border-input bg-background-subtle/70 hover:bg-background-subtle py-10 px-4 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
            >
              <Upload className="h-5 w-5 text-text-secondary" />
              <span className="text-label text-text">Drop a photo here or browse</span>
              <span className="text-caption text-text-muted">JPG or PNG, at least 1200 px wide</span>
            </button>
          )}
        </FormCard>
      </div>
    </div>
  );
}
