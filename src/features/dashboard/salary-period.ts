import type { Income } from "@/features/kyc/types";
import { toLagosDateString } from "@/lib/dates";
import type { CashFlow } from "./schemas";

export type CashFlowRange = "3m" | "6m" | "9m";

export const CASH_FLOW_RANGES: readonly { value: CashFlowRange; label: string; months: number }[] = [
  { value: "3m", label: "Last 3 months", months: 3 },
  { value: "6m", label: "Last 6 months", months: 6 },
  { value: "9m", label: "Last 9 months", months: 9 },
];

export const DEFAULT_CASH_FLOW_RANGE: CashFlowRange = "9m";

export function parseCashFlowRange(value: string | null): CashFlowRange {
  return CASH_FLOW_RANGES.some((range) => range.value === value) ? (value as CashFlowRange) : DEFAULT_CASH_FLOW_RANGE;
}

/**
 * The from/to dates for a range of whole months ending this month, in Lagos
 * time. Nine months matches the API's default window.
 */
export function cashFlowDates(range: CashFlowRange, now: Date): { from: string; to: string } {
  const months = CASH_FLOW_RANGES.find((r) => r.value === range)?.months ?? 9;
  const today = toLagosDateString(now);
  const [year, month] = today.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1 - (months - 1), 1));
  const from = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, "0")}-01`;
  return { from, to: today };
}

export type SalaryReceipt =
  /** Salary arrived this month. */
  | { kind: "received"; amount: number }
  /** An income is set up but nothing has arrived this month yet. */
  | { kind: "expected"; expectedOn: string }
  /** No income saved, so there is nothing to expect. */
  | { kind: "no_income" };

/**
 * Whether this month's salary has arrived, from the cash-flow bucket for the
 * current Lagos month. The expected date is the API's `nextPayday` and is
 * always presented as expected, never as confirmed.
 */
export function salaryReceipt(income: Income | null, cashFlow: CashFlow, now: Date): SalaryReceipt {
  const currentPeriod = toLagosDateString(now).slice(0, 7);
  const received = cashFlow.buckets.find((bucket) => bucket.period === currentPeriod)?.inflow ?? 0;
  if (received > 0) {
    return { kind: "received", amount: received };
  }
  return income ? { kind: "expected", expectedOn: income.nextPayday } : { kind: "no_income" };
}

/** "28 Nov" style labels for daily buckets, "Nov 26" for monthly ones, as in the chart design. */
export function bucketLabel(period: string): string {
  const [year, month, day] = period.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day || 1, 12));
  const monthName = date.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  return day ? `${day} ${monthName}` : `${monthName} ${String(year).slice(2)}`;
}
