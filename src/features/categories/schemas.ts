import { z } from "zod";

/** A category from GET /categories, shared by wallets, beneficiaries and rules. */
export const categorySchema = z.object({ id: z.string(), name: z.string(), slug: z.string() });
export const categoryListSchema = z.array(categorySchema);

export type Category = z.infer<typeof categorySchema>;
