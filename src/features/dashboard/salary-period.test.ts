import { describe, expect, it } from "vitest";
import { apiIncome, cashFlow } from "@/test/fixtures/dashboard";
import { bucketLabel, cashFlowDates, parseCashFlowRange, salaryReceipt } from "./salary-period";

const DEC_10 = new Date("2026-12-10T12:00:00+01:00");

describe("cashFlowDates", () => {
  it("covers whole months ending today, in Lagos time", () => {
    expect(cashFlowDates("9m", DEC_10)).toEqual({ from: "2026-04-01", to: "2026-12-10" });
    expect(cashFlowDates("3m", DEC_10)).toEqual({ from: "2026-10-01", to: "2026-12-10" });
  });

  it("crosses into the previous year", () => {
    expect(cashFlowDates("6m", new Date("2027-02-15T12:00:00+01:00"))).toEqual({ from: "2026-09-01", to: "2027-02-15" });
  });

  it("uses the Lagos date just after midnight there", () => {
    // 23:30 UTC on 31 December is already 1 January in Lagos.
    expect(cashFlowDates("3m", new Date("2026-12-31T23:30:00Z"))).toEqual({ from: "2026-11-01", to: "2027-01-01" });
  });
});

describe("parseCashFlowRange", () => {
  it("accepts known ranges and falls back to nine months", () => {
    expect(parseCashFlowRange("3m")).toBe("3m");
    expect(parseCashFlowRange("12m")).toBe("9m");
    expect(parseCashFlowRange(null)).toBe("9m");
  });
});

describe("salaryReceipt", () => {
  it("reports salary received this month", () => {
    const flow = cashFlow([{ period: "2026-11", inflow: 85000000 }, { period: "2026-12", inflow: 85000000 }]);
    expect(salaryReceipt(apiIncome, flow, DEC_10)).toEqual({ kind: "received", amount: 85000000 });
  });

  it("reports salary as expected, not received, when nothing arrived this month", () => {
    const flow = cashFlow([{ period: "2026-11", inflow: 85000000 }, { period: "2026-12" }]);
    expect(salaryReceipt(apiIncome, flow, DEC_10)).toEqual({ kind: "expected", expectedOn: "2026-12-28" });
  });

  it("has nothing to expect without an income", () => {
    expect(salaryReceipt(null, cashFlow([{ period: "2026-12" }]), DEC_10)).toEqual({ kind: "no_income" });
  });

  it("treats a missing current-month bucket as nothing received", () => {
    expect(salaryReceipt(apiIncome, cashFlow([{ period: "2026-11", inflow: 1 }]), DEC_10).kind).toBe("expected");
  });
});

describe("bucketLabel", () => {
  it("labels monthly and daily buckets as the design does", () => {
    expect(bucketLabel("2026-06")).toBe("Jun 26");
    expect(bucketLabel("2026-11-28")).toBe("28 Nov");
  });
});
