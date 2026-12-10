import { parseNairaToKobo } from "@/lib/money";

/*
 * Allocation maths for split rules. All money is integer kobo. Percentages
 * are held as hundredths of a percent (12.5% = 1250) so that every step is
 * integer or BigInt arithmetic, never a float multiplication.
 *
 * Units follow the API: a fixed rule's value is kobo, and a percentage
 * rule's value is percent of the monthly salary with up to 2 decimals.
 */

export type RuleMethod = "fixed" | "percentage";
export type RuleStatus = "active" | "paused";

/** The parts of a rule that allocation needs, whatever the API calls the rest. */
export type AllocationRule = {
  id: string;
  method: RuleMethod;
  /** Kobo for fixed rules, hundredths of a percent for percentage rules. */
  amount: number;
  status: RuleStatus;
};

const HUNDREDTHS_PER_WHOLE = 10_000n; // 100% expressed in hundredths of a percent
const MIN_PERCENT_HUNDREDTHS = 1; // 0.01%
const MAX_PERCENT_HUNDREDTHS = 10_000; // 100%

export type ValueParseResult = { ok: true; amount: number } | { ok: false; message: string };

/**
 * Parses a percentage typed by the user, such as "12.5", into hundredths of
 * a percent. Accepts 0.01 to 100 with at most 2 decimal places.
 */
export function parsePercentage(input: string): ValueParseResult {
  const trimmed = input.trim().replace(/%$/, "").trim();
  if (trimmed === "") {
    return { ok: false, message: "Enter a percentage." };
  }
  const match = /^(\d+)?(?:\.(\d*))?$/.exec(trimmed);
  if (!match || (match[1] === undefined && !match[2])) {
    return { ok: false, message: "Enter a percentage, like 15 or 12.5." };
  }
  const fraction = match[2] ?? "";
  if (fraction.length > 2) {
    return { ok: false, message: "Use at most 2 decimal places." };
  }
  const whole = Number(match[1] ?? "0");
  const hundredths = whole * 100 + Number(fraction.padEnd(2, "0"));
  if (hundredths < MIN_PERCENT_HUNDREDTHS || hundredths > MAX_PERCENT_HUNDREDTHS) {
    return { ok: false, message: "Enter a percentage from 0.01 to 100." };
  }
  return { ok: true, amount: hundredths };
}

/** Parses a fixed amount typed in naira into a positive number of kobo. */
export function parseFixedAmount(input: string): ValueParseResult {
  const parsed = parseNairaToKobo(input);
  if (!parsed.ok) {
    const message =
      parsed.reason === "empty"
        ? "Enter an amount."
        : parsed.reason === "too-many-decimals"
          ? "Use at most 2 decimal places."
          : parsed.reason === "negative"
            ? "The amount must be more than ₦0."
            : "Enter an amount in naira, like 30,000.";
    return { ok: false, message };
  }
  if (parsed.kobo <= 0) {
    return { ok: false, message: "The amount must be more than ₦0." };
  }
  return { ok: true, amount: parsed.kobo };
}

export function parseRuleValue(method: RuleMethod, input: string): ValueParseResult {
  return method === "percentage" ? parsePercentage(input) : parseFixedAmount(input);
}

/** The API's percentage value (such as 12.5) in hundredths of a percent. Rounding removes float noise such as 12.499999. */
export function percentToHundredths(percent: number): number {
  return Math.round(percent * 100);
}

/** Hundredths of a percent back to the API's percentage value: 1250 becomes 12.5. */
export function hundredthsToPercent(hundredths: number): number {
  return hundredths / 100;
}

/**
 * How much a rule takes from the monthly income, in kobo. A percentage is
 * worked out against the income and rounded down to whole kobo.
 */
export function ruleAmountKobo(rule: Pick<AllocationRule, "method" | "amount">, incomeKobo: number): number {
  if (rule.method === "fixed") {
    return rule.amount;
  }
  return Number((BigInt(incomeKobo) * BigInt(rule.amount)) / HUNDREDTHS_PER_WHOLE);
}

/** The projected total of every active rule, leaving out `excludeId`, which is the rule being edited. */
export function projectedTotalKobo(rules: readonly AllocationRule[], incomeKobo: number, excludeId?: string): number {
  return rules
    .filter((rule) => rule.status === "active" && rule.id !== excludeId)
    .reduce((total, rule) => total + ruleAmountKobo(rule, incomeKobo), 0);
}

export type AllocationCheck =
  /** `remaining` is what is left of the income once this rule is counted. */
  | { ok: true; ruleAmount: number; remaining: number }
  /** `overage` is how far the active rules would go past the income, in kobo. */
  | { ok: false; ruleAmount: number; overage: number };

/**
 * Checks a new or edited rule against the income and the other active rules.
 * A paused candidate takes nothing, so it always fits; the remaining amount
 * shown is then what is left without it.
 */
export function checkAllocation(
  candidate: Omit<AllocationRule, "id">,
  rules: readonly AllocationRule[],
  incomeKobo: number,
  editingId?: string,
): AllocationCheck {
  const ruleAmount = ruleAmountKobo(candidate, incomeKobo);
  const others = projectedTotalKobo(rules, incomeKobo, editingId);
  const total = others + (candidate.status === "active" ? ruleAmount : 0);
  return total <= incomeKobo ? { ok: true, ruleAmount, remaining: incomeKobo - total } : { ok: false, ruleAmount, overage: total - incomeKobo };
}

export type AllocationSummary = {
  income: number;
  totalFixed: number;
  /** Percentage rules worked out against the income, in kobo. */
  totalPercentage: number;
  /** Never negative; see `overage`. */
  remaining: number;
  /** How far active rules go past the income, or 0. */
  overage: number;
};

/** The figures for the allocation bar above the rules list, counting active rules only. */
export function summarizeAllocation(rules: readonly AllocationRule[], incomeKobo: number): AllocationSummary {
  let totalFixed = 0;
  let totalPercentage = 0;
  for (const rule of rules) {
    if (rule.status !== "active") continue;
    if (rule.method === "fixed") {
      totalFixed += rule.amount;
    } else {
      totalPercentage += ruleAmountKobo(rule, incomeKobo);
    }
  }
  const allocated = totalFixed + totalPercentage;
  return {
    income: incomeKobo,
    totalFixed,
    totalPercentage,
    remaining: Math.max(0, incomeKobo - allocated),
    overage: Math.max(0, allocated - incomeKobo),
  };
}

/** The order rules run in: lower priority number first, then the older rule first. */
export function compareRules(a: { priority: number; createdAt: string }, b: { priority: number; createdAt: string }): number {
  return a.priority - b.priority || Date.parse(a.createdAt) - Date.parse(b.createdAt);
}
