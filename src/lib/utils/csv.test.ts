import { expect, it } from "vitest";
import { toCsv } from "./csv";

it("quotes cells and stops spreadsheets from running them as formulas", () => {
  expect(toCsv([["Name", "Sent"], ['=HYPERLINK("http://evil")', 12], ["+1", "-2"], ["@x", "Matcha, iced"], ["\t=1", null]])).toBe(
    [
      '"Name","Sent"',
      `"'=HYPERLINK(""http://evil"")","12"`,
      `"'+1","'-2"`,
      `"'@x","Matcha, iced"`,
      `"'\t=1",""`,
    ].join("\n"),
  );
});
