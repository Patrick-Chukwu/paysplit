import type { z } from "zod";
import type { changePasswordFormSchema, personalDetailsFormSchema } from "./schemas";

export type PersonalDetailsFormInput = z.input<typeof personalDetailsFormSchema>;
export type PersonalDetailsFormOutput = z.output<typeof personalDetailsFormSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;
