import { z } from "zod";
import { categorySchema } from "@/features/categories/schemas";
import { parseNairaToKobo } from "@/lib/money";

/** A wallet, from sandbox POST, PATCH and GET /wallets. Amounts are kobo. */
export const walletSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: categorySchema,
  accentColor: z.string(),
  accentHex: z.string(),
  // The spec says a wallet without a target sends null.
  targetAmount: z.number().nullable(),
  balance: z.number(),
  progressPercent: z.number().nullable(),
  currency: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const walletListSchema = z.array(walletSchema);

/**
 * GET /wallets/{id}: the wallet plus its totals and linked rule. `linkedRule`
 * has only been seen as null, because creating a rule needs KYC, so its
 * contents are not read yet.
 */
export const walletDetailSchema = walletSchema.extend({
  stats: z.object({
    availableBalance: z.number(),
    totalAllocated: z.number(),
    totalMovedBack: z.number(),
  }),
  linkedRule: z.unknown().nullable(),
});

/** GET /wallets/accent-colors. */
export const accentColorListSchema = z.array(z.object({ key: z.string(), hex: z.string() }));

export type Wallet = z.infer<typeof walletSchema>;
export type WalletDetail = z.infer<typeof walletDetailSchema>;
export type AccentColor = z.infer<typeof accentColorListSchema>[number];

/** The create and edit form. The target is typed in naira and sent in kobo, or null for no target. */
export const walletFormSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a wallet name.").max(60, "Wallet names can be up to 60 characters."),
    categoryId: z.string().min(1, "Choose a category."),
    accentColor: z.string().min(1, "Choose an accent colour."),
    noTarget: z.boolean(),
    // Checked on its own so a badly typed amount is flagged with the other fields;
    // "required unless there is no target" needs both fields and is checked below.
    targetAmount: z.string().refine((value) => {
      if (value.trim() === "") return true;
      const parsed = parseNairaToKobo(value);
      return parsed.ok || parsed.reason !== "too-many-decimals";
    }, "Use at most 2 decimal places."),
  })
  .transform((values, context) => {
    let targetAmount: number | null = null;
    if (!values.noTarget) {
      const parsed = parseNairaToKobo(values.targetAmount);
      if (!parsed.ok || parsed.kobo === 0) {
        const message =
          parsed.ok || parsed.reason === "empty"
            ? "Enter a target amount, or tick “No target amount”."
            : parsed.reason === "too-many-decimals"
              ? "Use at most 2 decimal places."
              : "Enter an amount in naira, like 1,500,000.";
        context.addIssue({ code: "custom", path: ["targetAmount"], message });
        return z.NEVER;
      }
      targetAmount = parsed.kobo;
    }
    return { name: values.name, categoryId: values.categoryId, accentColor: values.accentColor, targetAmount };
  });

export type WalletFormInput = z.input<typeof walletFormSchema>;
export type WalletFormOutput = z.output<typeof walletFormSchema>;

/** The amount to move back to the salary account, checked against what the wallet holds. */
export function moveAmountSchema(availableKobo: number) {
  return z.object({ amount: z.string() }).transform((values, context) => {
    const parsed = parseNairaToKobo(values.amount);
    if (!parsed.ok || parsed.kobo === 0) {
      context.addIssue({
        code: "custom",
        path: ["amount"],
        message: !parsed.ok && parsed.reason === "too-many-decimals" ? "Use at most 2 decimal places." : "Enter an amount to move.",
      });
      return z.NEVER;
    }
    if (parsed.kobo > availableKobo) {
      context.addIssue({ code: "custom", path: ["amount"], message: "This is more than the wallet's available balance." });
      return z.NEVER;
    }
    return { amount: parsed.kobo };
  });
}
