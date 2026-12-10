import { describe, expect, it } from "vitest";
import {
  checkAllocation,
  compareRules,
  hundredthsToPercent,
  parseFixedAmount,
  parsePercentage,
  percentToHundredths,
  projectedTotalKobo,
  ruleAmountKobo,
  summarizeAllocation,
  type AllocationRule,
} from "./allocation";

const INCOME = 85_000_000; // ₦850,000

function fixed(id: string, kobo: number, status: AllocationRule["status"] = "active"): AllocationRule {
  return { id, method: "fixed", amount: kobo, status };
}

function percent(id: string, hundredths: number, status: AllocationRule["status"] = "active"): AllocationRule {
  return { id, method: "percentage", amount: hundredths, status };
}

describe("parsePercentage", () => {
  it.each([
    ["15", 1500],
    ["12.5", 1250],
    ["12.50", 1250],
    ["0.01", 1],
    ["100", 10000],
    ["99.99", 9999],
    [" 20% ", 2000],
    [".5", 50],
  ])("parses %j as %i hundredths", (input, hundredths) => {
    expect(parsePercentage(input)).toEqual({ ok: true, amount: hundredths });
  });

  it.each([
    ["", "Enter a percentage."],
    ["0", "Enter a percentage from 0.01 to 100."],
    ["0.00", "Enter a percentage from 0.01 to 100."],
    ["100.01", "Enter a percentage from 0.01 to 100."],
    ["250", "Enter a percentage from 0.01 to 100."],
    ["12.345", "Use at most 2 decimal places."],
    ["-5", "Enter a percentage, like 15 or 12.5."],
    ["abc", "Enter a percentage, like 15 or 12.5."],
    [".", "Enter a percentage, like 15 or 12.5."],
  ])("rejects %j", (input, message) => {
    expect(parsePercentage(input)).toEqual({ ok: false, message });
  });
});

describe("parseFixedAmount", () => {
  it("parses naira into kobo without floats", () => {
    expect(parseFixedAmount("30,000")).toEqual({ ok: true, amount: 3_000_000 });
    expect(parseFixedAmount("0.29")).toEqual({ ok: true, amount: 29 });
  });

  it.each([
    ["", "Enter an amount."],
    ["0", "The amount must be more than ₦0."],
    ["-100", "The amount must be more than ₦0."],
    ["1.999", "Use at most 2 decimal places."],
    ["ten", "Enter an amount in naira, like 30,000."],
  ])("rejects %j", (input, message) => {
    expect(parseFixedAmount(input)).toEqual({ ok: false, message });
  });
});

describe("percentToHundredths", () => {
  it("removes float noise from API values", () => {
    expect(percentToHundredths(12.5)).toBe(1250);
    expect(percentToHundredths(0.29)).toBe(29);
    expect(percentToHundredths(33.33)).toBe(3333);
    expect(hundredthsToPercent(1250)).toBe(12.5);
  });
});

describe("ruleAmountKobo", () => {
  it("uses the value as is for fixed rules", () => {
    expect(ruleAmountKobo(fixed("a", 5_000_000), INCOME)).toBe(5_000_000);
  });

  it("works out percentages against the income", () => {
    expect(ruleAmountKobo(percent("a", 1500), INCOME)).toBe(12_750_000); // 15% of ₦850,000
    expect(ruleAmountKobo(percent("a", 10000), INCOME)).toBe(INCOME);
  });

  it("rounds percentages down to whole kobo", () => {
    // 33.33% of ₦1,000.01 (100001 kobo) is 33330.3333 kobo.
    expect(ruleAmountKobo(percent("a", 3333), 100_001)).toBe(33_330);
    // 0.01% of 99 kobo is 0.0099 kobo.
    expect(ruleAmountKobo(percent("a", 1), 99)).toBe(0);
  });

  it("stays exact for very large incomes", () => {
    expect(ruleAmountKobo(percent("a", 3333), 9_007_199_254_740_991)).toBe(3_002_099_511_605_172);
  });
});

describe("projectedTotalKobo", () => {
  const rules = [fixed("rent", 30_000_000), percent("savings", 1000), percent("paused", 5000, "paused")];

  it("adds active rules only", () => {
    expect(projectedTotalKobo(rules, INCOME)).toBe(30_000_000 + 8_500_000);
  });

  it("leaves out the rule being edited", () => {
    expect(projectedTotalKobo(rules, INCOME, "rent")).toBe(8_500_000);
  });
});

