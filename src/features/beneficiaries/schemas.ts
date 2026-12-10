import { z } from "zod";

/** GET /banks: `[{ code, name }]` sorted by name, from the sandbox. */
export const bankListSchema = z.array(z.object({ code: z.string(), name: z.string() }));

/** POST /beneficiaries/resolve. The shape is documented in the spec: `{ bankCode, bankName, accountNumber, accountName }`. */
export const resolvedAccountSchema = z.object({
  bankCode: z.string(),
  bankName: z.string(),
  accountNumber: z.string(),
  accountName: z.string(),
});

/**
 * POST /beneficiaries returns "the beneficiary", which has not been sampled
 * because it needs KYC. Only its id is read, to link a new split rule to it.
 */
export const createdBeneficiarySchema = z.looseObject({ id: z.string() });

/**
 * GET /beneficiaries. The paging envelope matches every other list, but no
 * beneficiary has been seen yet, so items stay unknown.
 */
export const beneficiaryListSchema = z.object({
  data: z.array(z.unknown()),
  pagination: z.object({ total: z.number(), page: z.number(), limit: z.number(), pages: z.number() }),
});

export type Bank = z.infer<typeof bankListSchema>[number];
export type ResolvedAccount = z.infer<typeof resolvedAccountSchema>;

export const ACCOUNT_NUMBER_PATTERN = /^\d{10}$/;

export const beneficiaryFormSchema = z.object({
  bankCode: z.string().min(1, "Choose the bank."),
  accountNumber: z
    .string()
    .trim()
    .min(1, "Enter the 10-digit account number.")
    .regex(ACCOUNT_NUMBER_PATTERN, "Account numbers are exactly 10 digits."),
  categoryId: z.string().min(1, "Choose a category."),
  narration: z.string().trim().max(100, "The note can be up to 100 characters."),
});

export type BeneficiaryFormValues = z.infer<typeof beneficiaryFormSchema>;
