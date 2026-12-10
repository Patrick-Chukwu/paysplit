import { z } from "zod";

/*
 * GET /salary-account, also embedded in /dashboard/summary. Sampled from a
 * sandbox account before KYC ("not_issued"). The spec lists the statuses:
 * not_issued (before KYC approval), pending (being created), active, failed
 * and closed, and says account numbers are null until active. The items of
 * `accounts` have not been seen, so they stay unknown.
 */
export const salaryAccountSchema = z.object({
  status: z.string(),
  accountNumber: z.string().nullable(),
  maskedAccountNumber: z.string().nullable(),
  bankName: z.string().nullable(),
  accounts: z.array(z.unknown()),
  actionRequired: z.string().nullable(),
  balance: z.number(),
  currency: z.string(),
  accountName: z.string(),
});

export type SalaryAccount = z.infer<typeof salaryAccountSchema>;

/** The salary account's lifecycle, from the spec. Anything else is treated as not yet usable. */
export type SalaryAccountState = "not_issued" | "pending" | "active" | "failed" | "closed" | "unknown";

export function salaryAccountState(account: Pick<SalaryAccount, "status">): SalaryAccountState {
  switch (account.status) {
    case "not_issued":
    case "pending":
    case "active":
    case "failed":
    case "closed":
      return account.status;
    default:
      return "unknown";
  }
}