describe("checkAllocation", () => {
  const rules = [fixed("rent", 30_000_000), percent("savings", 2000)]; // ₦300,000 + ₦170,000

  it("returns what remains after a rule that fits", () => {
    expect(checkAllocation({ method: "fixed", amount: 10_000_000, status: "active" }, rules, INCOME)).toEqual({
      ok: true,
      ruleAmount: 10_000_000,
      remaining: INCOME - 30_000_000 - 17_000_000 - 10_000_000,
    });
  });

  it("allows a rule that uses the income exactly", () => {
    const check = checkAllocation({ method: "fixed", amount: 38_000_000, status: "active" }, rules, INCOME);
    expect(check).toEqual({ ok: true, ruleAmount: 38_000_000, remaining: 0 });
  });

  it("reports the exact overage of a fixed rule", () => {
    const check = checkAllocation({ method: "fixed", amount: 38_000_001, status: "active" }, rules, INCOME);
    expect(check).toEqual({ ok: false, ruleAmount: 38_000_001, overage: 1 });
  });

  it("reports the exact overage across mixed fixed and percentage rules", () => {
    // 50% of ₦850,000 is ₦425,000; with ₦470,000 already allocated that is ₦45,000 too much.
    const check = checkAllocation({ method: "percentage", amount: 5000, status: "active" }, rules, INCOME);
    expect(check).toEqual({ ok: false, ruleAmount: 42_500_000, overage: 4_500_000 });
  });

  it("counts percentages rounded down when checking the total", () => {
    const income = 100_001;
    const existing = [percent("a", 3333), percent("b", 3333)]; // 33330 + 33330 kobo
    const check = checkAllocation({ method: "percentage", amount: 3334, status: "active" }, existing, income);
    // 33.34% of 100001 is 33340.33, rounded down to 33340. The three rules take 100000 kobo, leaving 1.
    expect(check).toEqual({ ok: true, ruleAmount: 33_340, remaining: 1 });
  });

  it("excludes the rule being edited from the total", () => {
    // Raising rent from ₦300,000 to ₦680,000 leaves exactly ₦0 with savings at ₦170,000.
    const check = checkAllocation({ method: "fixed", amount: 68_000_000, status: "active" }, rules, INCOME, "rent");
    expect(check).toEqual({ ok: true, ruleAmount: 68_000_000, remaining: 0 });
  });

  it("would wrongly count the rule twice without excluding it", () => {
    const check = checkAllocation({ method: "fixed", amount: 68_000_000, status: "active" }, rules, INCOME);
    expect(check.ok).toBe(false);
  });

  it("lets an edited percentage rule change method and still exclude its old amount", () => {
    const check = checkAllocation({ method: "fixed", amount: 55_000_000, status: "active" }, rules, INCOME, "savings");
    expect(check).toEqual({ ok: true, ruleAmount: 55_000_000, remaining: 0 });
  });

  it("always fits a rule saved as paused, showing what remains without it", () => {
    const check = checkAllocation({ method: "percentage", amount: 9000, status: "paused" }, rules, INCOME);
    expect(check).toEqual({ ok: true, ruleAmount: 76_500_000, remaining: INCOME - 47_000_000 });
  });

  it("ignores paused rules already saved", () => {
    const withPaused = [...rules, fixed("old", 80_000_000, "paused")];
    expect(checkAllocation({ method: "fixed", amount: 1, status: "active" }, withPaused, INCOME).ok).toBe(true);
  });

  it("rejects any active rule when there is no income to split", () => {
    expect(checkAllocation({ method: "fixed", amount: 1, status: "active" }, [], 0)).toEqual({ ok: false, ruleAmount: 1, overage: 1 });
    expect(checkAllocation({ method: "percentage", amount: 1000, status: "active" }, [], 0)).toEqual({ ok: true, ruleAmount: 0, remaining: 0 });
  });
});

describe("summarizeAllocation", () => {
  it("splits active rules into fixed and percentage totals", () => {
    const summary = summarizeAllocation([fixed("a", 30_000_000), percent("b", 1000), percent("c", 500), fixed("d", 1, "paused")], INCOME);
    expect(summary).toEqual({ income: INCOME, totalFixed: 30_000_000, totalPercentage: 12_750_000, remaining: 42_250_000, overage: 0 });
  });

  it("reports an existing over-allocation instead of a negative remainder", () => {
    const summary = summarizeAllocation([fixed("a", 90_000_000)], INCOME);
    expect(summary).toMatchObject({ remaining: 0, overage: 5_000_000 });
  });
});

describe("compareRules", () => {
  it("orders by priority, then by creation date", () => {
    const rules = [
      { id: "late", priority: 10, createdAt: "2026-12-02T00:00:00Z" },
      { id: "first", priority: 1, createdAt: "2026-12-05T00:00:00Z" },
      { id: "early", priority: 10, createdAt: "2026-12-01T00:00:00Z" },
    ];
    expect([...rules].sort(compareRules).map((rule) => rule.id)).toEqual(["first", "early", "late"]);
  });
});
