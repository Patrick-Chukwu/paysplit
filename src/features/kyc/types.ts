import type { z } from "zod";
import type {
  countrySchema,
  incomeFormSchema,
  incomeSchema,
  internationalIdentityFormSchema,
  kycStatusResponseSchema,
  nigeriaIdentityFormSchema,
  profileFormSchema,
  setupProgressResponseSchema,
} from "./schemas";

export type KycStatusResponse = z.infer<typeof kycStatusResponseSchema>;
export type SetupProgressResponse = z.infer<typeof setupProgressResponseSchema>;
export type Country = z.infer<typeof countrySchema>;

export type ProfileFormInput = z.input<typeof profileFormSchema>;
export type ProfileFormOutput = z.output<typeof profileFormSchema>;
export type NigeriaIdentityFormValues = z.infer<typeof nigeriaIdentityFormSchema>;
export type InternationalIdentityFormValues = z.infer<typeof internationalIdentityFormSchema>;
export type IncomeFormInput = z.input<typeof incomeFormSchema>;
export type IncomeFormOutput = z.output<typeof incomeFormSchema>;
export type Income = z.infer<typeof incomeSchema>;
