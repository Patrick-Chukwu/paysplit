import { describe, expect, it } from "vitest";
import { formatKobo, parseNairaToKobo } from "./money";

describe("formatKobo", () => {
  it.each([
    [0, "₦0"],
    [1, "₦0.01"],
    [50, "₦0.50"],
    [100, "₦1"],
    [123450, "₦1,234.50"],
    [85000000, "₦850,000"],
    [-4750000, "-₦47,500"],
    [Number.MAX_SAFE_INTEGER, "₦90,071,992,547,409.91"],
  ])("formats %i kobo as %s", (kobo, expected) => {
    expect(formatKobo(kobo)).toBe(expected);
  });

  it.each([0.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1])(
    "rejects %s because it is not a safe integer",
    (kobo) => {
      expect(() => formatKobo(kobo)).toThrow(RangeError);
    },
  );
});

describe("parseNairaToKobo", () => {
  it.each([
    ["0", 0],
    ["0.00", 0],
    ["1", 100],
    ["1.5", 150],
    ["1.05", 105],
    ["1,000.5", 100050],
    ["1,000,000", 100000000],
    ["850000", 85000000],
    ["0.29", 29],
    ["0.07", 7],
    [".5", 50],
    ["12.", 1200],
    ["  ₦1,500  ", 150000],
    ["NGN 2,500.75", 250075],
    ["90071992547409.91", Number.MAX_SAFE_INTEGER],
  ])("parses %j as %i kobo", (input, kobo) => {
    expect(parseNairaToKobo(input)).toEqual({ ok: true, kobo });
  });

  it.each([
    ["", "empty"],
    ["   ", "empty"],
    ["₦", "empty"],
    ["1.999", "too-many-decimals"],
    ["0.001", "too-many-decimals"],
    ["-1", "negative"],
    ["-0.5", "negative"],
    ["abc", "invalid"],
    ["1e3", "invalid"],
    ["1,00", "invalid"],
    ["1,0000", "invalid"],
    ["1.2.3", "invalid"],
    [".", "invalid"],
    ["+5", "invalid"],
    ["90071992547409.92", "too-large"],
  ])("rejects %j as %s", (input, reason) => {
    expect(parseNairaToKobo(input)).toEqual({ ok: false, reason });
  });
});
