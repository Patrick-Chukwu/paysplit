import type { CashFlow, DashboardSummary } from "@/features/dashboard/schemas";
import type { SalaryAccount } from "@/features/salary-account/schemas";
import type { SplitRulesSummary } from "@/features/split-rules/schemas";
import type { Wallet } from "@/features/wallets/schemas";
import { apiOnboarding } from "./auth";

/* Sandbox responses for an account before KYC, with income saved and one wallet. Ids are fake. */

export const apiSalaryAccount: SalaryAccount = {
  status: "not_issued",
  accountNumber: null,
  maskedAccountNumber: null,
  bankName: null,
  accounts: [],
  actionRequired: null,
  balance: 0,
  currency: "NGN",
  accountName: "Ada Obi",
};

export const apiIncome = {
  employerName: "Talent Nation",
  monthlyAmount: 85000000,
  currency: "NGN",
  paydayDay: 28,
  paydayLabel: "28th",
  nextPayday: "2026-12-28",
  updatedAt: "2026-12-10T10:13:22.567Z",
};

export const apiDashboardSummary: DashboardSummary = {
  firstName: "Ada",
  tier: 1,
  salaryAccount: apiSalaryAccount,
  income: apiIncome,
  splitAllocation: { amount: 0, activeRules: 0, percentOfSalary: 0 },
  wallets: { total: 0, activeCount: 1, withTargetCount: 1 },
  nextSplitRun: { date: null, fundStatus: "unavailable" },
  partition: { baselineSalary: 85000000, toWallets: 0, toBeneficiaries: 0, remaining: 85000000, remainingPercent: 100 },
  unreadNotifications: 0,
  onboarding: apiOnboarding,
};

export function cashFlow(buckets: Array<{ period: string; inflow?: number; toWallets?: number; toBeneficiaries?: number }>): CashFlow {
  const full = buckets.map((bucket) => ({ inflow: 0, toWallets: 0, toBeneficiaries: 0, movedBack: 0, ...bucket }));
  const total = (key: "inflow" | "toWallets" | "toBeneficiaries" | "movedBack") => full.reduce((sum, b) => sum + b[key], 0);
  return {
    from: `${full[0]?.period ?? "2026-04"}-01`,
    to: "2026-12-10",
    granularity: "month",
    buckets: full,
    totals: { inflow: total("inflow"), toWallets: total("toWallets"), toBeneficiaries: total("toBeneficiaries"), movedBack: total("movedBack") },
    monthOverMonth: { current: 0, previous: 0, changePercent: null },
  };
}

export const apiSplitRulesSummary: SplitRulesSummary = {
  baselineSalary: 85000000,
  totalAllocated: 0,
  allocatedPercent: 0,
  remainder: 85000000,
  remainderPercent: 100,
  overAllocated: false,
  activeRules: 0,
  toWallets: 0,
  toBeneficiaries: 0,
  segments: [],
};

export const apiWallet: Wallet = {
  id: "00000000-0000-4000-8000-000000000010",
  name: "Emergency Fund",
  category: { id: "00000000-0000-4000-8000-000000000011", name: "Emergency", slug: "emergency" },
  accentColor: "green",
  accentHex: "#22A447",
  targetAmount: 150000000,
  balance: 0,
  progressPercent: 0,
  currency: "NGN",
  createdAt: "2026-12-10T10:13:24.417Z",
  updatedAt: "2026-12-10T10:13:24.417Z",
};
