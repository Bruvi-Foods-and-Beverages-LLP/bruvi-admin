import type { CityPriceRule } from "@/types/catalog";

export interface PricingStoreRef {
  id: string;
  city?: string;
  cityName?: string;
}

export interface DynamicCityColumn {
  key: string;
  citySlug: string;
  cityName: string;
  storeCount: number;
  outletIds: string[];
  deltaRupees: number;
  percentageModifier: number;
  subtitle: string;
  isRuleDerived: boolean;
}

export function slugifyCity(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Derive pricing matrix city columns dynamically from active stores and city price rules.
 */
export function deriveDynamicCityColumns(
  stores: PricingStoreRef[],
  cityRules: CityPriceRule[]
): DynamicCityColumn[] {
  const bySlug = new Map<string, { cityName: string; outletIds: string[] }>();

  for (const store of stores) {
    const rawCity = (store.cityName || store.city || "").trim();
    if (!rawCity) continue;
    const slug = slugifyCity(rawCity);
    if (!slug) continue;
    const existing = bySlug.get(slug);
    if (existing) {
      existing.outletIds.push(store.id);
    } else {
      bySlug.set(slug, { cityName: rawCity, outletIds: [store.id] });
    }
  }

  for (const rule of cityRules) {
    if (rule.isActive === false) continue;
    const rawCity = (rule.cities?.name || rule.name || "").trim();
    if (!rawCity) continue;
    const slug = slugifyCity(rawCity);
    if (!slug) continue;
    if (!bySlug.has(slug)) {
      bySlug.set(slug, { cityName: rawCity, outletIds: [] });
    }
  }

  const columns: DynamicCityColumn[] = [];
  for (const [slug, entry] of bySlug.entries()) {
    const rule = cityRules.find((r) => {
      if (r.isActive === false) return false;
      const ruleCity = (r.cities?.name || "").trim();
      const ruleName = (r.name || "").trim();
      return (
        (ruleCity && slugifyCity(ruleCity) === slug) ||
        (ruleName && slugifyCity(ruleName).includes(slug))
      );
    });

    const deltaRupees = rule ? Math.round((rule.deltaPricePaise || 0) / 100) : 0;
    const percentageModifier = rule ? Number(rule.percentageModifier || 0) : 0;
    const isRuleDerived = deltaRupees !== 0 || percentageModifier !== 0;

    let subtitle = `${entry.outletIds.length} ${entry.outletIds.length === 1 ? "store" : "stores"}`;
    if (deltaRupees !== 0) {
      subtitle = `${deltaRupees > 0 ? "+" : "-"}₹${Math.abs(deltaRupees)} drinks`;
    } else if (percentageModifier !== 0) {
      subtitle = `${percentageModifier > 0 ? "+" : ""}${percentageModifier}%`;
    }

    columns.push({
      key: `city:${slug}`,
      citySlug: slug,
      cityName: entry.cityName,
      storeCount: entry.outletIds.length,
      outletIds: entry.outletIds,
      deltaRupees,
      percentageModifier,
      subtitle,
      isRuleDerived,
    });
  }

  return columns.sort((a, b) => b.storeCount - a.storeCount || a.cityName.localeCompare(b.cityName));
}

export function formatPricingColumnLabel(
  columnKey: string,
  cityColumns: DynamicCityColumn[]
): string {
  if (columnKey === "base") return "base";
  if (columnKey === "kiosk") return "Kiosk";
  if (columnKey === "app") return "App";
  const matched = cityColumns.find((c) => c.key === columnKey);
  if (matched) return matched.cityName;
  if (columnKey.startsWith("city:")) {
    return columnKey
      .slice(5)
      .split("-")
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
      .join(" ");
  }
  return columnKey;
}
