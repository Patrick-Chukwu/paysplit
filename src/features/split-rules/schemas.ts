import { z } from "zod";

/*
 * GET /split-rules/summary from the sandbox, before and after saving an
 * income. Amounts are kobo. The items of `segments` have not been seen yet,
 * because creating a rule needs KYC.
 */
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
  segments: z.array(z.unknown()),
});

export type SplitRulesSummary = z.infer<typeof splitRulesSummarySchema>;
