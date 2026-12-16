export type CsvCell = string | number | null | undefined;

/** Spreadsheets run a cell that starts with one of these as a formula, so a leading ' makes it text. */
const FORMULA = /^[=+\-@\t\r]/;

export function toCsv(rows: CsvCell[][]): string {
  const cell = (value: CsvCell) => {
    const text = String(value ?? "");
    return `"${(FORMULA.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
  };
  return rows.map((row) => row.map(cell).join(",")).join("\n");
}

export function downloadCsv(filename: string, rows: CsvCell[][]) {
  // The mark at the start lets Excel read ₹ and other non-English characters
  const url = URL.createObjectURL(new Blob(["﻿", toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
