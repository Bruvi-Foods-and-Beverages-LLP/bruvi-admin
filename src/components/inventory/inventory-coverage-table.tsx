"use client";

import { useId } from "react";
import Link from "next/link";
import { BruviIcon } from "@/components/icons";
import { Card } from "@/components/ui/card";
import type { InventoryCoverageCell, InventoryOverview } from "@/lib/inventory/dashboard-types";
import { stockUnitLabel } from "@/lib/inventory/stock-units";
import { cn } from "@/lib/utils/cn";
import { InventoryEmptyState } from "./inventory-query-state";

export const COVERAGE_COLUMN_LIMIT = 6;

const legend = [
  { label: "Out", color: "bg-error" },
  { label: "Low <1.2 d", color: "bg-warning" },
  { label: "Watch <2 d", color: "bg-warning-surface" },
  { label: "OK", color: "bg-success-surface" },
];

const quantityFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 6 });

function CoverageCell({ cell, unit, href }: { cell: InventoryCoverageCell; unit: string; href: string }) {
  const { days, onHand, out } = cell;
  const label = out ? "Out" : days == null ? "N/A" : `${days.toFixed(1)} d`;
  const reason = !out && days == null
    ? onHand == null ? "No stock balance recorded" : "No usage recorded in the last 7 days"
    : null;
  const quantity = onHand == null ? null : `On hand: ${quantityFormat.format(onHand)} ${stockUnitLabel(unit)}`;
  const detail = [reason, quantity].filter(Boolean).join(" · ");
  const tone = out ? "bg-error text-white"
    : days == null ? "bg-background-subtle text-text-secondary"
      : days < 1.2 ? "bg-warning text-white"
        : days < 2 ? "bg-warning-surface text-text" : "bg-success-surface text-success";

  return (
    <Link
      href={href}
      title={detail || undefined}
      className={cn("flex h-[24px] items-center justify-center whitespace-nowrap rounded-[4px] px-0.5 text-caption-bold tnum focus-visible:outline-2 focus-visible:outline-focus", tone)}
    >
      {label}
    </Link>
  );
}

function CoverageGrid({ columns, matrix, labelId }: Pick<InventoryOverview, "columns" | "matrix"> & { labelId: string }) {
  const rows = matrix.map((row) => {
    const cells = row.cells.slice(0, columns.length);
    const out = cells.filter((cell) => cell.out).length;
    const low = cells.filter((cell) => !cell.out && cell.days != null && cell.days < 1.2).length;
    const watch = cells.filter((cell) => cell.days != null && cell.days >= 1.2 && cell.days < 2).length;
    return { ...row, cells, out, low, watch };
  }).sort((a, b) => b.out - a.out || b.low - a.low || b.watch - a.watch);

  return (
    <table aria-labelledby={labelId} className="w-full table-fixed border-separate border-spacing-0">
      <colgroup>
        <col className="w-[24%]" />
        {columns.map((column, index) => (
          <col key={column.id} className={index === columns.length - 1 ? "w-[14%]" : undefined} />
        ))}
      </colgroup>
      <thead className="bg-background-subtle text-caption-bold uppercase text-text-secondary">
        <tr>
          <th scope="col" className="h-[36px] border-y border-border pl-2 pr-1 text-left sm:pl-[20px] sm:pr-[8px]">Store</th>
          {columns.map((column) => (
            <th key={column.id} scope="col" className="h-[36px] border-y border-border pr-1 text-center last:pr-2 sm:pr-[8px] sm:last:pr-[20px]">
              <span className="block truncate" title={column.name}>{column.name}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="hover:bg-background-subtle">
            <th scope="row" className="h-[36px] border-b border-border pl-2 pr-1 text-left text-label text-text sm:pl-[20px] sm:pr-[8px]">
              <Link
                href={`/inventory/store-stock?store=${row.id}`}
                title={row.name}
                className="block truncate hover:text-primary hover:underline"
              >
                {row.name}
              </Link>
            </th>
            {row.cells.map((cell, index) => (
              <td key={cell.id} className="h-[36px] border-b border-border pr-1 last:pr-2 sm:pr-[8px] sm:last:pr-[20px]">
                <CoverageCell
                  href={`/inventory/ingredients/${cell.id}?store=${row.id}`}
                  cell={cell}
                  unit={columns[index].unit}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function InventoryCoverageTable({ data, storeStockHref, storeCountLabel }: {
  data: Pick<InventoryOverview, "columns" | "matrix" | "hasUsage">;
  storeStockHref: string;
  storeCountLabel: string;
}) {
  const headingId = useId();
  const columns = data.columns.slice(0, COVERAGE_COLUMN_LIMIT);
  return (
    <Card className="flex min-w-0 flex-col overflow-hidden rounded-[16px] shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-x-[12px] gap-y-[8px] px-[20px] py-[16px]">
        <div>
          <h2 id={headingId} className="font-sans text-[18px] leading-[26px] font-extrabold tracking-[-0.0028em] text-text">
            Days of cover · key ingredients
          </h2>
          <p className="text-caption text-text-secondary">
            {data.hasUsage
              ? "At current usage · sorted by risk"
              : "No recorded usage in the last 7 days"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[12px] text-caption text-text-secondary">
          {legend.map(({ label, color }) => (
            <span key={label} className="inline-flex items-center gap-[4px]">
              <span className={cn("size-[12px] rounded-[4px]", color)} />
              {label}
            </span>
          ))}
        </div>
      </div>

      {data.matrix.length > 0 && columns.length > 0 ? (
        <CoverageGrid matrix={data.matrix} columns={columns} labelId={headingId} />
      ) : (
        <>
          <div className="flex h-[36px] items-center justify-between border-y border-border bg-background-subtle px-[20px] text-[11px] font-bold uppercase tracking-wider text-text-muted">
            <span>Store</span>
            <span>Ingredients</span>
          </div>
          <InventoryEmptyState
            title="No ingredient balances available"
            description="Stock balances for the selected stores will appear here."
            actionLabel="Go to store stock"
            actionHref={storeStockHref}
          />
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 px-[20px] py-[12px]">
        <span className="text-caption text-text-secondary">
          {storeCountLabel}
        </span>
        <Link href={storeStockHref} className="inline-flex items-center gap-[4px] text-label text-primary hover:text-primary-pressed">
          Store stock
          <BruviIcon name="arrow-right" size={14} />
        </Link>
      </div>
    </Card>
  );
}
