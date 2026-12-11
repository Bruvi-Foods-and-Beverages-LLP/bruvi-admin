"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchStores, type StoreEntity } from "@/store/slices/stores-slice";

/**
 * A store scope is saved as plain text on loyalty rules and rewards:
 * "All stores", "<City> stores", or one store's name.
 */
export const ALL_STORES_SCOPE = "All stores";

const cityOf = (store: StoreEntity) => store.cityName || store.city || "";

/** Older records saved "All 12 stores" and similar; treat any "All …" as every store. */
export const isAllStoresScope = (scope: string | null | undefined) =>
  !scope || /^all\b/i.test(scope.trim());

export interface StoreScopeOption {
  value: string;
  label: string;
}

/** Live stores (fetched once into the Redux stores slice) and the scope options built from them. */
export function useStoreScopes() {
  const dispatch = useAppDispatch();
  const { stores, isLoading } = useAppSelector((state) => state.stores);

  useEffect(() => {
    if (stores.length === 0) void dispatch(fetchStores());
    // Fetch once on mount; the slice is shared with the rest of the admin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  const options = useMemo<StoreScopeOption[]>(() => {
    const cities = [...new Set(stores.map(cityOf).filter(Boolean))].sort();
    return [
      { value: ALL_STORES_SCOPE, label: `All stores${stores.length ? ` (${stores.length})` : ""}` },
      ...cities.map((c) => {
        const n = stores.filter((s) => cityOf(s) === c).length;
        return { value: `${c} stores`, label: `${c} stores (${n})` };
      }),
      ...[...stores]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((s) => ({ value: s.name, label: s.name })),
    ];
  }, [stores]);

  /** The stores a scope covers. */
  const storesIn = useMemo(
    () =>
      (scope: string | null | undefined): StoreEntity[] => {
        if (isAllStoresScope(scope)) return stores;
        const s = scope!.trim();
        const city = s.endsWith(" stores") ? s.slice(0, -" stores".length) : null;
        return city ? stores.filter((st) => cityOf(st) === city) : stores.filter((st) => st.name === s);
      },
    [stores],
  );

  /** Whether a record scoped to `scope` is available under the filter `filter` (any scope value). */
  const overlaps = useCallback(
    (scope: string | null | undefined, filter: string) => {
      if (isAllStoresScope(filter) || isAllStoresScope(scope)) return true;
      const covered = new Set(storesIn(scope).map((s) => s.id));
      return storesIn(filter).some((s) => covered.has(s.id));
    },
    [storesIn],
  );

  return { stores, isLoading, options, storesIn, overlaps };
}
