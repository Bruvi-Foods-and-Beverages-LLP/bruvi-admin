"use client";

import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAppDispatch } from "@/store";
import {
  setFilterSearch,
  setFilterTab,
  setFilterCategory,
  setFilterStation,
  setFilterOwner,
  resetFilters,
} from "@/store/slices/recipes-slice";
import { useRecipeListFromStore } from "./use-recipe-list";
import styles from "./recipes-filter-bar.module.css";

export function RecipesFilterBar() {
  const dispatch = useAppDispatch();
  const {
    filters,
    hasData,
    data: { metrics, categories, stations, owners },
  } = useRecipeListFromStore();
  const count = (value: number) => (hasData ? value : "—");
  const selects = [
    { name: "Category", width: styles.category, value: filters.category, options: categories, set: setFilterCategory },
    { name: "Station", width: styles.station, value: filters.station, options: stations, set: setFilterStation },
    { name: "Owner", width: styles.owner, value: filters.owner, options: owners, set: setFilterOwner },
  ];

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      <div className={`relative ${styles.search}`}>
        <BruviIcon name="search" size={16} className="pointer-events-none absolute left-3.5 top-2.5 text-text-muted" />
        <Input
          type="search"
          aria-label="Search recipes, SKUs, ingredients"
          value={filters.search}
          onChange={(event) => dispatch(setFilterSearch(event.target.value))}
          placeholder="Search recipes, SKUs, ingredients"
          className="h-9 rounded-[12px] border border-border-strong bg-background-subtle pl-9 pr-3 text-body-s placeholder:text-text-muted"
        />
      </div>

      {([
        { key: "ALL", label: "All", total: metrics.totalCount },
        { key: "DRAFTS", label: "Drafts", total: metrics.draftsCount },
      ] as const).map(({ key, label, total }) => (
        <Button
          key={key}
          type="button"
          size="compact"
          variant={filters.tab === key ? "default" : "workspace"}
          aria-pressed={filters.tab === key}
          className={`rounded-[18px] px-3 shadow-none ${filters.tab === key ? "" : "border border-border text-label-semi"}`}
          onClick={() => dispatch(setFilterTab(key))}
        >
          {label} · {count(total)}
        </Button>
      ))}

      {selects.map(({ name, width, value, options, set }) => (
        <Select
          key={name}
          aria-label={name}
          value={value}
          onChange={(event) => dispatch(set(event.target.value))}
          containerClassName={width}
          className="truncate border-border-strong pl-3 pr-8 text-label-semi"
        >
          <option value="ALL">{name}: All</option>
          {value !== "ALL" && !options.includes(value) && (
            <option value={value}>{name}: {value}</option>
          )}
          {options.map((option) => (
            <option key={option} value={option}>{name}: {option}</option>
          ))}
        </Select>
      ))}

      <Button
        type="button"
        variant="link"
        size="compact"
        className="h-auto px-2 no-underline hover:underline"
        onClick={() => dispatch(resetFilters())}
      >
        Clear
      </Button>

      <div className="ml-auto text-caption whitespace-nowrap text-text-secondary">
        {hasData
          ? `Avg margin ${metrics.avgMargin.toFixed(1)}% · target ${metrics.targetMargin.toFixed(0)}%`
          : "Avg margin — · target —"}
      </div>
    </div>
  );
}
