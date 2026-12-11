export const stockUnitGroups = [
  { label: "Volume", units: [["ML", "Millilitre"]] },
  { label: "Weight", units: [["MG", "Milligram"], ["GRAM", "Gram"]] },
  { label: "Count", units: [["PIECE", "Piece"], ["SET", "Set"], ["SHOT", "Shot"], ["PUMP", "Pump"]] },
  { label: "Packaging", units: [["PACK", "Pack"], ["BAG", "Bag"], ["BOX", "Box"], ["BOTTLE", "Bottle"], ["CARTON", "Carton"]] },
] as const;

const labels: Record<string, string> = {
  ML: "ml", L: "L", GRAM: "g", G: "g", MG: "mg", KG: "kg",
  PIECE: "piece", PCS: "piece", PIECES: "piece", SET: "set", SHOT: "shot", PUMP: "pump",
  PACK: "pack", BAG: "bag", BOX: "box", BOTTLE: "bottle", CARTON: "carton",
};
const packagingUnits = new Set<string>(stockUnitGroups[3].units.map(([code]) => code));
const wholeUnits = new Set(["PIECE", "PCS", "PIECES", "SET", ...packagingUnits]);

export function isWholeStockUnit(unit?: string | null) {
  return wholeUnits.has(unit?.trim().toUpperCase() ?? "");
}

export function isPackagingStockUnit(unit?: string | null) {
  return packagingUnits.has(unit?.trim().toUpperCase() ?? "");
}

export function stockUnitLabel(unit: string) {
  return labels[unit.trim().toUpperCase()] ?? unit;
}
