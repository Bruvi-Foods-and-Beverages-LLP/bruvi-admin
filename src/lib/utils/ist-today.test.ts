import { expect, it } from "vitest";
import { istToday } from "./ist-today";

it("is already the next day in India in the evening UTC", () => {
  expect(istToday(new Date("2028-02-28T19:00:00Z"))).toEqual({
    year: 2028, month: 2, day: 29, daysInMonth: 29, monthYear: "February 2028", short: "Tue 29 Feb", long: "Tuesday, 29 February",
  });
});
