import { describe, expect, it } from "vitest";
import { formatCompactStockValue } from "./formatters";

describe("formatCompactStockValue", () => {
  it.each([
    [0, "₹0"],
    [999.5, "₹999.5"],
    [999.999, "₹999.99"],
    [1_000, "₹1K"],
    [60_500, "₹60.5K"],
    [99_999, "₹99.99K"],
    [100_000, "₹1L"],
    [657_496.62, "₹6.57L"],
    [9_999_999, "₹99.99L"],
    [10_000_000, "₹1Cr"],
    [20_000_000, "₹2Cr"],
    [23_456_789, "₹2.34Cr"],
  ])("formats ₹%s as %s", (value, label) => {
    expect(formatCompactStockValue(value)).toBe(label);
  });
});
