import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, nextPayday } from "./dates";

describe("formatDate", () => {
  it("formats in Lagos time", () => {
    expect(formatDate("2025-11-21T11:00:00Z")).toBe("Nov 21, 2025");
  });

  it("uses the Lagos date when UTC is still the previous day", () => {
    // 23:30 UTC on 20 November is 00:30 on 21 November in Lagos.
    expect(formatDate(new Date("2025-11-20T23:30:00Z"))).toBe("Nov 21, 2025");
  });

  it("throws on an invalid date", () => {
    expect(() => formatDate("not a date")).toThrow(RangeError);
  });
});

describe("formatDateTime", () => {
  it.each([
    ["2025-11-21T11:00:00Z", "Nov 21, 2025 | 12:00PM"],
    ["2025-11-21T23:05:00Z", "Nov 22, 2025 | 12:05AM"],
    ["2026-02-28T08:30:00Z", "Feb 28, 2026 | 9:30AM"],
  ])("formats %s as %s", (input, expected) => {
    expect(formatDateTime(input)).toBe(expected);
  });
});

/** Builds noon Lagos time on the given calendar date. */
function lagosNoon(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00+01:00`);
}

describe("nextPayday", () => {
  it("returns this month's payday when it has not passed", () => {
    expect(nextPayday(25, lagosNoon("2025-11-10"))).toBe("2025-11-25");
  });

  it("returns today when today is payday", () => {
    expect(nextPayday(25, lagosNoon("2025-11-25"))).toBe("2025-11-25");
  });

  it("returns next month's payday once this month's has passed", () => {
    expect(nextPayday(25, lagosNoon("2025-11-26"))).toBe("2025-12-25");
  });

  it("rolls over into January of the next year", () => {
    expect(nextPayday(15, lagosNoon("2025-12-20"))).toBe("2026-01-15");
  });

  it("clamps a payday of 31 to 28 February in a common year", () => {
    expect(nextPayday(31, lagosNoon("2026-02-01"))).toBe("2026-02-28");
  });

  it("clamps a payday of 31 to 29 February in a leap year", () => {
    expect(nextPayday(31, lagosNoon("2028-02-01"))).toBe("2028-02-29");
  });

  it("clamps a payday of 30 in February of a leap year", () => {
    expect(nextPayday(30, lagosNoon("2024-02-10"))).toBe("2024-02-29");
  });

  it("clamps to a 30-day month", () => {
    expect(nextPayday(31, lagosNoon("2025-04-02"))).toBe("2025-04-30");
  });

  it("clamps next month's payday when this month's has passed", () => {
    // 30 January has passed, and February has no 30th.
    expect(nextPayday(30, lagosNoon("2026-01-31"))).toBe("2026-02-28");
  });

  it("returns the full payday again after a short month", () => {
    expect(nextPayday(31, lagosNoon("2026-03-01"))).toBe("2026-03-31");
  });

  it("decides the day in Lagos time, not UTC", () => {
    // 23:30 UTC on 24 November is already 25 November, payday, in Lagos.
    expect(nextPayday(24, new Date("2025-11-24T23:30:00Z"))).toBe("2025-12-24");
  });

  it.each([0, 32, 1.5, Number.NaN])("rejects a payday of %s", (paydayDay) => {
    expect(() => nextPayday(paydayDay, lagosNoon("2025-11-10"))).toThrow(RangeError);
  });
});
