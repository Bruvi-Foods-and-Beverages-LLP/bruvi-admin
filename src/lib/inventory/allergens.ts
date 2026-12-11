/**
 * Allergen codes stored in `ingredients.allergen_type` (VARCHAR(64), free text on the API).
 * The backend has no enum, so this list is the admin's source of truth for new values. Codes
 * stay upper-case to match the seeded rows (`DAIRY`, `GLUTEN`); `NONE` means no allergen.
 */
export const ALLERGEN_OPTIONS = [
  ["DAIRY", "Milk / dairy"],
  ["EGG", "Egg"],
  ["GLUTEN", "Gluten / wheat"],
  ["SOY", "Soy"],
  ["PEANUTS", "Peanuts"],
  ["TREE_NUTS", "Tree nuts"],
  ["SESAME", "Sesame"],
  ["MUSTARD", "Mustard"],
  ["SULPHITES", "Sulphites"],
  ["FISH", "Fish"],
  ["CRUSTACEANS", "Shellfish (crustaceans)"],
  ["MOLLUSCS", "Molluscs"],
  ["CELERY", "Celery"],
  ["LUPIN", "Lupin"],
] as const;

const LABELS = new Map<string, string>(ALLERGEN_OPTIONS);

export function isKnownAllergen(code: string) {
  return LABELS.has(code);
}

/** Display label for a stored allergen code; unknown legacy values are shown as stored. */
export function allergenLabel(code: string | null | undefined) {
  if (!code || code === "NONE") return "None";
  return LABELS.get(code) ?? code;
}
