import { z } from "zod";
import { formatKobo } from "@/lib/money";
import { checkAllocation, hundredthsToPercent, parseRuleValue, type AllocationRule, type RuleMethod, type RuleStatus } from "./allocation";

/** A rule as the form needs to see it: its allocation plus what it pays and what it is called. */
export type ExistingRule = AllocationRule & {
  name: string;
  destinationType: "wallet" | "beneficiary";
  destinationId: string;
};

export type DestinationOption = { id: string; name: string; detail?: string };

export type SplitRuleFormValues = {
  name: string;
  destinationType: "wallet" | "beneficiary";
  destinationId: string;
  method: RuleMethod;
  value: string;
  priority: string;
};

/** The body for POST /split-rules and PATCH /split-rules/{id}, from CreateSplitRuleDto. */
export type SplitRulePayload = {
  name: string;
  priority: number;
  destinationType: "wallet" | "beneficiary";
  walletId?: string;
  beneficiaryId?: string;
  method: RuleMethod;
  /** Kobo for fixed rules; percent with up to 2 decimals for percentage rules. */
  value: number;
  status: RuleStatus;
};

/** The existing rule, other than the one being edited, that already pays this destination. */
export function ruleForDestination(rules: readonly ExistingRule[], destinationId: string, editingId?: string): ExistingRule | undefined {
  return rules.find((rule) => rule.destinationId === destinationId && rule.id !== editingId);
}

/** The over-allocation message, with the exact amount, shared by the form and the API error. */
export function overageMessage(overage: number, incomeKobo: number): string {
  return `This would allocate ${formatKobo(overage)} more than your monthly salary of ${formatKobo(incomeKobo)}. Lower this rule, or pause another one.`;
}

/**
 * The form schema. It checks each field, then that the destination has no
 * other rule, then that all active rules plus this one fit in the income.
 */
export function splitRuleFormSchema(context: { incomeKobo: number; rules: readonly ExistingRule[]; editingId?: string }) {
  return z
    .object({
      name: z.string().trim().min(1, "Enter a rule name.").max(80, "Rule names can be up to 80 characters."),
      destinationType: z.enum(["wallet", "beneficiary"]),
      destinationId: z.string().min(1, "Choose where this money goes."),
      method: z.enum(["fixed", "percentage"]),
      value: z.string(),
      priority: z
        .string()
        .trim()
        .regex(/^\d+$/, "Enter a whole number from 1 to 100.")
        .refine((value) => Number(value) >= 1 && Number(value) <= 100, "Enter a whole number from 1 to 100."),
    })
    .transform((values, ctx) => {
      const parsed = parseRuleValue(values.method, values.value);
      if (!parsed.ok) {
        ctx.addIssue({ code: "custom", path: ["value"], message: parsed.message });
        return z.NEVER;
      }
      if (ruleForDestination(context.rules, values.destinationId, context.editingId)) {
        ctx.addIssue({ code: "custom", path: ["destinationId"], message: "This destination already has a rule. Edit that rule instead." });
        return z.NEVER;
      }
      const check = checkAllocation({ method: values.method, amount: parsed.amount, status: "active" }, context.rules, context.incomeKobo, context.editingId);
      if (!check.ok) {
        ctx.addIssue({ code: "custom", path: ["value"], message: overageMessage(check.overage, context.incomeKobo) });
        return z.NEVER;
      }
      return {
        name: values.name,
        priority: Number(values.priority),
        destinationType: values.destinationType,
        destinationId: values.destinationId,
        method: values.method,
        amount: parsed.amount,
        ruleAmountKobo: check.ruleAmount,
        remainingKobo: check.remaining,
      };
    });
}

export type ValidatedSplitRule = z.output<ReturnType<typeof splitRuleFormSchema>>;

export function toPayload(rule: ValidatedSplitRule, status: RuleStatus): SplitRulePayload {
  return {
    name: rule.name,
    priority: rule.priority,
    destinationType: rule.destinationType,
    ...(rule.destinationType === "wallet" ? { walletId: rule.destinationId } : { beneficiaryId: rule.destinationId }),
    method: rule.method,
    value: rule.method === "percentage" ? hundredthsToPercent(rule.amount) : rule.amount,
    status,
  };
}
