import { z } from "zod";
import { onboardingSchema } from "@/features/auth/schemas";
import { incomeSchema } from "@/features/kyc/schemas";
import { salaryAccountSchema } from "@/features/salary-account/schemas";

/*
 * GET /dashboard/summary and GET /dashboard/cash-flow, sampled from the
 * sandbox for an account before KYC. Amounts are kobo. `nextSplitRun.date`
 * has only been seen as null and `fundStatus` only as "unavailable".
 */

export const dashboardSummarySchema = z.object({
  firstName: z.string(),
  tier: z.number(),
  salaryAccount: salaryAccountSchema,
  income: incomeSchema.nullable(),
  splitAllocation: z.object({
    amount: z.number(),
    activeRules: z.number(),
    percentOfSalary: z.number(),
  }),
  wallets: z.object({
    total: z.number(),
    activeCount: z.number(),
    withTargetCount: z.number(),
  }),
  nextSplitRun: z.object({
    date: z.string().nullable(),
    fundStatus: z.string(),
  }),
  partition: z.object({
    baselineSalary: z.number().nullable(),
    toWallets: z.number(),
    toBeneficiaries: z.number(),
    remaining: z.number(),
    remainingPercent: z.number(),
  }),
  unreadNotifications: z.number(),
  onboarding: onboardingSchema,
});

const cashFlowAmountsSchema = z.object({
  inflow: z.number(),
  toWallets: z.number(),
  toBeneficiaries: z.number(),
  movedBack: z.number(),
});

export const cashFlowSchema = z.object({
  from: z.string(),
  to: z.string(),
  /** "month" by default; the spec says ranges up to 62 days come back daily. */
  granularity: z.string(),
  buckets: z.array(cashFlowAmountsSchema.extend({ period: z.string() })),
  totals: cashFlowAmountsSchema,
  monthOverMonth: z.object({
    current: z.number(),
    previous: z.number(),
    changePercent: z.number().nullable(),
  }),
});

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
export type CashFlow = z.infer<typeof cashFlowSchema>;
export type CashFlowBucket = CashFlow["buckets"][number];
