import { z } from "zod";
import { percentToHundredths } from "./allocation";
import type { ExistingRule } from "./form";

/*
 * Sampled from the sandbox on 2026-12-11 after creating one 10% wallet rule:
 * GET /split-rules, GET /split-rules/{id}, POST /split-rules (which returns
 * `{ rule, onboarding }`) and GET /split-rules/summary. Amounts are kobo. A
 * fixed rule's `value` is kobo and a percentage rule's is percent of salary.
 * Status and destination type use the spec's enums; only "active" and
 * "wallet" have been seen in a response so far.
 */

export const splitRuleSchema = z.object({
  id: z.string(),
  name: z.string(),
  priority: z.number(),
  status: z.enum(["active", "paused"]),
  destinationType: z.enum(["wallet", "beneficiary"]),
  destination: z.object({
    type: z.string(),
    id: z.string(),
    name: z.string(),
    label: z.string(),
    color: z.string().nullable(),
    paused: z.boolean(),
  }),
  method: z.enum(["fixed", "percentage"]),
  value: z.number(),
  /** Such as "10%" or "₦30,000", formatted by the API. */
  displayValue: z.string(),
  /** What the rule takes from the monthly salary, in kobo. */
  plannedAmount: z.number(),
  allocatedThisMonth: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type SplitRule = z.infer<typeof splitRuleSchema>;

export const splitRuleListSchema = z.object({
  data: z.array(splitRuleSchema),
  pagination: z.object({
    total: z.number(),
    page: z.number(),
    limit: z.number(),
    pages: z.number(),
  }),
});

export type SplitRuleList = z.infer<typeof splitRuleListSchema>;

export const createSplitRuleResponseSchema = z.object({ rule: splitRuleSchema });

/** One rule's share of the allocation bar. */
export const allocationSegmentSchema = z.object({
  ruleId: z.string(),
  name: z.string(),
  destinationName: z.string(),
  destinationType: z.string(),
  color: z.string().nullable(),
  amount: z.number(),
  percent: z.number(),
});

export const splitRulesSummarySchema = z.object({
  baselineSalary: z.number().nullable(),
  totalAllocated: z.number(),
  allocatedPercent: z.number(),
  remainder: z.number(),
  remainderPercent: z.number(),
  overAllocated: z.boolean(),
  activeRules: z.number(),
  toWallets: z.number(),
  toBeneficiaries: z.number(),
  segments: z.array(allocationSegmentSchema),
});

export type SplitRulesSummary = z.infer<typeof splitRulesSummarySchema>;

/** A rule in the units the allocation maths and the form work in. */
export function toExistingRule(rule: SplitRule): ExistingRule & { priority: number } {
  return {
    id: rule.id,
    name: rule.name,
    priority: rule.priority,
    status: rule.status,
    method: rule.method,
    amount: rule.method === "percentage" ? percentToHundredths(rule.value) : rule.value,
    destinationType: rule.destinationType,
    destinationId: rule.destination.id,
  };
}
