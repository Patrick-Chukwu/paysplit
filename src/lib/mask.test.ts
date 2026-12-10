import { describe, expect, it } from "vitest";
import { maskAccountNumber } from "./mask";

describe("maskAccountNumber", () => {
  it.each([
    ["0123456789", "******6789"],
    [" 0123456789 ", "******6789"],
    ["12345", "*2345"],
    ["1234", "1234"],
    ["", ""],
  ])("masks %j as %j", (input, expected) => {
    expect(maskAccountNumber(input)).toBe(expected);
  });
});
