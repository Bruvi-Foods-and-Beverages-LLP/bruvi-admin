import type { ReactNode } from "react";
import { TableEmptyRow } from "@/components/feedback/empty-state";
import { Card } from "@/components/ui/card";

export function IngredientTable({ columns, title, empty, children, footer }: {
  columns: readonly string[];
  title: string;
  empty?: string;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Card className="rounded-[16px] shadow-none">
      <div className="overflow-x-auto">
        <table aria-label={title} className="w-full min-w-[560px] text-left text-body-s">
          <thead className="border-y border-border bg-background-subtle text-[11px] font-bold uppercase tracking-[0.04em] text-text-secondary">
            <tr>{columns.map(column => (
              <th key={column} scope="col" className="h-[36px] px-3 first:pl-5 last:pr-5">{column}</th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-border [&_td]:px-3 [&_td]:py-[14px] [&_td:first-child]:pl-5 [&_td:last-child]:pr-5">
            {empty ? <TableEmptyRow colSpan={columns.length} title={empty} description="" /> : children}
          </tbody>
        </table>
      </div>
      {footer}
    </Card>
  );
}
