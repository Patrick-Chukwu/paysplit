import type { z } from "zod";
import type {
  forgotPasswordFormSchema,
  newPasswordFormSchema,
  onboardingSchema,
  sessionSchema,
  signInFormSchema,
  signUpFormSchema,
  signupResponseSchema,
  userSchema,
  verifyCodeFormSchema,
  verifyEmailResultSchema,
} from "./schemas";

export type User = z.infer<typeof userSchema>;
export type Onboarding = z.infer<typeof onboardingSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type SignupResponse = z.infer<typeof signupResponseSchema>;
export type VerifyEmailResult = z.infer<typeof verifyEmailResultSchema>;

export type SignUpFormValues = z.infer<typeof signUpFormSchema>;
export type VerifyCodeFormValues = z.infer<typeof verifyCodeFormSchema>;
export type NewPasswordFormValues = z.infer<typeof newPasswordFormSchema>;
export type SignInFormValues = z.infer<typeof signInFormSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;
