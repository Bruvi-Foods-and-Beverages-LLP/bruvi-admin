"use client";

import { useState } from "react";
import Link from "next/link";
import { BruviIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { formatIngredientCost, type IngredientCatalog } from "@/lib/inventory/ingredients";
import { useInventory } from "@/lib/inventory/use-inventory";
import { InventoryDetailHeader } from "../inventory-header-and-tabs";
import { InventoryEmptyState } from "../inventory-query-state";
import { stockUnitLabel } from "@/lib/inventory/stock-units";
import { IngredientTable } from "./ingredient-table";

const PAGE_SIZE = 20;

export function IngredientCatalogView() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ search: search.trim(), status, page: String(page), limit: String(PAGE_SIZE) });
  const query = useInventory<IngredientCatalog>(`ingredients?${params}`);
  const data = query.data;
  const queryState = query.error ? "Unable to load ingredients" : query.isPending ? "Loading ingredients…" : undefined;

  return (
    <div className="flex min-w-0 flex-col gap-5 pb-12">
      <InventoryDetailHeader breadcrumb="Inventory" title="Ingredients" active="ingredients"
        actions={data?.permissions.manage && (
          <Button asChild size="compact"><Link href="/inventory/ingredients/new">New ingredient</Link></Button>
        )}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <Input type="search" aria-label="Search ingredients" placeholder="Search name, SKU, or category"
            leadingIcon={<BruviIcon name="search" size={16} />}
            className="h-9 w-full rounded-[12px] pl-9 text-body-s sm:w-[300px]" value={search} maxLength={128}
            onChange={event => { setSearch(event.target.value); setPage(1); }} />
          <Select aria-label="Ingredient status" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>
            <option value="active">Active ingredients</option>
            <option value="archived">Archived ingredients</option>
            <option value="all">All statuses</option>
          </Select>
        </div>
        {data && <p className="text-caption text-text-secondary" aria-live="polite">{data.total} {data.total === 1 ? "ingredient" : "ingredients"}</p>}
      </div>
      <IngredientTable title="Ingredients" columns={["Ingredient", "Base unit", "Category", "Cost per unit", "Status"]}
        empty={query.error ? undefined : queryState ?? (!data?.items.length ? "No ingredients found" : undefined)}
        footer={data && data.total > PAGE_SIZE && <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} label="ingredients" onPageChange={setPage} />}>
        {query.error ? (
          <tr><td colSpan={5}>
            <InventoryEmptyState title={queryState!} description={query.error.message} icon="alert"
              actionLabel="Retry" onAction={() => { void query.refetch(); }} />
          </td></tr>
        ) : data?.items.map(item => (
          <tr key={item.id} className="hover:bg-background-subtle">
            <td>
              <Link className="text-label hover:text-primary hover:underline" href={`/inventory/ingredients/${item.id}`}>{item.name}</Link>
              <p className="text-caption text-text-muted">{item.sku}</p>
            </td>
            <td>{stockUnitLabel(item.unit)}</td>
            <td>{item.category ?? "—"}</td>
            <td className="tnum">{formatIngredientCost(item.cost_paise)} <span className="text-caption text-text-muted">/ {stockUnitLabel(item.unit)}</span></td>
            <td><Badge variant={item.is_active ? "success" : "outline"}>{item.is_active ? "Active" : "Archived"}</Badge></td>
          </tr>
        ))}
      </IngredientTable>
    </div>
  );
}
