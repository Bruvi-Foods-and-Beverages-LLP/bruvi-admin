import type { ReactNode } from "react";

export const TRANSFER_NUMBER = "font-display text-[14px] leading-[20px] font-extrabold [font-variation-settings:'wdth'_112,'wght'_800] tnum";

export function TransferTable({
  columns,
  children,
}: {
  columns: { label: string; width?: number }[];
  children: ReactNode;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[620px] table-fixed border-separate border-spacing-0 text-[14px] leading-[20px] [&_tbody_td]:h-[56px] [&_tbody_td]:border-b [&_tbody_td]:border-border [&_tbody_td]:px-[6px] [&_tbody_td:first-child]:pl-[20px] [&_tbody_td:last-child]:pr-[20px]">
        <colgroup>
          {columns.map(({ label, width }) => <col key={label} style={{ width }} />)}
        </colgroup>
        <thead className="bg-background-subtle text-[12px] leading-[16px] font-bold uppercase text-text-secondary">
          <tr className="[&>th]:h-[36px] [&>th]:border-y [&>th]:border-border [&>th]:px-[6px] [&>th]:text-right [&>th:first-child]:pl-[20px] [&>th:first-child]:text-left [&>th:last-child]:pr-[20px]">
            {columns.map(({ label }) => <th key={label} scope="col">{label}</th>)}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function TransferLineLabel({ name, detail }: { name: string; detail: string }) {
  return (
    <>
      <p className="truncate text-[14px] leading-[20px] font-bold text-text" title={name}>{name}</p>
      <p className="truncate text-[12px] leading-[16px] font-medium text-text-secondary" title={detail}>{detail}</p>
    </>
  );
}
